import {
  users,
  hamlets,
  waterAssets,
  problemReports,
  waterQualityTests,
  predictions,
  tasks,
  type User,
  type UpsertUser,
  type Hamlet,
  type InsertHamlet,
  type WaterAsset,
  type InsertWaterAsset,
  type ProblemReport,
  type InsertProblemReport,
  type WaterQualityTest,
  type InsertWaterQualityTest,
  type Prediction,
  type InsertPrediction,
  type Task,
  type InsertTask,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, like, count } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;
  deleteUser(id: string): Promise<void>;
  
  // Hamlet operations
  getHamlets(): Promise<Hamlet[]>;
  getHamletsForAgent(agentId: string): Promise<Hamlet[]>;
  getHamlet(id: string): Promise<Hamlet | undefined>;
  createHamlet(hamlet: InsertHamlet): Promise<Hamlet>;
  updateHamlet(id: string, updates: Partial<Hamlet>): Promise<Hamlet>;
  
  // Water Asset operations
  getWaterAssets(): Promise<WaterAsset[]>;
  getWaterAssetsByHamlet(hamletId: string): Promise<WaterAsset[]>;
  getWaterAsset(id: string): Promise<WaterAsset | undefined>;
  createWaterAsset(asset: InsertWaterAsset): Promise<WaterAsset>;
  updateWaterAsset(id: string, updates: Partial<WaterAsset>): Promise<WaterAsset>;
  
  // Problem Report operations
  getProblemReports(): Promise<ProblemReport[]>;
  getProblemReportsByUser(userId: string): Promise<ProblemReport[]>;
  getProblemReport(id: string): Promise<ProblemReport | undefined>;
  createProblemReport(report: InsertProblemReport): Promise<ProblemReport>;
  updateProblemReport(id: string, updates: Partial<ProblemReport>): Promise<ProblemReport>;
  
  // Water Quality Test operations
  getWaterQualityTests(): Promise<WaterQualityTest[]>;
  getWaterQualityTestsByAsset(assetId: string): Promise<WaterQualityTest[]>;
  createWaterQualityTest(test: InsertWaterQualityTest): Promise<WaterQualityTest>;
  
  // Prediction operations
  getPredictions(): Promise<Prediction[]>;
  getActivePredictions(): Promise<Prediction[]>;
  createPrediction(prediction: InsertPrediction): Promise<Prediction>;
  
  // Task operations
  getTasks(): Promise<Task[]>;
  getTasksByUser(userId: string): Promise<Task[]>;
  createTask(task: InsertTask): Promise<Task>;
  updateTask(id: string, updates: Partial<Task>): Promise<Task>;
  deleteTask(id: string): Promise<void>;
  
  // Analytics
  getDashboardStats(): Promise<{
    totalHamlets: number;
    totalWaterAssets: number;
    pendingReports: number;
    activePredictions: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations (required for Replit Auth)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(users.firstName, users.lastName);
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async deleteUser(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  // Hamlet operations
  async getHamlets(): Promise<Hamlet[]> {
    return await db.select().from(hamlets).orderBy(hamlets.name);
  }

  async getHamlet(id: string): Promise<Hamlet | undefined> {
    const [hamlet] = await db.select().from(hamlets).where(eq(hamlets.id, id));
    return hamlet;
  }

  async createHamlet(hamlet: InsertHamlet): Promise<Hamlet> {
    const [newHamlet] = await db.insert(hamlets).values(hamlet).returning();
    return newHamlet;
  }

  async getHamletsForAgent(agentId: string): Promise<Hamlet[]> {
    return await db.select().from(hamlets)
      .where(eq(hamlets.assignedAgentId, agentId))
      .orderBy(hamlets.name);
  }

  async updateHamlet(id: string, updates: Partial<Hamlet>): Promise<Hamlet> {
    const [updatedHamlet] = await db
      .update(hamlets)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(hamlets.id, id))
      .returning();
    return updatedHamlet;
  }

  // Water Asset operations
  async getWaterAssets(): Promise<WaterAsset[]> {
    return await db.select().from(waterAssets).orderBy(waterAssets.name);
  }

  async getWaterAssetsByHamlet(hamletId: string): Promise<WaterAsset[]> {
    return await db
      .select()
      .from(waterAssets)
      .where(eq(waterAssets.hamletId, hamletId))
      .orderBy(waterAssets.name);
  }

  async getWaterAsset(id: string): Promise<WaterAsset | undefined> {
    const [asset] = await db.select().from(waterAssets).where(eq(waterAssets.id, id));
    return asset;
  }

  async createWaterAsset(asset: InsertWaterAsset): Promise<WaterAsset> {
    const [newAsset] = await db.insert(waterAssets).values(asset).returning();
    return newAsset;
  }

  async updateWaterAsset(id: string, updates: Partial<WaterAsset>): Promise<WaterAsset> {
    const [updatedAsset] = await db
      .update(waterAssets)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(waterAssets.id, id))
      .returning();
    return updatedAsset;
  }

  // Problem Report operations
  async getProblemReports(): Promise<ProblemReport[]> {
    return await db
      .select()
      .from(problemReports)
      .orderBy(desc(problemReports.createdAt));
  }

  async getProblemReportsByUser(userId: string): Promise<ProblemReport[]> {
    return await db
      .select()
      .from(problemReports)
      .where(eq(problemReports.userId, userId))
      .orderBy(desc(problemReports.createdAt));
  }

  async getProblemReport(id: string): Promise<ProblemReport | undefined> {
    const [report] = await db
      .select()
      .from(problemReports)
      .where(eq(problemReports.id, id));
    return report;
  }

  async createProblemReport(report: InsertProblemReport): Promise<ProblemReport> {
    const [newReport] = await db
      .insert(problemReports)
      .values(report)
      .returning();
    return newReport;
  }

  async updateProblemReport(id: string, updates: Partial<ProblemReport>): Promise<ProblemReport> {
    const [updatedReport] = await db
      .update(problemReports)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(problemReports.id, id))
      .returning();
    return updatedReport;
  }

  // Water Quality Test operations
  async getWaterQualityTests(): Promise<WaterQualityTest[]> {
    return await db
      .select()
      .from(waterQualityTests)
      .orderBy(desc(waterQualityTests.createdAt));
  }

  async getWaterQualityTestsByAsset(assetId: string): Promise<WaterQualityTest[]> {
    return await db
      .select()
      .from(waterQualityTests)
      .where(eq(waterQualityTests.waterAssetId, assetId))
      .orderBy(desc(waterQualityTests.createdAt));
  }

  async createWaterQualityTest(test: InsertWaterQualityTest): Promise<WaterQualityTest> {
    const [newTest] = await db
      .insert(waterQualityTests)
      .values(test)
      .returning();
    return newTest;
  }

  // Prediction operations
  async getPredictions(): Promise<Prediction[]> {
    return await db
      .select()
      .from(predictions)
      .orderBy(desc(predictions.createdAt));
  }

  async getActivePredictions(): Promise<Prediction[]> {
    return await db
      .select()
      .from(predictions)
      .where(eq(predictions.isActive, true))
      .orderBy(desc(predictions.confidence));
  }

  async createPrediction(prediction: InsertPrediction): Promise<Prediction> {
    const [newPrediction] = await db
      .insert(predictions)
      .values(prediction)
      .returning();
    return newPrediction;
  }

  // Task operations
  async getTasks(): Promise<Task[]> {
    return await db
      .select()
      .from(tasks)
      .orderBy(desc(tasks.createdAt));
  }

  async getTasksByUser(userId: string): Promise<Task[]> {
    return await db
      .select()
      .from(tasks)
      .where(eq(tasks.assignedTo, userId))
      .orderBy(tasks.dueDate);
  }

  async createTask(task: InsertTask): Promise<Task> {
    const taskData = {
      ...task,
      dueDate: task.dueDate ? new Date(task.dueDate) : null
    };
    const [newTask] = await db.insert(tasks).values(taskData).returning();
    return newTask;
  }

  async updateTask(id: string, updates: Partial<Task>): Promise<Task> {
    const [updatedTask] = await db
      .update(tasks)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(tasks.id, id))
      .returning();
    return updatedTask;
  }

  async deleteTask(id: string): Promise<void> {
    await db.delete(tasks).where(eq(tasks.id, id));
  }

  // Analytics
  async getDashboardStats() {
    const [hamletsCount] = await db.select({ count: count() }).from(hamlets);
    const [assetsCount] = await db.select({ count: count() }).from(waterAssets);
    const [pendingReportsCount] = await db
      .select({ count: count() })
      .from(problemReports)
      .where(or(eq(problemReports.status, "pending"), eq(problemReports.status, "in-progress")));
    const [predictionsCount] = await db
      .select({ count: count() })
      .from(predictions)
      .where(eq(predictions.isActive, true));

    return {
      totalHamlets: hamletsCount.count,
      totalWaterAssets: assetsCount.count,
      pendingReports: pendingReportsCount.count,
      activePredictions: predictionsCount.count,
    };
  }
}

export const storage = new DatabaseStorage();
