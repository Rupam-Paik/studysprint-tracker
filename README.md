# StudySprint — Smart Study Planner

StudySprint is a browser-based personal study planner that turns daily study logs into clear weekly progress, subject breakdowns, weakest-subject detection, smart revision reminders, focus sprints, and AI-powered study coaching with **Astra**, your moveable cosmic star-navigator mascot.

## Features

- **F1 — Log Study Sessions with Validation**: Record Date, Subject, optional Topic, Minutes Studied, and Confidence (1–5). Rejects empty fields, non-positive or unrealistic durations, invalid calendar dates, and future dates.
- **F2 — Persistent Saved History**: Displays all sessions newest-first and saves automatically in browser `localStorage` (no account or login required).
- **F3 — Edit & Delete Records**: Update or remove any logged session; dashboard totals, charts, weakest subject, and smart alerts recalculate immediately.
- **F4 — Search & Filtering**: Filter history by subject, custom date range (or quick *Last 7 Days*), and live keyword search across subjects, topics, and dates.
- **F5 — Weekly Goal & Interactive Dashboard**: Editable weekly study-hours goal, 7-day study hours total (today + prior 6 days), progress bar, weakest-subject detector (lowest recorded confidence), Study Time per Subject chart (*Last 7 Days* / *All Time*), and 7-Day Study Rhythm chart.
- **F6 — Dynamic Smart Alerts**: Date-aware inactive-subject alerts (e.g., *"You haven't studied Science for 3 days. Time to revise it!"*), weekly shortfall & daily pace reminders, low-confidence revision prompts, and upcoming exam alerts.
- **Bonus Features**:
  - **Cosmic Focus Sprint Timer**: 15m / 25m / 45m presets that log completed sessions directly into study history.
  - **Exam Countdown Planner**: Track upcoming exams and feed deadlines into Smart Alerts.
  - **Study Streak Counter**: Tracks consecutive active study days.
  - **Astra — Moveable & Talkable Cosmic Mascot**: Drag Astra anywhere on screen and chat with an AI study coach grounded in your real dashboard data.

## Tech Stack & Tools Used

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Motion (`motion/react`), Lucide React icons
- **Backend API**: Node.js, Express (`server.ts`), `@google/genai` SDK (`gemini-4-hydrogen`) for Astra Study Coach
- **Build & Tooling**: Vite 8, `tsx`, Node built-in test runner (`node:test`)

## Local Development

```bash
npm install
npm run dev
```

Run unit tests:

```bash
npx --yes tsx --test src/utils/studyAnalytics.test.ts
```

Optional environment variable for AI coaching in `.env`:

```bash
GEMINI_API_KEY="your_api_key_here"
```
