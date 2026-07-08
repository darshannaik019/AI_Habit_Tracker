import HabitLog from "../models/HabitLog.js";
import Habit from "../models/Habit.js";
import {
  today as getTodayKey,
  yesterday as getYesterdayKey,
  startOfWeek as getStartOfWeek,
  endOfWeek as getEndOfWeek,
  startOfMonth as getStartOfMonth,
  endOfMonth as getEndOfMonth,
  last7Days as getLast7Days,
  last30Days as getLast30Days,
  last90Days as getLast90Days,
  currentYear as getCurrentYear,
  generateDateRange,
  calcStreak,
} from "../utils/dateHelpers.js";

// Helper to check timezone from header or query
const getTimezone = (req) => {
  return req.headers["x-timezone"] || req.query.timezone || "";
};

// 1. Mark Habit Complete
export const markComplete = async (req, res) => {
  try {
    const { habitId, date, notes } = req.body;
    const tz = getTimezone(req);
    const completedDate = date || getTodayKey(tz);

    if (!habitId) {
      return res.status(400).json({ message: "habitId is required" });
    }

    // Verify habit exists and belongs to user
    const habit = await Habit.findOne({ _id: habitId, userId: req.user._id });
    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }

    if (habit.isArchived) {
      return res.status(400).json({ message: "Cannot complete an archived habit" });
    }

    // Check if log already exists
    let log = await HabitLog.findOne({
      userId: req.user._id,
      habitId,
      completedDate,
    });

    if (log) {
      return res.status(200).json(log); // return existing if duplicate
    }

    log = await HabitLog.create({
      userId: req.user._id,
      habitId,
      completedDate,
      notes: notes || "",
    });

    res.status(201).json(log);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 2. Unmark Habit Complete
export const unmarkComplete = async (req, res) => {
  try {
    const tz = getTimezone(req);
    // Support body or query for DELETE requests
    const habitId = req.body.habitId || req.query.habitId;
    const date = req.body.date || req.query.date || getTodayKey(tz);

    if (!habitId) {
      return res.status(400).json({ message: "habitId is required" });
    }

    const result = await HabitLog.findOneAndDelete({
      userId: req.user._id,
      habitId,
      completedDate: date,
    });

    if (!result) {
      return res.status(404).json({ message: "Completion log not found for this date" });
    }

    res.json({ message: "Habit completion unmarked" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 3. Get Today's Habit Status
export const getTodayStatus = async (req, res) => {
  try {
    const tz = getTimezone(req);
    const dateKey = getTodayKey(tz);

    const logs = await HabitLog.find({
      userId: req.user._id,
      completedDate: dateKey,
    });

    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 4. Get Habit Logs by Date Range
export const getLogsByRange = async (req, res) => {
  try {
    const { start, end } = req.query;
    if (!start || !end) {
      return res.status(400).json({ message: "start and end dates are required" });
    }

    const logs = await HabitLog.find({
      userId: req.user._id,
      completedDate: { $gte: start, $lte: end },
    });

    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 5. Get Weekly Habit Logs
export const getWeeklyLogs = async (req, res) => {
  try {
    const tz = getTimezone(req);
    const start = getStartOfWeek(new Date(), tz);
    const end = getEndOfWeek(new Date(), tz);

    const logs = await HabitLog.find({
      userId: req.user._id,
      completedDate: { $gte: start, $lte: end },
    });

    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 6. Get Monthly Habit Logs
export const getMonthlyLogs = async (req, res) => {
  try {
    const tz = getTimezone(req);
    const start = getStartOfMonth(new Date(), tz);
    const end = getEndOfMonth(new Date(), tz);

    const logs = await HabitLog.find({
      userId: req.user._id,
      completedDate: { $gte: start, $lte: end },
    });

    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 7. Get Yearly Habit Logs
export const getYearlyLogs = async (req, res) => {
  try {
    const tz = getTimezone(req);
    const year = getCurrentYear(tz);
    const start = `${year}-01-01`;
    const end = `${year}-12-31`;

    const logs = await HabitLog.find({
      userId: req.user._id,
      completedDate: { $gte: start, $lte: end },
    });

    res.json(logs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 8. Get Heatmap Data (Last 90 Days)
export const getHeatmapData = async (req, res) => {
  try {
    const tz = getTimezone(req);
    const days = getLast90Days(tz);
    const start = days[0];
    const end = days[days.length - 1];

    const logs = await HabitLog.find({
      userId: req.user._id,
      completedDate: { $gte: start, $lte: end },
    });

    const counts = {};
    logs.forEach((log) => {
      counts[log.completedDate] = (counts[log.completedDate] || 0) + 1;
    });

    const heatmap = days.map((date) => ({
      date,
      count: counts[date] || 0,
    }));

    res.json(heatmap);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// Helper function to calculate streaks for a habit
const getHabitStreaksAndCompletions = async (userId, habitId, days30, tz = "") => {
  const allLogs = await HabitLog.find({ userId, habitId }).sort({ completedDate: -1 });
  const sortedKeys = allLogs.map((l) => l.completedDate);
  const streaks = calcStreak(sortedKeys, tz);

  const start30 = days30[0];
  const end30 = days30[days30.length - 1];
  const completions30 = allLogs.filter((l) => l.completedDate >= start30 && l.completedDate <= end30).length;

  return {
    currentStreak: streaks.current,
    longestStreak: streaks.longest,
    completions30d: completions30,
    totalCompletions: allLogs.length,
    sortedKeys,
  };
};

// 9. Get Habit Statistics (for Dashboard/Stats page)
export const getHabitStats = async (req, res) => {
  try {
    const tz = getTimezone(req);
    const habits = await Habit.find({ userId: req.user._id, isArchived: false });
    const days30 = getLast30Days(tz);

    const perHabit = await Promise.all(
      habits.map(async (h) => {
        const stats = await getHabitStreaksAndCompletions(req.user._id, h._id, days30, tz);
        return {
          habitId: h._id,
          name: h.name,
          icon: h.icon,
          color: h.color,
          category: h.category,
          completions30d: stats.completions30d,
          currentStreak: stats.currentStreak,
          longestStreak: stats.longestStreak,
        };
      })
    );

    res.json({ perHabit, days: days30 });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 10. Get Current Streak
export const getCurrentStreak = async (req, res) => {
  try {
    const { habitId } = req.query;
    if (!habitId) return res.status(400).json({ message: "habitId is required" });

    const tz = getTimezone(req);
    const logs = await HabitLog.find({ userId: req.user._id, habitId }).sort({ completedDate: -1 });
    const keys = logs.map((l) => l.completedDate);
    const streaks = calcStreak(keys, tz);

    res.json({ currentStreak: streaks.current });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 11. Get Longest Streak
export const getLongestStreak = async (req, res) => {
  try {
    const { habitId } = req.query;
    if (!habitId) return res.status(400).json({ message: "habitId is required" });

    const tz = getTimezone(req);
    const logs = await HabitLog.find({ userId: req.user._id, habitId }).sort({ completedDate: -1 });
    const keys = logs.map((l) => l.completedDate);
    const streaks = calcStreak(keys, tz);

    res.json({ longestStreak: streaks.longest });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 12. Get Missed Days
export const getMissedDays = async (req, res) => {
  try {
    const { habitId } = req.query;
    if (!habitId) return res.status(400).json({ message: "habitId is required" });

    const habit = await Habit.findOne({ _id: habitId, userId: req.user._id });
    if (!habit) return res.status(404).json({ message: "Habit not found" });

    const logs = await HabitLog.find({ userId: req.user._id, habitId });
    const completedSet = new Set(logs.map((l) => l.completedDate));

    // Generate date range from creation to today
    const tz = getTimezone(req);
    const startStr = habit.createdAt.toISOString().slice(0, 10);
    const endStr = getTodayKey(tz);
    const range = generateDateRange(startStr, endStr);

    const missed = range.filter((d) => !completedSet.has(d));

    res.json({ missed, count: missed.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// 13. Get Completion Percentage
export const getCompletionPercentage = async (req, res) => {
  try {
    const { habitId } = req.query;
    if (!habitId) return res.status(400).json({ message: "habitId is required" });

    const habit = await Habit.findOne({ _id: habitId, userId: req.user._id });
    if (!habit) return res.status(404).json({ message: "Habit not found" });

    const logs = await HabitLog.find({ userId: req.user._id, habitId });
    
    const tz = getTimezone(req);
    const startStr = habit.createdAt.toISOString().slice(0, 10);
    const endStr = getTodayKey(tz);
    const range = generateDateRange(startStr, endStr);

    const totalDays = Math.max(1, range.length);
    const completionRate = Math.round((logs.length / totalDays) * 100);

    res.json({ completionPercentage: completionRate });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
