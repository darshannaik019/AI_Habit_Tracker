import express from "express";
import {
  markComplete,
  unmarkComplete,
  getTodayStatus,
  getLogsByRange,
  getWeeklyLogs,
  getMonthlyLogs,
  getYearlyLogs,
  getHeatmapData,
  getHabitStats,
  getCurrentStreak,
  getLongestStreak,
  getMissedDays,
  getCompletionPercentage,
} from "../controllers/logController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// Apply auth middleware to all routes
router.use(protect);

router.post("/", markComplete);
router.delete("/", unmarkComplete);
router.get("/today", getTodayStatus);
router.get("/range", getLogsByRange);
router.get("/weekly", getWeeklyLogs);
router.get("/monthly", getMonthlyLogs);
router.get("/yearly", getYearlyLogs);
router.get("/heatmap", getHeatmapData);
router.get("/stats", getHabitStats);
router.get("/streak/current", getCurrentStreak);
router.get("/streak/longest", getLongestStreak);
router.get("/missed", getMissedDays);
router.get("/completion-rate", getCompletionPercentage);

export default router;
