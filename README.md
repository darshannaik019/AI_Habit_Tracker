# ✨ AI Habit Tracker

A premium, modern, and feature-rich MERN stack application designed to help users build and sustain healthy habits. Empowered by Google Gemini AI, this application provides users with personalized cognitive insights, intelligent weekly performance reports, habit recommendation engines, and streak recovery tips.

---

## 🚀 Key Features

*   🤖 **Gemini AI Assistant & Analytics**:
    *   **AI Coach Chat**: Directly consult an AI assistant to receive habit building tips, customized productivity strategies, and motivation.
    *   **AI Weekly Performance Reports**: Receive a structured weekly summary analyzing your trends and consistency.
    *   **Habit Suggestions**: Smart recommendations for new habits tailored to your current lifestyle.
*   📊 **Stunning Visualizations**:
    *   **Interactive Heatmaps**: Track daily consistency over time using a git-style contribution grid.
    *   **Weekly & Monthly Bar Charts**: Visualize habit logs, progress ratios, and completion metrics.
    *   **Category Distribution**: Beautiful pie chart representations of how your habits are categorized.
*   ⚡ **Smart Habit Tracking**:
    *   **Streak Tracking**: Automatic calculations of current and longest streaks.
    *   **Streak Recovery**: Intelligent detection of broken streaks with actionable recovery suggestions.
    *   **Habit Logs**: Quick logging for the current day and historical records.
*   🔒 **Robust Authentication & Security**:
    *   Secure user registration and login.
    *   Dual-token authorization scheme using JWT Access and Refresh tokens.
*   🎨 **Premium Responsive Design**:
    *   Sleek dashboard layout utilizing modern Glassmorphism aesthetics.
    *   Responsive layouts optimized for desktop, tablet, and mobile views.
    *   Clean animations, transition effects, and micro-interactions.

---

## 🛠️ Technology Stack

### Backend
*   **Runtime**: Node.js
*   **Framework**: Express.js
*   **Database**: MongoDB (via Mongoose ORM)
*   **AI Integration**: Google `@google/genai` (utilizing Gemini models)
*   **Security**: JSON Web Tokens (JWT) & BcryptJS (hashing)
*   **Deployment**: Vercel Serverless Functions

### Frontend
*   **Framework**: React (v19)
*   **Build Tool**: Vite
*   **Styling**: Tailwind CSS & Vanilla CSS
*   **Icons**: Lucide React & React Icons
*   **Charts**: Recharts
*   **Drag & Drop**: `@dnd-kit/core` & `@dnd-kit/sortable`
*   **Deployment**: Vercel

---

## 📂 Project Structure

```text
AIHABITTRACKERS/
├── backend/
│   ├── config/             # DB Connection Config
│   ├── controllers/        # Route logic (Auth, Habits, Logs, AI)
│   ├── middleware/         # Auth verification, Error Handling
│   ├── models/             # Mongoose Schemas (User, Habit, HabitLog)
│   ├── routes/             # API Endpoints
│   ├── services/           # Gemini API integrations
│   ├── tests/              # API and database tests
│   └── vercel.json         # Vercel serverless configuration
│
└── frontend/
    └── ai-habit-tracker-ui-boilerplate-code/
        ├── public/         # Static assets
        ├── src/
        │   ├── api/        # Axios configurations & Interceptors
        │   ├── components/ # Reusable UI components (AIChat, Charts, etc.)
        │   ├── context/    # Global State (Auth, Theme)
        │   ├── pages/      # View layouts (Dashboard, Stats, Landing)
        │   └── utils/      # Helpers and constants
        └── vite.config.js  # Vite settings
```

---

## 💻 Getting Started

### Prerequisites
*   Node.js (v18+)
*   MongoDB Instance (Local database or Atlas URI)
*   Google Gemini API Key

### Backend Setup
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file using the template:
   ```bash
   cp .env.example .env
   ```
4. Update the values in `.env` with your Mongo URI and Gemini API key.
5. (Optional) Run the database seeder to load mock data:
   ```bash
   npm run seed:fresh
   ```
6. Start the development server:
   ```bash
   npm run dev
   ```

### Frontend Setup
1. Navigate to the frontend folder:
   ```bash
   cd ../frontend/ai-habit-tracker-ui-boilerplate-code
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file from the example:
   ```bash
   cp .env.example .env
   ```
4. Set the `VITE_API_URL` to point to the backend server (default: `http://localhost:8000/api`).
5. Start the development server:
   ```bash
   npm run dev
   ```

---

## 🚀 Deployment to Vercel

This repository is optimized to deploy both the backend and frontend separately to Vercel:

1. **Deploying the Backend**: Select the `backend` folder as the Root Directory on Vercel. Set the required backend environment variables (`MONGO_URI`, `GEMINI_API_KEY`, etc.) in Vercel settings.
2. **Deploying the Frontend**: Select `frontend/ai-habit-tracker-ui-boilerplate-code` as the Root Directory. Set `VITE_API_URL` to point to your deployed backend URL.

For detailed, step-by-step instructions, see our [walkthrough guide](.gemini/antigravity-ide/brain/3fde4304-b8a3-4f30-95df-ad4a6c6b016e/walkthrough.md).