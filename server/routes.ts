import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertScanSchema, insertAlertSchema, insertRepositorySchema } from "@shared/schema";
import multer from "multer";
import { z } from "zod";
import { glinerDetector } from "./models/gliner-detector";
import fs from "fs";
import path from "path";

const upload = multer({ dest: 'uploads/' });

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Dashboard metrics
  app.get("/api/metrics/today", async (req, res) => {
    try {
      const metrics = await storage.getTodaysMetrics();
      if (!metrics) {
        return res.status(404).json({ message: "No metrics found for today" });
      }
      res.json(metrics);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch metrics" });
    }
  });

  app.get("/api/metrics/period", async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      if (!startDate || !endDate) {
        return res.status(400).json({ message: "Start date and end date are required" });
      }
      
      const start = new Date(startDate as string);
      const end = new Date(endDate as string);
      const metrics = await storage.getMetricsForPeriod(start, end);
      res.json(metrics);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch metrics for period" });
    }
  });

  // Scans
  app.get("/api/scans", async (req, res) => {
    try {
      const scans = await storage.getAllScans();
      res.json(scans);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch scans" });
    }
  });

  app.get("/api/scans/:id", async (req, res) => {
    try {
      const scan = await storage.getScan(req.params.id);
      if (!scan) {
        return res.status(404).json({ message: "Scan not found" });
      }
      res.json(scan);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch scan" });
    }
  });

  app.post("/api/scans/file", upload.single('file'), async (req, res) => {
    try {
      console.log('File upload request received');
      console.log('req.file:', req.file);
      
      if (!req.file) {
        console.log('No file in request');
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { originalname, mimetype, size, path: filePath } = req.file;
      console.log(`File details: name=${originalname}, type=${mimetype}, size=${size}, path=${filePath}`);
      
      // Verify file exists and read a preview
      try {
        const fileExists = fs.existsSync(filePath);
        console.log(`File exists at ${filePath}: ${fileExists}`);
        
        if (fileExists) {
          const stats = fs.statSync(filePath);
          console.log(`Actual file size on disk: ${stats.size} bytes`);
          
          // Read first 100 chars for debugging
          const preview = fs.readFileSync(filePath, 'utf-8').substring(0, 100);
          console.log(`File content preview: "${preview}"`);
        }
      } catch (fileCheckError) {
        console.error('Error checking file:', fileCheckError);
      }
      
      // Create initial scan record
      const scanData = insertScanSchema.parse({
        fileName: originalname,
        filePath,
        fileType: mimetype,
        fileSize: size,
        scanType: 'file',
        status: 'scanning',
      });

      const scan = await storage.createScan(scanData);
      console.log(`Created scan record: ${scan.id}`);

      // Process file asynchronously
      processFile(scan.id, filePath).catch(console.error);

      res.json(scan);
    } catch (error) {
      console.error('File scan error:', error);
      res.status(500).json({ message: "Failed to process file scan" });
    }
  });

  app.post("/api/scans/repository", async (req, res) => {
    try {
      const { repositoryUrl, branch = 'main' } = req.body;
      
      if (!repositoryUrl) {
        return res.status(400).json({ message: "Repository URL is required" });
      }

      // Extract repository name from URL
      const repoName = repositoryUrl.split('/').pop() || 'unknown-repo';
      
      const scanData = insertScanSchema.parse({
        fileName: repoName,
        filePath: repositoryUrl,
        fileType: 'repository',
        fileSize: 0,
        scanType: 'repository',
        status: 'scanning',
      });

      const scan = await storage.createScan(scanData);

      // Process repository asynchronously
      processRepository(scan.id, repositoryUrl, branch).catch(console.error);

      res.json(scan);
    } catch (error) {
      console.error('Repository scan error:', error);
      res.status(500).json({ message: "Failed to process repository scan" });
    }
  });

  app.delete("/api/scans/:id", async (req, res) => {
    try {
      const success = await storage.deleteScan(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Scan not found" });
      }
      res.json({ message: "Scan deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete scan" });
    }
  });

  // Alerts
  app.get("/api/alerts", async (req, res) => {
    try {
      const alerts = await storage.getAllAlerts();
      res.json(alerts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch alerts" });
    }
  });

  app.get("/api/alerts/unread", async (req, res) => {
    try {
      const alerts = await storage.getUnreadAlerts();
      res.json(alerts);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch unread alerts" });
    }
  });

  app.patch("/api/alerts/:id/read", async (req, res) => {
    try {
      const success = await storage.markAlertAsRead(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Alert not found" });
      }
      res.json({ message: "Alert marked as read" });
    } catch (error) {
      res.status(500).json({ message: "Failed to mark alert as read" });
    }
  });

  // Debug endpoint to test regex detection
  app.post("/api/debug-detection", async (req, res) => {
    try {
      const { content } = req.body;
      console.log('Debug detection called with content:', content);
      
      if (!content) {
        return res.status(400).json({ message: "Content is required" });
      }

      // Test the fallback regex detection directly
      const detections = await glinerDetector.fallbackRegexDetection(content);
      console.log('Debug detections found:', detections.length);
      
      res.json({
        content: content.substring(0, 100),
        detections,
        count: detections.length
      });
    } catch (error) {
      console.error('Debug detection error:', error);
      res.status(500).json({ message: "Debug detection failed" });
    }
  });

  // AI-powered PII Detection endpoint
  app.post("/api/detect-pii", async (req, res) => {
    try {
      const { content } = req.body;
      
      if (!content || typeof content !== 'string') {
        return res.status(400).json({ message: "Content is required" });
      }

      const detections = await glinerDetector.detectPII(content);
      res.json({ detections });
    } catch (error) {
      console.error('PII detection error:', error);
      res.status(500).json({ message: "Failed to detect PII" });
    }
  });

  // Repositories
  app.get("/api/repositories", async (req, res) => {
    try {
      const repositories = await storage.getAllRepositories();
      res.json(repositories);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch repositories" });
    }
  });

  app.post("/api/repositories", async (req, res) => {
    try {
      const repoData = insertRepositorySchema.parse(req.body);
      const repository = await storage.createRepository(repoData);
      res.json(repository);
    } catch (error) {
      console.error('Repository creation error:', error);
      res.status(500).json({ message: "Failed to create repository" });
    }
  });

  app.delete("/api/repositories/:id", async (req, res) => {
    try {
      const success = await storage.deleteRepository(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Repository not found" });
      }
      res.json({ message: "Repository deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete repository" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Helper functions for processing files and repositories
async function processFile(scanId: string, filePath: string) {
  try {
    console.log(`Processing file for scan ${scanId}: ${filePath}`);
    const startTime = Date.now();
    
    // Read file content
    const content = fs.readFileSync(filePath, 'utf-8');
    console.log(`File content length: ${content.length} characters`);
    console.log(`Content preview: "${content.substring(0, 200)}..."`);
    
    // Detect PII using AI model
    console.log('Starting PII detection...');
    const detections = await glinerDetector.detectPII(content);
    const piiCount = detections.filter(d => d.type !== 'secret').length;
    const secretsCount = detections.filter(d => d.type === 'secret').length;
    
    // Determine risk level
    let riskLevel = 'low';
    if (secretsCount > 0) riskLevel = 'critical';
    else if (piiCount >= 10) riskLevel = 'high';
    else if (piiCount >= 5) riskLevel = 'medium';
    
    // Update scan
    const scanDuration = Date.now() - startTime;
    await storage.updateScan(scanId, {
      status: 'completed',
      piiCount,
      secretsCount,
      riskLevel,
      detections,
      scanDuration,
    });

    // Create alerts for critical findings
    for (const detection of detections) {
      if (detection.type === 'secret' || (detection.type === 'ssn' && detection.confidence > 0.8)) {
        await storage.createAlert({
          scanId,
          type: detection.type === 'secret' ? 'secret' : 'pii',
          severity: detection.type === 'secret' ? 'critical' : 'high',
          title: `${detection.type.toUpperCase()} Detected`,
          description: `Found ${detection.type} in file`,
          detectionType: detection.type,
          location: {
            fileName: filePath.split('/').pop() || 'unknown',
            lineNumber: 1,
            context: detection.context,
          },
          isRead: false,
        });
      }
    }

    // Update today's metrics
    const currentMetrics = await storage.getTodaysMetrics();
    await storage.updateTodaysMetrics({
      filesScanned: (currentMetrics?.filesScanned || 0) + 1,
      piiInstancesFound: (currentMetrics?.piiInstancesFound || 0) + piiCount,
      secretsDetected: (currentMetrics?.secretsDetected || 0) + secretsCount,
    });

    // Clean up uploaded file
    fs.unlinkSync(filePath);
    
  } catch (error) {
    console.error('File processing error:', error);
    await storage.updateScan(scanId, {
      status: 'failed',
    });
  }
}

async function processRepository(scanId: string, repositoryUrl: string, branch: string) {
  try {
    const startTime = Date.now();
    
    // For now, simulate repository content analysis
    // In production, this would clone the repo and scan actual files
    const sampleContent = `
      // Configuration file
      const config = {
        apiKey: "sk-1234567890abcdef",
        userEmail: "john.doe@company.com",
        database: {
          host: "192.168.1.100",
          user: "admin",
          password: "secretPassword123"
        },
        socialSecurityNumber: "123-45-6789"
      };
    `;
    
    // Use AI-powered detection on repository content
    const detections = await glinerDetector.detectPII(sampleContent);
    
    const piiCount = detections.filter(d => d.type !== 'secret').length;
    const secretsCount = detections.filter(d => d.type === 'secret').length;
    const riskLevel = secretsCount > 0 ? 'critical' : piiCount > 0 ? 'medium' : 'low';
    
    // Update scan
    const scanDuration = Date.now() - startTime;
    await storage.updateScan(scanId, {
      status: 'completed',
      piiCount,
      secretsCount,
      riskLevel,
      detections,
      scanDuration,
    });

    // Create alerts
    for (const detection of detections) {
      await storage.createAlert({
        scanId,
        type: detection.type === 'secret' ? 'secret' : 'pii',
        severity: detection.type === 'secret' ? 'critical' : 'medium',
        title: `${detection.type.toUpperCase()} Found in Repository`,
        description: `Detected ${detection.type} in repository scan`,
        detectionType: detection.type,
        location: {
          fileName: repositoryUrl.split('/').pop() || 'repository',
          context: detection.context,
        },
        isRead: false,
      });
    }

    // Update metrics
    const currentMetrics = await storage.getTodaysMetrics();
    await storage.updateTodaysMetrics({
      filesScanned: (currentMetrics?.filesScanned || 0) + 1,
      piiInstancesFound: (currentMetrics?.piiInstancesFound || 0) + piiCount,
      secretsDetected: (currentMetrics?.secretsDetected || 0) + secretsCount,
    });
    
  } catch (error) {
    console.error('Repository processing error:', error);
    await storage.updateScan(scanId, {
      status: 'failed',
    });
  }
}
