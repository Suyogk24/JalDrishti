import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  decimal,
  integer,
  boolean,
  pgEnum
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role").notNull().default("community"), // community, agent, admin
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Hamlets/Villages
export const hamlets = pgTable("hamlets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  nameHindi: varchar("name_hindi"),
  city: varchar("city"), // City name where hamlet is located
  latitude: decimal("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: decimal("longitude", { precision: 10, scale: 7 }).notNull(),
  population: integer("population"),
  riskLevel: varchar("risk_level").default("low"), // low, medium, high
  assignedAgentId: varchar("assigned_agent_id").references(() => users.id), // Field agent assigned to this hamlet
  notes: text("notes"), // Admin notes about the hamlet
  region: varchar("region"), // Administrative region/district/state
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Water Assets (handpumps, wells, etc.)
export const waterAssets = pgTable("water_assets", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  hamletId: varchar("hamlet_id").references(() => hamlets.id).notNull(),
  type: varchar("type").notNull(), // handpump, well, borewell, tank
  name: varchar("name").notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 7 }).notNull(),
  longitude: decimal("longitude", { precision: 10, scale: 7 }).notNull(),
  status: varchar("status").default("functional"), // functional, non-functional, needs-maintenance
  condition: varchar("condition").default("good"), // good, fair, poor
  lastInspection: timestamp("last_inspection"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Problem Reports
export const problemReports = pgTable("problem_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  hamletId: varchar("hamlet_id").references(() => hamlets.id),
  waterAssetId: varchar("water_asset_id").references(() => waterAssets.id),
  type: varchar("type").notNull(), // handpump-broken, water-quality, water-shortage, pipe-leakage, other
  title: varchar("title").notNull(),
  description: text("description").notNull(),
  latitude: decimal("latitude", { precision: 10, scale: 7 }),
  longitude: decimal("longitude", { precision: 10, scale: 7 }),
  photoUrl: varchar("photo_url"),
  status: varchar("status").default("pending"), // pending, in-progress, resolved
  priority: varchar("priority").default("medium"), // low, medium, high
  assignedTo: varchar("assigned_to").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Water Quality Tests
export const waterQualityTests = pgTable("water_quality_tests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  waterAssetId: varchar("water_asset_id").references(() => waterAssets.id).notNull(),
  testedBy: varchar("tested_by").references(() => users.id).notNull(),
  phLevel: decimal("ph_level", { precision: 3, scale: 1 }),
  tdsLevel: integer("tds_level"), // in mg/L
  contaminationLevel: varchar("contamination_level"), // safe, moderate, high
  turbidity: decimal("turbidity", { precision: 5, scale: 2 }),
  chlorineLevel: decimal("chlorine_level", { precision: 4, scale: 2 }),
  photoUrl: varchar("photo_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// AI Predictions
export const predictions = pgTable("predictions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  hamletId: varchar("hamlet_id").references(() => hamlets.id).notNull(),
  type: varchar("type").notNull(), // water-shortage, contamination, equipment-failure
  prediction: text("prediction").notNull(),
  confidence: decimal("confidence", { precision: 5, scale: 2 }).notNull(), // 0-100%
  alertLevel: varchar("alert_level").notNull(), // low, medium, high, critical
  predictedDate: timestamp("predicted_date"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Tasks for Field Agents
export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  assignedTo: varchar("assigned_to").references(() => users.id).notNull(),
  hamletId: varchar("hamlet_id").references(() => hamlets.id),
  waterAssetId: varchar("water_asset_id").references(() => waterAssets.id),
  type: varchar("type").notNull(), // inspection, maintenance, testing, survey
  title: varchar("title").notNull(),
  description: text("description"),
  priority: varchar("priority").default("medium"), // low, medium, high
  status: varchar("status").default("pending"), // pending, in-progress, completed
  dueDate: timestamp("due_date"),
  completedAt: timestamp("completed_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  problemReports: many(problemReports),
  waterQualityTests: many(waterQualityTests),
  assignedTasks: many(tasks),
}));

export const hamletsRelations = relations(hamlets, ({ many }) => ({
  waterAssets: many(waterAssets),
  problemReports: many(problemReports),
  predictions: many(predictions),
  tasks: many(tasks),
}));

export const waterAssetsRelations = relations(waterAssets, ({ one, many }) => ({
  hamlet: one(hamlets, {
    fields: [waterAssets.hamletId],
    references: [hamlets.id],
  }),
  problemReports: many(problemReports),
  waterQualityTests: many(waterQualityTests),
  tasks: many(tasks),
}));

export const problemReportsRelations = relations(problemReports, ({ one }) => ({
  user: one(users, {
    fields: [problemReports.userId],
    references: [users.id],
  }),
  hamlet: one(hamlets, {
    fields: [problemReports.hamletId],
    references: [hamlets.id],
  }),
  waterAsset: one(waterAssets, {
    fields: [problemReports.waterAssetId],
    references: [waterAssets.id],
  }),
  assignee: one(users, {
    fields: [problemReports.assignedTo],
    references: [users.id],
  }),
}));

export const waterQualityTestsRelations = relations(waterQualityTests, ({ one }) => ({
  waterAsset: one(waterAssets, {
    fields: [waterQualityTests.waterAssetId],
    references: [waterAssets.id],
  }),
  tester: one(users, {
    fields: [waterQualityTests.testedBy],
    references: [users.id],
  }),
}));

export const predictionsRelations = relations(predictions, ({ one }) => ({
  hamlet: one(hamlets, {
    fields: [predictions.hamletId],
    references: [hamlets.id],
  }),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  assignee: one(users, {
    fields: [tasks.assignedTo],
    references: [users.id],
  }),
  hamlet: one(hamlets, {
    fields: [tasks.hamletId],
    references: [hamlets.id],
  }),
  waterAsset: one(waterAssets, {
    fields: [tasks.waterAssetId],
    references: [waterAssets.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertHamletSchema = createInsertSchema(hamlets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWaterAssetSchema = createInsertSchema(waterAssets).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertProblemReportSchema = createInsertSchema(problemReports).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWaterQualityTestSchema = createInsertSchema(waterQualityTests).omit({
  id: true,
  createdAt: true,
});

export const insertPredictionSchema = createInsertSchema(predictions).omit({
  id: true,
  createdAt: true,
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  dueDate: z.string().optional().nullable(),
});

// Types
export type User = typeof users.$inferSelect;
export type UpsertUser = typeof users.$inferInsert;
export type Hamlet = typeof hamlets.$inferSelect;
export type InsertHamlet = z.infer<typeof insertHamletSchema>;
export type WaterAsset = typeof waterAssets.$inferSelect;
export type InsertWaterAsset = z.infer<typeof insertWaterAssetSchema>;
export type ProblemReport = typeof problemReports.$inferSelect;
export type InsertProblemReport = z.infer<typeof insertProblemReportSchema>;
export type WaterQualityTest = typeof waterQualityTests.$inferSelect;
export type InsertWaterQualityTest = z.infer<typeof insertWaterQualityTestSchema>;
export type Prediction = typeof predictions.$inferSelect;
export type InsertPrediction = z.infer<typeof insertPredictionSchema>;
export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;
