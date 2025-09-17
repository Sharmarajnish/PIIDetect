import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertScanSchema, insertAlertSchema, insertRepositorySchema } from "@shared/schema";
import multer from "multer";
import { z } from "zod";
import { presidioDetector } from "./models/presidio-detector";
import fs from "fs";
import path from "path";

// Use memory storage for security (no files written to disk)
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
    files: 1
  },
  fileFilter: (req, file, cb) => {
    // Allow common text/document file types
    const allowedTypes = [
      'text/plain', 'text/csv', 'text/javascript', 'text/x-python',
      'application/json', 'application/javascript', 'application/typescript',
      'application/pdf', 'application/msword', 'application/octet-stream',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    
    // Check MIME type or file extension
    const hasValidMimeType = allowedTypes.includes(file.mimetype);
    const hasValidExtension = file.originalname && file.originalname.match(/\.(txt|js|ts|py|json|csv|pdf|doc|docx)$/i);
    
    // Allow if MIME type is valid OR (octet-stream/unknown with valid extension)
    if (hasValidMimeType || (hasValidExtension && (!file.mimetype || file.mimetype === 'application/octet-stream'))) {
      console.log(`File accepted: ${file.originalname}, MIME: ${file.mimetype || 'unknown'}`);
      cb(null, true);
    } else {
      console.log(`File rejected: ${file.originalname}, MIME: ${file.mimetype || 'unknown'}`);
      cb(new Error(`File type not allowed: ${file.mimetype}. Supported types: txt, js, ts, py, json, csv, pdf, doc, docx`));
    }
  }
});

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
      const { status, riskLevel, scanType } = req.query;
      
      let filteredScans = scans;
      if (status) {
        filteredScans = filteredScans.filter(scan => scan.status === status);
      }
      if (riskLevel) {
        filteredScans = filteredScans.filter(scan => scan.riskLevel === riskLevel);
      }
      if (scanType) {
        filteredScans = filteredScans.filter(scan => scan.scanType === scanType);
      }
      
      res.json(filteredScans);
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
      
      if (!req.file) {
        console.log('No file in request');
        return res.status(400).json({ message: "No file uploaded" });
      }

      const { originalname, mimetype, size, buffer } = req.file;
      console.log(`File upload: name=${originalname || 'unknown'}, type=${mimetype || 'unknown'}, size=${size} bytes`);
      
      // Validate file buffer
      if (!buffer || buffer.length === 0) {
        return res.status(400).json({ message: "File content is empty" });
      }
      
      console.log(`File buffer validated: ${buffer.length} bytes`);
      
      // Create initial scan record (no file path needed with memory storage)
      const scanData = insertScanSchema.parse({
        fileName: originalname || 'uploaded-file',
        filePath: `memory://${originalname}`, // Virtual path for reference
        fileType: mimetype,
        fileSize: size,
        scanType: 'file',
        status: 'scanning',
      });

      const scan = await storage.createScan(scanData);
      console.log(`Created scan record: ${scan.id}`);

      // Process file content from memory asynchronously
      processFileFromMemory(scan.id, buffer.toString('utf-8'), originalname || 'uploaded-file').catch(console.error);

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

  // PUT alias for backward compatibility
  app.put("/api/alerts/:id/read", async (req, res) => {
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

  // Production debug endpoint (secure - no content exposure)
  app.post("/api/debug-detection", async (req, res) => {
    try {
      const { content } = req.body;
      
      if (!content) {
        return res.status(400).json({ message: "Content is required" });
      }

      // Test detection without exposing content
      const detections = await presidioDetector.detectPII(content);
      console.log(`Debug detection: found ${detections.length} items`);
      
      res.json({
        detectionCount: detections.length,
        detectionTypes: detections.map(d => ({ type: d.type, confidence: d.confidence })),
        success: true
      });
    } catch (error) {
      console.error('Debug detection error:', error instanceof Error ? error.message : String(error));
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

      const detections = await presidioDetector.detectPII(content);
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

// Helper function to determine if a file is likely to contain text/code
function isTextFile(filename: string): boolean {
  const textExtensions = [
    '.js', '.ts', '.jsx', '.tsx', '.py', '.java', '.cpp', '.c', '.h', '.hpp',
    '.cs', '.php', '.rb', '.go', '.rs', '.swift', '.kt', '.scala', '.clj',
    '.txt', '.md', '.json', '.xml', '.html', '.css', '.scss', '.less',
    '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf', '.sh', '.bat',
    '.sql', '.r', '.m', '.pl', '.lua', '.vim', '.gradle', '.make'
  ];
  
  const lowerFilename = filename.toLowerCase();
  return textExtensions.some(ext => lowerFilename.endsWith(ext)) ||
         ['readme', 'license', 'changelog', 'dockerfile', 'makefile'].some(name => 
           lowerFilename.includes(name)
         );
}

// Helper functions for processing files and repositories
// Memory-based file processing (secure)
async function processFileFromMemory(scanId: string, content: string, fileName: string = 'uploaded-file') {
  try {
    console.log(`Processing content for scan ${scanId}`);
    const startTime = Date.now();
    
    console.log(`Content length: ${content.length} characters`);
    
    // Detect PII using Microsoft Presidio
    console.log('Starting PII detection...');
    const detections = await presidioDetector.detectPII(content);
    const piiCount = detections.filter((d: any) => d.type !== 'secret').length;
    const secretsCount = detections.filter((d: any) => d.type === 'secret').length;
    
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
            fileName: fileName,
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

    // No file cleanup needed with memory storage
    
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
    
    // Extract repository info from GitHub URL
    const repoMatch = repositoryUrl.match(/github\.com\/([^\/]+)\/([^\/]+)/);
    if (!repoMatch) {
      throw new Error('Only GitHub repositories are supported currently');
    }
    
    const [, owner, repo] = repoMatch;
    console.log(`Scanning GitHub repository: ${owner}/${repo} (branch: ${branch})`);
    
    // Fetch repository contents via GitHub API
    const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents?ref=${branch}`;
    
    // Initialize detection arrays outside try block
    let allDetections: any[] = [];
    let filesScanned = 0;
    
    try {
      const response = await fetch(apiUrl);
      if (!response.ok) {
        throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
      }
      
      const contents = await response.json();
      console.log(`Found ${contents.length} items in repository root`);
      
      // Scan text files for PII
      
      for (const item of contents) {
        // Only scan files that are likely to contain text/code
        if (item.type === 'file' && isTextFile(item.name)) {
          console.log(`Scanning file: ${item.name}`);
          
          try {
            const fileResponse = await fetch(item.download_url);
            if (fileResponse.ok) {
              const fileContent = await fileResponse.text();
              
              // Skip very large files to avoid memory issues
              if (fileContent.length > 100000) {
                console.log(`Skipping large file: ${item.name} (${fileContent.length} chars)`);
                continue;
              }
              
              const fileDetections = await presidioDetector.detectPII(fileContent);
              
              // Add file context to detections
              fileDetections.forEach((detection: any) => {
                detection.fileName = item.name;
                allDetections.push(detection);
              });
              
              filesScanned++;
              
              // Limit to prevent excessive API calls
              if (filesScanned >= 10) {
                console.log('Reached file scan limit (10 files)');
                break;
              }
            }
          } catch (fileError) {
            console.log(`Error scanning file ${item.name}:`, fileError instanceof Error ? fileError.message : String(fileError));
          }
        }
      }
      
      console.log(`Repository scan completed: ${filesScanned} files scanned, ${allDetections.length} detections found`);
      
    } catch (apiError) {
      console.error('GitHub API error:', apiError instanceof Error ? apiError.message : String(apiError));
      throw new Error('Failed to fetch repository contents');
    }
    
    // Use the real detections from repository scan
    const detections = allDetections;
    
    const piiCount = detections.filter((d: any) => d.type !== 'secret').length;
    const secretsCount = detections.filter((d: any) => d.type === 'secret').length;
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
