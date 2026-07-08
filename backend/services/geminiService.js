import { GoogleGenAI } from "@google/genai";
import "dotenv/config";

// Initialize GoogleGenAI client
const apiKey = process.env.GEMINI_API_KEY;
const modelName = process.env.GEMINI_MODEL || "gemini-2.5-flash";

let ai = null;
if (apiKey) {
  ai = new GoogleGenAI({ apiKey });
} else {
  console.warn("GEMINI_API_KEY is not defined in environment variables. Running in mock/fallback AI mode.");
}

// Clean JSON response helper in case model includes code blocks
const cleanJsonString = (text) => {
  let cleaned = text.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.substring(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.substring(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.substring(0, cleaned.length - 3);
  }
  return cleaned.trim();
};

/**
 * 1. Weekly AI Report
 * Generates detailed analysis of user habits and performance over the past week.
 */
export const generateWeeklyReport = async (user, habits, logs) => {
  if (!ai) {
    return `### AI Weekly Report (Fallback Mode)
Great job this week! You are maintaining consistency across your habits.
**Recommendation:** Focus on your health habits next week.`;
  }

  try {
    const dataContext = {
      user: { name: user.name },
      habits: habits.map(h => ({ id: h._id, name: h.name, category: h.category, frequency: h.frequency, targetDays: h.targetDays })),
      logs: logs.map(l => ({ habitId: l.habitId, date: l.completedDate }))
    };

    const prompt = `
You are a productivity and behavior change coach.
Generate a weekly review report for the user based on their habit tracking data.

User Data:
${JSON.stringify(dataContext, null, 2)}

Requirements:
- Structure the report in Markdown.
- Analyze their overall completion rate.
- Call out successful habits (high completions/streaks) and weakest habits.
- Highlight any missed habits.
- Provide actionable recommendations (e.g. setting smaller targets, habit stacking, etc.).
- Be positive, encouraging, and coaching-focused. Keep the tone premium and professional.
`;

    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
    });

    return response.text;
  } catch (err) {
    console.error("Gemini AI Weekly Report generation failed:", err);
    return `### AI Weekly Report (Error)
Could not generate report due to an AI service error. Please try again later.`;
  }
};

/**
 * 2. Habit Suggestions
 * Returns 3 suggestions (Beginner, Intermediate, Advanced) based on user goals.
 */
export const generateHabitSuggestions = async (user, goals, productiveTime, struggles, existingHabits) => {
  const fallbackSuggestions = [
    {
      name: "5-minute morning stretch",
      description: "Loosen up before the day starts.",
      frequency: "daily",
      category: "Health",
      icon: "🧘",
      reason: "[Beginner] Pairs naturally with your morning routine and takes very little effort."
    },
    {
      name: "No screens for first 30 mins",
      description: "Start the day offline.",
      frequency: "daily",
      category: "Mindfulness",
      icon: "😴",
      reason: "[Intermediate] Helps reduce decision fatigue and starts your morning with focus."
    },
    {
      name: "Weekly 60-minute walk",
      description: "Get fresh air and low-impact cardio.",
      frequency: "weekly",
      category: "Fitness",
      icon: "🚶",
      reason: "[Advanced] Rebuilds physical consistency on weekends."
    }
  ];

  if (!ai) {
    return fallbackSuggestions;
  }

  try {
    const prompt = `
You are a habit formation expert. Suggest exactly 3 new habits for the user:
- One "Beginner" suggestion (very low friction, takes < 5 minutes)
- One "Intermediate" suggestion (requires some effort, 10-20 minutes)
- One "Advanced" suggestion (requires dedication/scheduling, 30+ minutes)

User Context:
- Goals: ${goals}
- Most productive time of day: ${productiveTime}
- Struggles: ${struggles}
- Existing habits: ${JSON.stringify(existingHabits.map(h => h.name))}

Return ONLY a JSON object with a single root key "suggestions", containing an array of exactly 3 objects matching this schema:
{
  "suggestions": [
    {
      "name": "string",
      "description": "string",
      "category": "Health" | "Fitness" | "Learning" | "Mindfulness" | "Productivity" | "Social" | "Finance" | "Creative" | "Other",
      "frequency": "daily" | "weekly",
      "icon": "string (a single emoji representing the habit)",
      "reason": "string (Start with '[Beginner]', '[Intermediate]' or '[Advanced]' followed by a brief reason why this habit fits their goals/struggles)"
    }
  ]
}
Do not return any markdown code block formatting other than raw JSON.
`;

    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
    });

    const text = cleanJsonString(response.text);
    const parsed = JSON.parse(text);
    return parsed.suggestions || fallbackSuggestions;
  } catch (err) {
    console.error("Gemini AI Habit Suggestions failed:", err);
    return fallbackSuggestions;
  }
};

