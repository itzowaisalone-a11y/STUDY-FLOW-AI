import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  GeminiServiceError,
  analyzeWeaknessesWithGemini,
  generateFlashcardsWithGemini,
  generateQuizWithGemini,
  generateRemedialQuizWithGemini,
  summarizeNotesWithGemini,
} from './src/server/gemini.ts';
import type {
  RemedialQuizRequestPayload,
  WeaknessAnalysisRequestPayload,
} from './src/types/study.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MIN_NOTES_LENGTH = 40;
const PORT = Number(process.env.PORT) || 3000;

function extractNotes(body: unknown): string | null {
  if (!body || typeof body !== 'object') {
    return null;
  }
  const candidate = (body as { notes?: unknown }).notes;
  if (typeof candidate !== 'string') {
    return null;
  }
  return candidate.trim();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/StudyFlow_AI_Pitch_Deck.pptx', (_req, res) => {
    const publicPath = path.resolve(__dirname, 'public', 'StudyFlow_AI_Pitch_Deck.pptx');
    const distPath = path.resolve(__dirname, 'dist', 'StudyFlow_AI_Pitch_Deck.pptx');
    const filePath = fs.existsSync(publicPath) ? publicPath : distPath;

    if (!fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Pitch deck file not found.' });
      return;
    }

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    );
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="StudyFlow_AI_Pitch_Deck.pptx"'
    );
    res.sendFile(filePath);
  });

  app.post('/api/study/summarize', async (req, res) => {
    const notes = extractNotes(req.body);
    if (!notes || notes.length < MIN_NOTES_LENGTH) {
      res.status(400).json({
        error: `Please provide at least ${MIN_NOTES_LENGTH} characters of lecture notes.`,
      });
      return;
    }

    try {
      const summary = await summarizeNotesWithGemini(notes);
      res.json({ summary });
    } catch (error) {
      const status = error instanceof GeminiServiceError ? error.status : 500;
      const message = error instanceof Error ? error.message : 'Failed to summarize notes.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/study/flashcards', async (req, res) => {
    const notes = extractNotes(req.body);
    if (!notes || notes.length < MIN_NOTES_LENGTH) {
      res.status(400).json({
        error: `Please provide at least ${MIN_NOTES_LENGTH} characters of lecture notes.`,
      });
      return;
    }

    const forceRefresh = Boolean((req.body as { forceRefresh?: unknown })?.forceRefresh);

    try {
      const flashcards = await generateFlashcardsWithGemini(notes, forceRefresh);
      res.json({ flashcards });
    } catch (error) {
      const status = error instanceof GeminiServiceError ? error.status : 500;
      const message = error instanceof Error ? error.message : 'Failed to generate flashcards.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/study/quiz', async (req, res) => {
    const notes = extractNotes(req.body);
    if (!notes || notes.length < MIN_NOTES_LENGTH) {
      res.status(400).json({
        error: `Please provide at least ${MIN_NOTES_LENGTH} characters of lecture notes.`,
      });
      return;
    }

    const forceRefresh = Boolean((req.body as { forceRefresh?: unknown })?.forceRefresh);

    try {
      const questions = await generateQuizWithGemini(notes, forceRefresh);
      res.json({ questions });
    } catch (error) {
      const status = error instanceof GeminiServiceError ? error.status : 500;
      const message = error instanceof Error ? error.message : 'Failed to generate quiz.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/study/remedial-quiz', async (req, res) => {
    const body = req.body as Partial<RemedialQuizRequestPayload> | undefined;
    if (
      !body ||
      !Array.isArray(body.missedQuestions) ||
      body.missedQuestions.length === 0
    ) {
      res.status(400).json({
        error: 'Provide at least one missed question to generate an improvement quiz.',
      });
      return;
    }

    try {
      const questions = await generateRemedialQuizWithGemini({
        missedQuestions: body.missedQuestions.slice(0, 10),
        notesExcerpt:
          typeof body.notesExcerpt === 'string'
            ? body.notesExcerpt.slice(0, 4000)
            : undefined,
      });
      res.json({ questions });
    } catch (error) {
      const status = error instanceof GeminiServiceError ? error.status : 500;
      const message =
        error instanceof Error
          ? error.message
          : 'Failed to generate improvement quiz.';
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/study/weaknesses', async (req, res) => {
    const body = req.body as Partial<WeaknessAnalysisRequestPayload> | undefined;
    if (
      !body ||
      typeof body.totalQuizzes !== 'number' ||
      body.totalQuizzes < 1 ||
      !Array.isArray(body.topicStats) ||
      body.topicStats.length === 0
    ) {
      res.status(400).json({
        error: 'Complete at least one quiz before running AI Weakness Detection.',
      });
      return;
    }

    try {
      const analysis = await analyzeWeaknessesWithGemini({
        totalQuizzes: body.totalQuizzes,
        averagePercentage:
          typeof body.averagePercentage === 'number' ? body.averagePercentage : 0,
        topicStats: body.topicStats,
        missedQuestions: Array.isArray(body.missedQuestions)
          ? body.missedQuestions.slice(0, 20)
          : [],
        notesExcerpt:
          typeof body.notesExcerpt === 'string'
            ? body.notesExcerpt.slice(0, 4000)
            : undefined,
      });
      res.json({ analysis });
    } catch (error) {
      const status = error instanceof GeminiServiceError ? error.status : 500;
      const message =
        error instanceof Error ? error.message : 'Failed to analyze study weaknesses.';
      res.status(status).json({ error: message });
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
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status?: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 500;
      const message =
        err instanceof Error ? err.message : 'Unexpected server error.';
      res.status(status).json({ error: message });
    }
  );

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StudyFlow AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
