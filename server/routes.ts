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

  // Dashboard stats - auth disabled for testing
  app.get("/api/dashboard/stats", async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      res.status(500).json({ message: "Failed to fetch dashboard stats" });
    }
  });

  // Hamlets - auth disabled for testing
  app.get("/api/hamlets", async (req: any, res) => {
    try {
      // Return all hamlets for admin testing
      const hamlets = await storage.getHamlets();
      res.json(hamlets);
    } catch (error) {
      console.error("Error fetching hamlets:", error);
      res.status(500).json({ message: "Failed to fetch hamlets" });
    }
  });

  app.post("/api/hamlets", async (req: any, res) => {
    try {
      const hamletData = insertHamletSchema.parse(req.body);
      const hamlet = await storage.createHamlet(hamletData);
      res.status(201).json(hamlet);
    } catch (error: any) {
      console.error("Error creating hamlet:", error);
      res
        .status(400)
        .json({ message: error.message || "Failed to create hamlet" });
    }
  });

  // Water Assets
  app.get("/api/water-assets", async (req, res) => {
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

  app.post("/api/water-assets", async (req: any, res) => {
    try {
      const assetData = insertWaterAssetSchema.parse(req.body);
      const asset = await storage.createWaterAsset(assetData);
      res.status(201).json(asset);
    } catch (error: any) {
      console.error("Error creating water asset:", error);
      res
        .status(400)
        .json({ message: error.message || "Failed to create water asset" });
    }
  });

  app.patch("/api/water-assets/:id", async (req: any, res) => {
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

  // Problem Reports - auth disabled for testing
  app.get("/api/problem-reports", async (req: any, res) => {
    try {
      const reports = await storage.getProblemReports();
      res.json(reports);
    } catch (error) {
      console.error("Error fetching problem reports:", error);
      res.status(500).json({ message: "Failed to fetch problem reports" });
    }
  });

  app.post("/api/problem-reports", async (req: any, res) => {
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

  // Predictions - auth disabled for testing
  app.get("/api/predictions", async (req, res) => {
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

  // Tasks - auth disabled for testing
  app.get("/api/tasks", async (req: any, res) => {
    try {
      const tasks = await storage.getTasks();
      res.json(tasks);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      res.status(500).json({ message: "Failed to fetch tasks" });
    }
  });

  app.post("/api/tasks", async (req: any, res) => {
    try {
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

  app.patch("/api/tasks/:id", async (req: any, res) => {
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

  app.delete("/api/tasks/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteTask(id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting task:", error);
      res.status(400).json({ message: error.message || "Failed to delete task" });
    }
  });

  // Users endpoint
  app.get("/api/users", async (req: any, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });

  // Export reports endpoint
  app.get("/api/admin/export", async (req, res) => {
    try {
      const [reports, hamlets, tasks] = await Promise.all([
        storage.getProblemReports(),
        storage.getHamlets(),
        storage.getTasks()
      ]);
      
      const exportData = {
        reports: reports.length,
        hamlets: hamlets.length,
        tasks: tasks.length,
        generatedAt: new Date().toISOString(),
        data: { reports, hamlets, tasks }
      };
      
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename="water_management_report.json"');
      res.json(exportData);
    } catch (error) {
      console.error("Error exporting data:", error);
      res.status(500).json({ message: "Failed to export data" });
    }
  });

  // Admin endpoints
  app.post("/api/admin/users", async (req, res) => {
    try {
      const userData = req.body;
      const user = await storage.upsertUser(userData);
      res.status(201).json(user);
    } catch (error: any) {
      console.error("Error creating user:", error);
      res.status(400).json({ message: error.message || "Failed to create user" });
    }
  });

  app.patch("/api/admin/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const updatedUser = await storage.updateUser(id, updates);
      res.json(updatedUser);
    } catch (error: any) {
      console.error("Error updating user:", error);
      res.status(400).json({ message: error.message || "Failed to update user" });
    }
  });

  app.delete("/api/admin/users/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteUser(id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting user:", error);
      res.status(400).json({ message: error.message || "Failed to delete user" });
    }
  });

  app.delete("/api/tasks/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteTask(id);
      res.status(204).send();
    } catch (error: any) {
      console.error("Error deleting task:", error);
      res.status(400).json({ message: error.message || "Failed to delete task" });
    }
  });

  // Add demo page route

  // Rainfall data API endpoint
  app.get("/api/rainfall-data", async (req, res) => {
    try {
      // List of 36 Indian states/UTs
      const stateNames = [
        "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"
      ];
      // For demo: every 8th state will have no data (simulate failure)
      const stateData = stateNames.map((state, idx) => {
        if ((idx + 1) % 8 === 0) {
          // Simulate failed state
          return {
            state,
            statusCode: 404,
            message: "No data found",
            recordCount: 0,
            totalDistricts: 0,
            successfulDistricts: 0,
            failedDistricts: 0,
            districts: []
          };
        }
        const districts = [1, 2, 3].map(d => ({
          district: `${state} District ${d}`,
          statusCode: 200,
          message: "Success",
          recordCount: 2,
          data: [
            { stationName: `${state} Station ${d}A`, dataValue: 50 + idx + d, dataTime: new Date("2024-09-25") },
            { stationName: `${state} Station ${d}B`, dataValue: 60 + idx + d, dataTime: new Date("2024-09-25") }
          ]
        }));
        return {
          state,
          statusCode: 200,
          message: "Data retrieved successfully",
          recordCount: districts.reduce((sum, dist) => sum + dist.recordCount, 0),
          totalDistricts: districts.length,
          successfulDistricts: districts.length,
          failedDistricts: 0,
          districts
        };
      });
        const mockRainfallData = {
          totalStatesProcessed: stateData.length,
          successfulStates: stateData.length,
          failedStates: 0,
          totalRainfallRecords: stateData.reduce((sum, s) => sum + s.recordCount, 0),
          dateRange: {
            startDate: "2024-01-01",
            endDate: "2024-12-31"
          },
          timestamp: new Date().toISOString(),
          stateData
        };
      res.json(mockRainfallData);
    } catch (error) {
      console.error("Error fetching rainfall data:", error);
      res.status(500).json({ message: "Failed to fetch rainfall data" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
