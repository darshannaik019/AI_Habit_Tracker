import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import "dotenv/config";
import User from "../models/User.js";
import Habit from "../models/Habit.js";
import HabitLog from "../models/HabitLog.js";
import { connectDB } from "../config/db.js";
import { format, subDays } from "date-fns";

const todayKey = () => format(new Date(), "yyyy-MM-dd");

// Seed Data definition
const demoUser = {
  name: "Alex Rivera",
  email: "alex@example.com",
  password: "password123",
  avatar: "A",
  morningMotivation: true,
};

const habitsData = [
  {
    name: "Drink 2L of water",
    description: "Stay hydrated throughout the day.",
    category: "Health",
    color: "#0ea5e9",
    icon: "💧",
    frequency: "daily",
    targetDays: 7,
    order: 0,
    streakProb: 0.9,
  },
  {
    name: "Morning run",
    description: "30-minute run before breakfast.",
    category: "Fitness",
    color: "#ef4444",
    icon: "🏃",
    frequency: "daily",
    targetDays: 5,
    order: 1,
    streakProb: 0.7,
    pattern: "weekdays",
  },
  {
    name: "Read 20 minutes",
    description: "Fiction or non-fiction, no phone.",
    category: "Learning",
    color: "#6366f1",
    icon: "📚",
    frequency: "daily",
    targetDays: 7,
    order: 2,
    streakProb: 0.8,
  },
  {
    name: "Meditate",
    description: "10 minutes of breath-focused meditation.",
    category: "Mindfulness",
    color: "#8b5cf6",
    icon: "🧘",
    frequency: "daily",
    targetDays: 7,
    order: 3,
    streakProb: 0.6,
  },
  {
    name: "Journal",
    description: "Write 3 things I'm grateful for.",
    category: "Mindfulness",
    color: "#ec4899",
    icon: "✍️",
    frequency: "daily",
    targetDays: 5,
    order: 4,
    streakProb: 0.75,
    pattern: "dropoff",
  },
  {
    name: "Strength training",
    description: "Push/pull/legs split.",
    category: "Fitness",
    color: "#f59e0b",
    icon: "💪",
    frequency: "weekly",
    targetDays: 3,
    order: 5,
    streakProb: 0.5,
  },
  {
    name: "Side project — 1hr",
    description: "Ship something small every day.",
    category: "Productivity",
    color: "#14b8a6",
    icon: "🎯",
    frequency: "daily",
    targetDays: 6,
    order: 6,
    streakProb: 0.8,
  },
];

const resetDatabase = async () => {
  console.log("Resetting database...");
  await User.deleteMany({});
  await Habit.deleteMany({});
  await HabitLog.deleteMany({});
  console.log("Database reset complete.");
};

const seedDatabase = async () => {
  console.log("Seeding database...");

  // 1. Create Demo User
  console.log("Creating demo user...");
  const user = await User.create(demoUser);
  console.log(`Demo User created: ${user.email}`);

  // 2. Create Habits
  console.log("Creating demo habits...");
  const createdHabits = [];
  for (const hData of habitsData) {
    const { streakProb, pattern, ...hFields } = hData;
    const habit = await Habit.create({
      ...hFields,
      userId: user._id,
    });
    createdHabits.push({ habit, streakProb, pattern });
    console.log(`Habit created: "${habit.name}"`);
  }

  // 3. Generate realistic completion logs over the past 90 days
  console.log("Generating completion logs (90 days history)...");
  const logs = [];
  const today = new Date();

  for (const { habit, streakProb, pattern } of createdHabits) {
    for (let i = 0; i < 90; i++) {
      const d = subDays(today, i);
      const dow = d.getDay();
      const key = format(d, "yyyy-MM-dd");

      let probability = streakProb;

      // weekdays pattern reduces probability on weekends
      if (pattern === "weekdays" && (dow === 0 || dow === 6)) {
        probability *= 0.2;
      }
      // dropoff pattern reduces probability for older dates
      if (pattern === "dropoff" && i > 30) {
        probability *= 0.3;
      }

      // Generate deterministic-ish random check based on index
      const seed = Math.sin(i * 12345 + habit.name.length * 56789);
      const rand = seed - Math.floor(seed);

      if (rand < probability) {
        logs.push({
          userId: user._id,
          habitId: habit._id,
          completedDate: key,
          notes: rand < 0.1 ? "Feeling consistent today!" : "",
        });
      }
    }
  }

  // Ensure some habits are marked completed today to give a rich dashboard view
  const today_ = todayKey();
  for (let i = 0; i < 3; i++) {
    const { habit } = createdHabits[i];
    const logExists = logs.some((l) => String(l.habitId) === String(habit._id) && l.completedDate === today_);
    if (!logExists) {
      logs.push({
        userId: user._id,
        habitId: habit._id,
        completedDate: today_,
        notes: "Today's check-in",
      });
    }
  }

  if (logs.length > 0) {
    await HabitLog.insertMany(logs);
    console.log(`Successfully seeded ${logs.length} completions logs.`);
  }

  console.log("Seeding complete. Use alex@example.com / password123 to log in.");
};

const run = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error("MONGO_URI not specified in environment.");
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);
    console.log("Database connected for seeding...");

    const args = process.argv.slice(2);
    const isReset = args.includes("--reset");
    const isFresh = args.includes("--fresh");

    if (isReset) {
      await resetDatabase();
    } else if (isFresh) {
      await resetDatabase();
      await seedDatabase();
    } else {
      // Default: seed without dropping, check if user exists
      const userExists = await User.findOne({ email: demoUser.email });
      if (userExists) {
        console.log("Demo user already exists. Use --fresh to recreate database.");
      } else {
        await seedDatabase();
      }
    }
  } catch (err) {
    console.error("Seeding failed with error:", err.message);
  } finally {
    await mongoose.disconnect();
    console.log("Database disconnected.");
  }
};

run();
