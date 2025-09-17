import { type Scan, type InsertScan, type Alert, type InsertAlert, type Repository, type InsertRepository, type Metric, type InsertMetric, type PIIDetection } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Scans
  createScan(scan: InsertScan): Promise<Scan>;
  getScan(id: string): Promise<Scan | undefined>;
  getAllScans(): Promise<Scan[]>;
  updateScan(id: string, updates: Partial<Scan>): Promise<Scan | undefined>;
  deleteScan(id: string): Promise<boolean>;
  
  // Alerts
  createAlert(alert: InsertAlert): Promise<Alert>;
  getAlert(id: string): Promise<Alert | undefined>;
  getAllAlerts(): Promise<Alert[]>;
  getUnreadAlerts(): Promise<Alert[]>;
  markAlertAsRead(id: string): Promise<boolean>;
  
  // Repositories
  createRepository(repo: InsertRepository): Promise<Repository>;
  getRepository(id: string): Promise<Repository | undefined>;
  getAllRepositories(): Promise<Repository[]>;
  updateRepository(id: string, updates: Partial<Repository>): Promise<Repository | undefined>;
  deleteRepository(id: string): Promise<boolean>;
  
  // Metrics
  createMetric(metric: InsertMetric): Promise<Metric>;
  getMetricsForPeriod(startDate: Date, endDate: Date): Promise<Metric[]>;
  getTodaysMetrics(): Promise<Metric | undefined>;
  updateTodaysMetrics(updates: Partial<Metric>): Promise<Metric>;
}

export class MemStorage implements IStorage {
  private scans: Map<string, Scan>;
  private alerts: Map<string, Alert>;
  private repositories: Map<string, Repository>;
  private metrics: Map<string, Metric>;

  constructor() {
    this.scans = new Map();
    this.alerts = new Map();
    this.repositories = new Map();
    this.metrics = new Map();
    this.initializeData();
  }

  private initializeData() {
    // Initialize with current date metrics
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const todayMetric: Metric = {
      id: randomUUID(),
      date: today,
      filesScanned: 1247,
      piiInstancesFound: 89,
      secretsDetected: 23,
      repositoriesMonitored: 156,
    };
    
    this.metrics.set(todayMetric.id, todayMetric);

    // Sample repositories
    const sampleRepo: Repository = {
      id: randomUUID(),
      name: "frontend-app",
      url: "github.com/company/frontend-app",
      branch: "main",
      isActive: true,
      lastScanId: null,
      lastScannedAt: null,
      createdAt: new Date(),
    };
    
    this.repositories.set(sampleRepo.id, sampleRepo);
  }

  // Scans
  async createScan(insertScan: InsertScan): Promise<Scan> {
    const id = randomUUID();
    const now = new Date();
    const scan: Scan = {
      ...insertScan,
      id,
      status: insertScan.status || 'pending',
      filePath: insertScan.filePath || null,
      fileSize: insertScan.fileSize || null,
      piiCount: insertScan.piiCount || 0,
      secretsCount: insertScan.secretsCount || 0,
      riskLevel: insertScan.riskLevel || 'low',
      detections: (insertScan.detections || []) as PIIDetection[],
      scanDuration: insertScan.scanDuration || null,
      createdAt: now,
      updatedAt: now,
    };
    this.scans.set(id, scan);
    return scan;
  }

  async getScan(id: string): Promise<Scan | undefined> {
    return this.scans.get(id);
  }

