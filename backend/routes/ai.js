import express from "express";
import rateLimit from "express-rate-limit";
import {
  getWeeklyReport,
  suggestHabits,
  getRecoveryPlan,
  chatWithAssistant,
  getMorningMotivationMessage,
} from "../controllers/aiController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// Rate limiter for AI routes: 30 requests per 15 minutes per IP
const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30,
  message: {
    message: "Too many request attempts to the AI Coach. Please try again in 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Apply auth and rate-limiting middleware to all routes
router.use(protect);
router.use(aiLimiter);

router.post("/weekly-report", getWeeklyReport);
router.post("/suggest-habits", suggestHabits);
router.post("/recovery-plan", getRecoveryPlan);
router.post("/chat", chatWithAssistant);
router.get("/morning", getMorningMotivationMessage);

export default router;
