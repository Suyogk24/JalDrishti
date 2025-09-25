import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, verifyFirebaseToken, isAuthenticated } from "./firebaseAuth";
import {
  insertProblemReportSchema,
  insertWaterQualityTestSchema,
  insertWaterAssetSchema,
  insertHamletSchema,
  insertTaskSchema,
  insertPredictionSchema,
} from "@shared/schema";
import { USER_ROLES, hasPermission, requirePermission } from "@shared/rbac";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware - restored for production
  await setupAuth(app);

  // Firebase auth routes are handled in setupAuth function

  // Dashboard stats
  app.get("/api/dashboard/stats", verifyFirebaseToken, async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Hamlets
  app.get("/api/hamlets", verifyFirebaseToken, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.uid);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Role-based hamlet visibility
      let hamlets;
      if (user.role === 'admin') {
        hamlets = await storage.getHamlets();
      } else if (user.role === 'agent') {
        hamlets = await storage.getHamletsForAgent(user.id);
      } else {
        // Community members see all hamlets (read-only)
        hamlets = await storage.getHamlets();
      }

      res.json(hamlets);
    } catch (error) {
      console.error("Error fetching hamlets:", error);
      res.status(500).json({ message: "Failed to fetch hamlets" });
    }
  });

  app.post("/api/hamlets", verifyFirebaseToken, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.uid);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      requirePermission(user.role as any, 'CREATE_HAMLET');

      const hamletData = insertHamletSchema.parse(req.body);
      const hamlet = await storage.createHamlet(hamletData);
      res.status(201).json(hamlet);
    } catch (error: any) {
      console.error("Error creating hamlet:", error);
      if (error.message.includes('Access denied')) {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
      res
        .status(400)
        .json({ message: error.message || "Failed to create hamlet" });
    }
  });

  // Water Assets
  app.get("/api/water-assets", verifyFirebaseToken, async (req, res) => {
    try {
      const { hamletId } = req.query;
      const assets = hamletId
        ? await storage.getWaterAssetsByHamlet(hamletId as string)
        : await storage.getWaterAssets();
      res.json(assets);
    } catch (error) {
      console.error("Error fetching water assets:", error);
      res.status(500).json({ message: "Failed to fetch water assets" });
    }
  });

  app.post("/api/water-assets", verifyFirebaseToken, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.uid);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      requirePermission(user.role as any, 'CREATE_WATER_ASSET');

      const assetData = insertWaterAssetSchema.parse(req.body);
      const asset = await storage.createWaterAsset(assetData);
      res.status(201).json(asset);
    } catch (error: any) {
      console.error("Error creating water asset:", error);
      if (error.message.includes('Access denied')) {
        return res.status(403).json({ message: "Insufficient permissions" });
      }
      res
        .status(400)
        .json({ message: error.message || "Failed to create water asset" });
    }
  });

  app.patch("/api/water-assets/:id", verifyFirebaseToken, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.uid);
      if (!user || !["admin", "agent"].includes(user.role)) {
        return res.status(403).json({ message: "Insufficient permissions" });
      }

      const { id } = req.params;
      const updates = req.body;
      const asset = await storage.updateWaterAsset(id, updates);
      res.json(asset);
    } catch (error: any) {
      console.error("Error updating water asset:", error);
      res
        .status(400)
        .json({ message: error.message || "Failed to update water asset" });
    }
  });

  // Problem Reports
  app.get("/api/problem-reports", verifyFirebaseToken, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.uid);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const reports =
        user.role === "admin"
          ? await storage.getProblemReports()
          : await storage.getProblemReportsByUser(user.id);

      res.json(reports);
    } catch (error) {
      console.error("Error fetching problem reports:", error);
      res.status(500).json({ message: "Failed to fetch problem reports" });
    }
  });

  app.post("/api/problem-reports", verifyFirebaseToken, async (req: any, res) => {
    try {
      const reportData = {
        ...insertProblemReportSchema.parse(req.body),
        userId: req.user.uid,
      };
      const report = await storage.createProblemReport(reportData);
      res.status(201).json(report);
    } catch (error: any) {
      console.error("Error creating problem report:", error);
      res
        .status(400)
        .json({ message: error.message || "Failed to create problem report" });
    }
  });

  app.patch(
    "/api/problem-reports/:id",
    verifyFirebaseToken,
    async (req: any, res) => {
      try {
        const user = await storage.getUser(req.user.uid);
        if (!user || !["admin", "agent"].includes(user.role)) {
          return res.status(403).json({ message: "Insufficient permissions" });
        }

        const { id } = req.params;
        const updates = req.body;
        const report = await storage.updateProblemReport(id, updates);
        res.json(report);
      } catch (error: any) {
        console.error("Error updating problem report:", error);
        res
          .status(400)
          .json({
            message: error.message || "Failed to update problem report",
          });
      }
    },
  );

  // Water Quality Tests
  app.get("/api/water-quality-tests", verifyFirebaseToken, async (req, res) => {
    try {
      const { assetId } = req.query;
      const tests = assetId
        ? await storage.getWaterQualityTestsByAsset(assetId as string)
        : await storage.getWaterQualityTests();
      res.json(tests);
    } catch (error) {
      console.error("Error fetching water quality tests:", error);
      res.status(500).json({ message: "Failed to fetch water quality tests" });
    }
  });

  app.post(
    "/api/water-quality-tests",
    verifyFirebaseToken,
    async (req: any, res) => {
      try {
        const user = await storage.getUser(req.user.uid);
        if (!user || !["admin", "agent"].includes(user.role)) {
          return res.status(403).json({ message: "Insufficient permissions" });
        }

        const testData = {
          ...insertWaterQualityTestSchema.parse(req.body),
          testedBy: req.user.uid,
        };
        const test = await storage.createWaterQualityTest(testData);
        res.status(201).json(test);
      } catch (error: any) {
        console.error("Error creating water quality test:", error);
        res
          .status(400)
          .json({
            message: error.message || "Failed to create water quality test",
          });
      }
    },
  );

  // Predictions
  app.get("/api/predictions", verifyFirebaseToken, async (req, res) => {
    try {
      const { active } = req.query;
      const predictions =
        active === "true"
          ? await storage.getActivePredictions()
          : await storage.getPredictions();
      res.json(predictions);
    } catch (error) {
      console.error("Error fetching predictions:", error);
      res.status(500).json({ message: "Failed to fetch predictions" });
    }
  });

  app.post("/api/predictions", verifyFirebaseToken, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.uid);
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Insufficient permissions" });
      }

      const predictionData = insertPredictionSchema.parse(req.body);
      const prediction = await storage.createPrediction(predictionData);
      res.status(201).json(prediction);
    } catch (error: any) {
      console.error("Error creating prediction:", error);
      res
        .status(400)
        .json({ message: error.message || "Failed to create prediction" });
    }
  });

  // Tasks
  app.get("/api/tasks", verifyFirebaseToken, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.uid);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const tasks =
        user.role === "admin"
          ? await storage.getTasks()
          : await storage.getTasksByUser(user.id);

      res.json(tasks);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.post("/api/tasks", verifyFirebaseToken, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.uid);
      if (user?.role !== "admin") {
        return res.status(403).json({ message: "Insufficient permissions" });
      }

      const taskData = insertTaskSchema.parse(req.body);
      const task = await storage.createTask(taskData);
      res.status(201).json(task);
    } catch (error: any) {
      console.error("Error creating task:", error);
      res
        .status(400)
        .json({ message: error.message || "Failed to create task" });
    }
  });

  app.patch("/api/tasks/:id", verifyFirebaseToken, async (req: any, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const task = await storage.updateTask(id, updates);
      res.json(task);
    } catch (error: any) {
      console.error("Error updating task:", error);
      res
        .status(400)
        .json({ message: error.message || "Failed to update task" });
    }
  });

  // Add demo page route

  const httpServer = createServer(app);
  return httpServer;
}
