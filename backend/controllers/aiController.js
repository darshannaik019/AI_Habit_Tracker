import Habit from "../models/Habit.js";
import HabitLog from "../models/HabitLog.js";
import {
  generateWeeklyReport,
  generateHabitSuggestions,
  generateStreakRecoveryPlan,
  generateChatResponse,
  generateMorningMotivation,
} from "../services/geminiService.js";
import { last30Days, startOfWeek, endOfWeek } from "../utils/dateHelpers.js";

// Helper to get timezone from request
const getTimezone = (req) => {
  return req.headers["x-timezone"] || req.query.timezone || "";
};

// 1. Weekly AI Report (POST /api/ai/weekly-report)
export const getWeeklyReport = async (req, res) => {
  try {
    const tz = getTimezone(req);
    const habits = await Habit.find({ userId: req.user._id });
    
    // Fetch logs from last week to this week (last 14 days)
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - 14);

    const logs = await HabitLog.find({
      userId: req.user._id,
      completedDate: {
        $gte: start.toISOString().slice(0, 10),
        $lte: end.toISOString().slice(0, 10),
      },
    });

    const content = await generateWeeklyReport(req.user, habits, logs);
    res.json({ content });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 2. Habit Suggestions (POST /api/ai/suggest-habits)
export const suggestHabits = async (req, res) => {
  try {
    const { goals, productiveTime, struggles } = req.body;
    
    if (!goals || !productiveTime || !struggles) {
      return res.status(400).json({ message: "goals, productiveTime, and struggles are required" });
    }

    const habits = await Habit.find({ userId: req.user._id });
    const suggestions = await generateHabitSuggestions(req.user, goals, productiveTime, struggles, habits);

    res.json({ suggestions });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 3. Streak Recovery Plan (POST /api/ai/recovery-plan)
export const getRecoveryPlan = async (req, res) => {
  try {
    const { habitId } = req.body;
    if (!habitId) {
      return res.status(400).json({ message: "habitId is required" });
    }

    const habit = await Habit.findOne({ _id: habitId, userId: req.user._id });
    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }

    const logs = await HabitLog.find({ userId: req.user._id, habitId }).sort({ completedDate: -1 });
    const content = await generateStreakRecoveryPlan(req.user, habit, logs);

    res.json({ content });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 4. Habit Chat Assistant (POST /api/ai/chat)
export const chatWithAssistant = async (req, res) => {
  try {
    const { question } = req.body;
    if (!question) {
      return res.status(400).json({ message: "question is required" });
    }

    const habits = await Habit.find({ userId: req.user._id });
    // Fetch logs from last 30 days as context
    const tz = getTimezone(req);
    const days = last30Days(tz);
    const logs = await HabitLog.find({
      userId: req.user._id,
      completedDate: { $gte: days[0], $lte: days[days.length - 1] },
    });

    const content = await generateChatResponse(req.user, question, habits, logs);
    res.json({ content });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 5. Morning Motivation Generator (GET /api/ai/morning)
export const getMorningMotivationMessage = async (req, res) => {
  try {
    const habits = await Habit.find({ userId: req.user._id, isArchived: false });
    const logs = await HabitLog.find({ userId: req.user._id }).sort({ completedDate: -1 });

    const content = await generateMorningMotivation(req.user, habits, logs);
    res.json({ content });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
