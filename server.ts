import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface CoachRequestBody {
  message?: string;
  history?: Array<{ role: 'user' | 'astra'; text: string }>;
  context?: {
    weeklyHours: number;
    weeklyGoalHours: number;
    hoursShortfall: number;
    progressPercent: number;
    studyStreakDays: number;
    weakestSubject: {
      subject: string;
      avgConfidence: number;
      minConfidence: number;
      weeklyHours: number;
    } | null;
    subjectSummaries: Array<{
      subject: string;
      weeklyHours: number;
      avgConfidence: number;
      daysSinceLastStudied: number;
    }>;
    alerts: Array<{ title: string; message: string }>;
    exams: Array<{ subject: string; title: string; date: string }>;
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, geminiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/coach', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const body = (req.body ?? {}) as CoachRequestBody;
    const userMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!userMessage) {
      res.status(400).json({ error: 'Please enter a message for Astra.' });
      return;
    }
    if (userMessage.length > 800) {
      res.status(400).json({ error: 'Message is too long (max 800 characters).' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const ctx = body.context;
      const summaryLines = ctx
        ? [
            `Weekly Progress: ${ctx.weeklyHours}h studied out of ${ctx.weeklyGoalHours}h target (${ctx.progressPercent}%, ${ctx.hoursShortfall}h remaining).`,
            `Current Study Streak: ${ctx.studyStreakDays} consecutive day(s).`,
            ctx.weakestSubject
              ? `Weakest Subject (lowest confidence): ${ctx.weakestSubject.subject} (avg ${ctx.weakestSubject.avgConfidence}/5, low ${ctx.weakestSubject.minConfidence}/5, ${ctx.weakestSubject.weeklyHours}h this week).`
              : 'No subjects logged yet.',
            ctx.subjectSummaries.length > 0
              ? `Subjects breakdown: ${ctx.subjectSummaries
                  .map(
                    (s) =>
                      `${s.subject}: ${s.weeklyHours}h this week, avg confidence ${s.avgConfidence}/5, last studied ${s.daysSinceLastStudied}d ago`
                  )
                  .join('; ')}.`
              : '',
            ctx.alerts.length > 0
              ? `Active Smart Alerts: ${ctx.alerts.map((a) => a.message).join(' | ')}`
              : '',
            ctx.exams.length > 0
              ? `Upcoming Exams: ${ctx.exams.map((e) => `${e.title} (${e.subject}) on ${e.date}`).join('; ')}`
              : 'No upcoming exams scheduled.',
          ]
            .filter(Boolean)
            .join('\n')
        : 'No dashboard context supplied.';

      const recentHistory = Array.isArray(body.history)
        ? body.history
            .slice(-6)
            .map((m) => `${m.role === 'user' ? 'Student' : 'Astra'}: ${m.text}`)
            .join('\n')
        : '';

      const systemInstruction = [
        'You are Astra, the cosmic star-navigator study mascot inside StudySprint — Smart Study Planner.',
        'Your job is to give warm, concise, practical study coaching grounded strictly in the student’s real dashboard data below.',
        'Keep responses clear and concise (2–4 sentences or a short 3-bullet action plan).',
        'If the student writes in Bengali or Banglish, reply naturally in friendly Banglish/Bengali; otherwise reply in clear English.',
        'Do not invent fake numbers or subjects that are not in the student’s dashboard data.',
        '',
        'STUDENT DASHBOARD DATA:',
        summaryLines,
      ].join('\n');

      const prompt = recentHistory
        ? `Recent conversation:\n${recentHistory}\n\nStudent's new message: ${userMessage}`
        : userMessage;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Astra received an empty response. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unexpected error reaching Gemini AI coach.';
      console.error('[/api/coach] Error:', message);
      res.status(502).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudySprint server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start StudySprint server:', err);
  process.exit(1);
});