/**
 * 3. Streak Recovery Assistant
 * Suggests a recovery plan to rebuild consistency for a broken streak.
 */
export const generateStreakRecoveryPlan = async (user, habit, logs) => {
  if (!ai) {
    return `**Streak Recovery Plan (Fallback Mode)**
You had a great run with **${habit.name}**. Let's get back on track!
1. **Day 1:** Just do a mini version (5 mins).
2. **Day 2:** Increase to 15 mins.
3. **Day 3:** Back to full duration.`;
  }

  try {
    const dataContext = {
      habitName: habit.name,
      description: habit.description,
      logs: logs.map(l => l.completedDate)
    };

    const prompt = `
The user broke their completion streak for the habit "${habit.name}".
Help them recover their momentum.

Habit Context:
${JSON.stringify(dataContext, null, 2)}

Requirements:
- Generate a 3-day recovery plan.
- Include motivational guidance.
- Make the first day's goal ridiculously easy (low-friction entry point).
- Suggest one adjustment to the environment to reduce friction (e.g. laying out workout clothes, bookmarking the reading app).
- Format in clean Markdown. Keep it concise and inspiring.
`;

    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
    });

    return response.text;
  } catch (err) {
    console.error("Gemini AI Streak Recovery failed:", err);
    return `Could not load recovery plan. Let's start with a small, 5-minute version of **${habit.name}** today!`;
  }
};

/**
 * 4. Habit Chat Assistant
 * Answers productivity questions and analyzes user habit progress.
 */
export const generateChatResponse = async (user, question, habits, logs) => {
  if (!ai) {
    return `Hi Alex! I'm running in offline/mock mode. *(This is a mock response — configure a valid GEMINI_API_KEY in the backend to start chatting with Gemini.)*`;
  }

  try {
    const dataContext = {
      user: { name: user.name },
      habits: habits.map(h => ({ name: h.name, category: h.category, frequency: h.frequency, targetDays: h.targetDays })),
      logs: logs.map(l => ({ habitName: habits.find(h => String(h._id) === String(l.habitId))?.name, date: l.completedDate }))
    };

    const prompt = `
You are a productivity AI coach. You have access to the user's habits and completion logs.
Answer their questions about habits, explain their progress, or give coaching advice.

Context:
- User Data: ${JSON.stringify(dataContext, null, 2)}
- Question: ${question}

Instructions:
- Use their data to back up your claims (e.g. "I see you complete X mostly on Mondays").
- Suggest improvements if they ask for advice.
- Keep responses friendly, professional, and coaching-oriented.
- Format the response in Markdown. Keep it readable.
`;

    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
    });

    return response.text;
  } catch (err) {
    console.error("Gemini AI Chat failed:", err);
    return `Sorry, I'm having trouble analyzing your habit data right now. Let me know if I can help you with anything else!`;
  }
};

/**
 * 5. Morning Motivation Generator
 * Generates personalized daily motivation.
 */
export const generateMorningMotivation = async (user, habits, logs) => {
  if (!ai) {
    return `Good morning, ${user.name?.split(" ")[0]}! Today is a new day to build consistency. Focus on your easy wins. 💧`;
  }

  try {
    const dataContext = {
      userName: user.name,
      activeHabits: habits.map(h => h.name),
      recentLogs: logs.slice(0, 10).map(l => ({ habitName: habits.find(h => String(h._id) === String(l.habitId))?.name, date: l.completedDate }))
    };

    const prompt = `
You are a warm, supportive AI morning coach.
Generate a short, personal morning motivation message (maximum 2 sentences) for the user.

User Context:
${JSON.stringify(dataContext, null, 2)}

Requirements:
- Make it highly encouraging.
- Refer to one of their active habits (e.g., "Take a moment for your morning run today").
- Keep it under 40 words.
- Do not output any markdown headers or titles. Just output the short motivation string.
`;

    const response = await ai.models.generateContent({
      model: modelName,
      contents: prompt,
    });

    return response.text.trim();
  } catch (err) {
    console.error("Gemini AI Morning Motivation failed:", err);
    return `Good morning, ${user.name?.split(" ")[0]}! Let's keep our habits going today. One step at a time! 🎯`;
  }
};
