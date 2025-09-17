import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const scans = pgTable("scans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fileName: text("file_name").notNull(),
  filePath: text("file_path"),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size"),
  scanType: text("scan_type").notNull(), // 'file' | 'repository'
  status: text("status").notNull().default('pending'), // 'pending' | 'scanning' | 'completed' | 'failed'
  piiCount: integer("pii_count").notNull().default(0),
  secretsCount: integer("secrets_count").notNull().default(0),
  riskLevel: text("risk_level").notNull().default('low'), // 'low' | 'medium' | 'high' | 'critical'
  detections: jsonb("detections").$type<PIIDetection[]>().notNull().default([]),
  scanDuration: integer("scan_duration"), // in milliseconds
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const alerts = pgTable("alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  scanId: varchar("scan_id").references(() => scans.id).notNull(),
  type: text("type").notNull(), // 'pii' | 'secret' | 'pattern'
  severity: text("severity").notNull(), // 'low' | 'medium' | 'high' | 'critical'
  title: text("title").notNull(),
  description: text("description").notNull(),
  detectionType: text("detection_type").notNull(), // 'email' | 'ssn' | 'credit_card' | 'phone' | 'api_key' etc.
  location: jsonb("location").$type<DetectionLocation>().notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const repositories = pgTable("repositories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  url: text("url"),
  branch: text("branch").default('main'),
  isActive: boolean("is_active").notNull().default(true),
  lastScanId: varchar("last_scan_id").references(() => scans.id),
  lastScannedAt: timestamp("last_scanned_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const metrics = pgTable("metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: timestamp("date").notNull(),
  filesScanned: integer("files_scanned").notNull().default(0),
  piiInstancesFound: integer("pii_instances_found").notNull().default(0),
  secretsDetected: integer("secrets_detected").notNull().default(0),
  repositoriesMonitored: integer("repositories_monitored").notNull().default(0),
});

// Type definitions
export interface PIIDetection {
  type: string;
  value: string;
  confidence: number;
  startIndex: number;
  endIndex: number;
  context?: string;
}

export interface DetectionLocation {
  fileName: string;
  lineNumber?: number;
  columnNumber?: number;
  context?: string;
}

// Zod schemas
export const insertScanSchema = createInsertSchema(scans).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAlertSchema = createInsertSchema(alerts).omit({
  id: true,
  createdAt: true,
});

export const insertRepositorySchema = createInsertSchema(repositories).omit({
  id: true,
  createdAt: true,
});

export const insertMetricSchema = createInsertSchema(metrics).omit({
  id: true,
});

// Types
export type InsertScan = z.infer<typeof insertScanSchema>;
export type Scan = typeof scans.$inferSelect;

export type InsertAlert = z.infer<typeof insertAlertSchema>;
export type Alert = typeof alerts.$inferSelect;

export type InsertRepository = z.infer<typeof insertRepositorySchema>;
export type Repository = typeof repositories.$inferSelect;

export type InsertMetric = z.infer<typeof insertMetricSchema>;
export type Metric = typeof metrics.$inferSelect;