  async getAllScans(): Promise<Scan[]> {
    return Array.from(this.scans.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async updateScan(id: string, updates: Partial<Scan>): Promise<Scan | undefined> {
    const scan = this.scans.get(id);
    if (!scan) return undefined;
    
    const updatedScan = { ...scan, ...updates, updatedAt: new Date() };
    this.scans.set(id, updatedScan);
    return updatedScan;
  }

  async deleteScan(id: string): Promise<boolean> {
    return this.scans.delete(id);
  }

  // Alerts
  async createAlert(insertAlert: InsertAlert): Promise<Alert> {
    const id = randomUUID();
    const alert: Alert = {
      ...insertAlert,
      id,
      isRead: insertAlert.isRead || false,
      location: {
        fileName: insertAlert.location.fileName,
        lineNumber: insertAlert.location.lineNumber as number | undefined,
        columnNumber: insertAlert.location.columnNumber as number | undefined,
        context: insertAlert.location.context as string | undefined,
      },
      createdAt: new Date(),
    };
    this.alerts.set(id, alert);
    return alert;
  }

  async getAlert(id: string): Promise<Alert | undefined> {
    return this.alerts.get(id);
  }

  async getAllAlerts(): Promise<Alert[]> {
    return Array.from(this.alerts.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  async getUnreadAlerts(): Promise<Alert[]> {
    return Array.from(this.alerts.values())
      .filter(alert => !alert.isRead)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async markAlertAsRead(id: string): Promise<boolean> {
    const alert = this.alerts.get(id);
    if (!alert) return false;
    
    this.alerts.set(id, { ...alert, isRead: true });
    return true;
  }

  // Repositories
  async createRepository(insertRepo: InsertRepository): Promise<Repository> {
    const id = randomUUID();
    const repo: Repository = {
      ...insertRepo,
      id,
      url: insertRepo.url || null,
      branch: insertRepo.branch || 'main',
      isActive: insertRepo.isActive !== undefined ? insertRepo.isActive : true,
      lastScanId: insertRepo.lastScanId || null,
      lastScannedAt: insertRepo.lastScannedAt || null,
      createdAt: new Date(),
    };
    this.repositories.set(id, repo);
    return repo;
  }

  async getRepository(id: string): Promise<Repository | undefined> {
    return this.repositories.get(id);
  }

  async getAllRepositories(): Promise<Repository[]> {
    return Array.from(this.repositories.values()).sort(
      (a, b) => a.name.localeCompare(b.name)
    );
  }

  async updateRepository(id: string, updates: Partial<Repository>): Promise<Repository | undefined> {
    const repo = this.repositories.get(id);
    if (!repo) return undefined;
    
    const updatedRepo = { ...repo, ...updates };
    this.repositories.set(id, updatedRepo);
    return updatedRepo;
  }

  async deleteRepository(id: string): Promise<boolean> {
    return this.repositories.delete(id);
  }

  // Metrics
  async createMetric(insertMetric: InsertMetric): Promise<Metric> {
    const id = randomUUID();
    const metric: Metric = {
      ...insertMetric,
      id,
      filesScanned: insertMetric.filesScanned || 0,
      piiInstancesFound: insertMetric.piiInstancesFound || 0,
      secretsDetected: insertMetric.secretsDetected || 0,
      repositoriesMonitored: insertMetric.repositoriesMonitored || 0,
    };
    this.metrics.set(id, metric);
    return metric;
  }

  async getMetricsForPeriod(startDate: Date, endDate: Date): Promise<Metric[]> {
    return Array.from(this.metrics.values())
      .filter(metric => metric.date >= startDate && metric.date <= endDate)
      .sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  async getTodaysMetrics(): Promise<Metric | undefined> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return Array.from(this.metrics.values())
      .find(metric => {
        const metricDate = new Date(metric.date);
        metricDate.setHours(0, 0, 0, 0);
        return metricDate.getTime() === today.getTime();
      });
  }

  async updateTodaysMetrics(updates: Partial<Metric>): Promise<Metric> {
    let todayMetric = await this.getTodaysMetrics();
    
    if (!todayMetric) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      todayMetric = await this.createMetric({
        date: today,
        filesScanned: 0,
        piiInstancesFound: 0,
        secretsDetected: 0,
        repositoriesMonitored: 0,
        ...updates,
      });
    } else {
      const updatedMetric = { ...todayMetric, ...updates };
      this.metrics.set(todayMetric.id, updatedMetric);
      todayMetric = updatedMetric;
    }
    
    return todayMetric;
  }
}

export const storage = new MemStorage();
