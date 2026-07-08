import test from "node:test";
import assert from "node:assert";
import mongoose from "mongoose";
import express from "express";
import { MongoMemoryServer } from "mongodb-memory-server";
import "dotenv/config";
import authRoutes from "../routes/auth.js";
import habitRoutes from "../routes/habits.js";
import logRoutes from "../routes/logs.js";
import aiRoutes from "../routes/ai.js";
import { errorHandler } from "../middleware/errorHandler.js";

// Create Express instance
const app = express();
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/habits", habitRoutes);
app.use("/api/logs", logRoutes);
app.use("/api/ai", aiRoutes);
app.use(errorHandler);

let server;
let baseUrl;
let mongoServer;
const testEmail = `test_${Date.now()}@example.com`;
const testPassword = "password123";

let accessToken = "";
let refreshToken = "";
let habitId = "";
let todayKeyStr = new Date().toISOString().slice(0, 10);

test.before(async () => {
  // Start in-memory MongoDB server
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  // Start Express on a dynamic port
  server = app.listen(0);
  const port = server.address().port;
  baseUrl = `http://localhost:${port}/api`;
  console.log(`Test server running at memory DB: ${baseUrl}`);
});

test.after(async () => {
  // Clean up and disconnect Mongoose
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongoServer) {
    await mongoServer.stop();
  }
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  console.log("Test server stopped and database disconnected.");
});

// ─── AUTHENTICATION TESTS ───────────────────────────────────────────────────

test("POST /auth/register - should register a new user successfully", async () => {
  const res = await fetch(`${baseUrl}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "Test Runner",
      email: testEmail,
      password: testPassword,
    }),
  });

  assert.strictEqual(res.status, 201);
  const data = await res.json();
  assert.ok(data.token, "Should return an access token");
  assert.ok(data.refreshToken, "Should return a refresh token");
  assert.strictEqual(data.user.email, testEmail);

  accessToken = data.token;
  refreshToken = data.refreshToken;
});

test("POST /auth/login - should authenticate user with correct credentials", async () => {
  const res = await fetch(`${baseUrl}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: testEmail,
      password: testPassword,
    }),
  });

  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.ok(data.token, "Should return access token");
  assert.ok(data.refreshToken, "Should return refresh token");
});

test("POST /auth/refresh - should issue new access and refresh tokens", async () => {
  const res = await fetch(`${baseUrl}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });

  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.ok(data.token, "Should return new access token");
  assert.ok(data.refreshToken, "Should return new refresh token");
  
  // Update our tokens with refreshed ones
  accessToken = data.token;
  refreshToken = data.refreshToken;
});

test("GET /auth/me - should retrieve user profile with valid Bearer token", async () => {
  const res = await fetch(`${baseUrl}/auth/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.strictEqual(data.user.email, testEmail);
});

// ─── HABIT MANAGEMENT TESTS ─────────────────────────────────────────────────

test("POST /habits - should create a new habit", async () => {
  const res = await fetch(`${baseUrl}/habits`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      name: "Water Plants",
      description: "Water all house plants.",
      category: "Health",
      frequency: "daily",
      targetDays: 7,
      color: "#10b981",
      icon: "🌱",
    }),
  });

  assert.strictEqual(res.status, 201);
  const data = await res.json();
  assert.strictEqual(data.name, "Water Plants");
  assert.ok(data._id);
  habitId = data._id;
});

test("PUT /habits/:id - should update habit configuration", async () => {
  const res = await fetch(`${baseUrl}/habits/${habitId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      name: "Water House Plants",
      description: "Water plants in lobby and bedroom.",
      category: "Health",
      frequency: "daily",
      targetDays: 7,
      color: "#10b981",
      icon: "🌱",
    }),
  });

  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.strictEqual(data.name, "Water House Plants");
  assert.strictEqual(data.description, "Water plants in lobby and bedroom.");
});

test("PUT /habits/:id/archive - should toggle habit archived status", async () => {
  // Archive
  let res = await fetch(`${baseUrl}/habits/${habitId}/archive`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  assert.strictEqual(res.status, 200);
  let data = await res.json();
  assert.strictEqual(data.isArchived, true);

  // Unarchive
  res = await fetch(`${baseUrl}/habits/${habitId}/archive`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  assert.strictEqual(res.status, 200);
  data = await res.json();
  assert.strictEqual(data.isArchived, false);
});

// ─── HABIT LOGS TESTS ───────────────────────────────────────────────────────

test("POST /logs - should mark habit as complete", async () => {
  const res = await fetch(`${baseUrl}/logs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      habitId,
      date: todayKeyStr,
      notes: "Completed after work",
    }),
  });

  assert.strictEqual(res.status, 201);
  const data = await res.json();
  assert.strictEqual(data.habitId, habitId);
  assert.strictEqual(data.completedDate, todayKeyStr);
});

test("GET /logs/today - should retrieve completed logs for today", async () => {
  const res = await fetch(`${baseUrl}/logs/today`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  assert.strictEqual(res.status, 200);
  const logs = await res.json();
  assert.ok(Array.isArray(logs));
  assert.ok(logs.some((l) => l.habitId === habitId));
});

test("GET /logs/range - should filter logs within date range", async () => {
  const res = await fetch(
    `${baseUrl}/logs/range?start=${todayKeyStr}&end=${todayKeyStr}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  assert.strictEqual(res.status, 200);
  const logs = await res.json();
  assert.ok(Array.isArray(logs));
  assert.strictEqual(logs.length, 1);
});

test("GET /logs/stats - should compute habit analytics", async () => {
  const res = await fetch(`${baseUrl}/logs/stats`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  assert.strictEqual(res.status, 200);
  const stats = await res.json();
  assert.ok(stats.perHabit);
  assert.ok(stats.days);
  const habitStat = stats.perHabit.find((h) => h.habitId === habitId);
  assert.ok(habitStat);
  assert.strictEqual(habitStat.currentStreak, 1);
});

test("DELETE /logs - should unmark habit completion", async () => {
  const res = await fetch(`${baseUrl}/logs`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      habitId,
      date: todayKeyStr,
    }),
  });

  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.strictEqual(data.message, "Habit completion unmarked");
});

// ─── AI INTEGRATIONS TESTS ──────────────────────────────────────────────────

test("POST /ai/weekly-report - should generate report", async () => {
  const res = await fetch(`${baseUrl}/ai/weekly-report`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.ok(data.content, "Should return report content text");
});

test("POST /ai/suggest-habits - should suggest habits", async () => {
  const res = await fetch(`${baseUrl}/ai/suggest-habits`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({
      goals: "Get fitter and sleep early",
      productiveTime: "Morning",
      struggles: "Scrolling phone at night",
    }),
  });

  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data.suggestions));
  assert.strictEqual(data.suggestions.length, 3);
});

test("POST /ai/recovery-plan - should output recovery advice", async () => {
  const res = await fetch(`${baseUrl}/ai/recovery-plan`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ habitId }),
  });

  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.ok(data.content);
});

test("POST /ai/chat - should chat with user habit history", async () => {
  const res = await fetch(`${baseUrl}/ai/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ question: "How am I doing on my fitness habits?" }),
  });

  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.ok(data.content);
});

test("GET /ai/morning - should retrieve motivational quote", async () => {
  const res = await fetch(`${baseUrl}/ai/morning`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.ok(data.content);
});

// ─── HABIT DELETION ──────────────────────────────────────────────────────────

test("DELETE /habits/:id - should delete habit and clean up logs", async () => {
  const res = await fetch(`${baseUrl}/habits/${habitId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.strictEqual(data.message, "Habit deleted");
});
