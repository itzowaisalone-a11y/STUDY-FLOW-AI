import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  Flashcard,
  NoteSummary,
  QuizQuestion,
  RemedialQuizRequestPayload,
  WeaknessAnalysis,
  WeaknessAnalysisRequestPayload,
  WeaknessSeverity,
} from '../types/study.ts';
import {
  TtlCache,
  buildCacheKey,
  executeWithModelFallback,
  isRateLimitMessage,
} from './resilience.ts';

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

const summaryCache = new TtlCache<NoteSummary>(40, 15 * 60 * 1000);
const flashcardsCache = new TtlCache<Flashcard[]>(40, 15 * 60 * 1000);
const quizCache = new TtlCache<QuizQuestion[]>(40, 15 * 60 * 1000);

function thinkingConfigFor(model: string) {
  return {
    thinkingLevel:
      model === FALLBACK_MODEL ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW,
  };
}

export class GeminiServiceError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'GeminiServiceError';
    this.status = status;
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new GeminiServiceError(
      503,
      'Gemini API key is not configured on the server. Please configure GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function mapGeminiError(error: unknown): GeminiServiceError {
  if (error instanceof GeminiServiceError) {
    return error;
  }
  const message = error instanceof Error ? error.message : 'Unexpected Gemini API error.';
  const lower = message.toLowerCase();

  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('401')) {
    return new GeminiServiceError(
      401,
      'The configured Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  if (isRateLimitMessage(message)) {
    return new GeminiServiceError(
      429,
      'Gemini API rate limit or quota exceeded. Please wait 15-30 seconds and try again, or select a billing-enabled API key in Settings > Secrets to increase your quota.'
    );
  }
  return new GeminiServiceError(502, `AI generation failed: ${message}`);
}

async function generateWithFallback<T>(
  runForModel: (model: string) => Promise<T>
): Promise<T> {
  try {
    return await executeWithModelFallback({
      primaryModel: PRIMARY_MODEL,
      fallbackModel: FALLBACK_MODEL,
      callModel: runForModel,
    });
  } catch (err) {
    throw mapGeminiError(err);
  }
}

export async function summarizeNotesWithGemini(notes: string): Promise<NoteSummary> {
  const cacheKey = buildCacheKey('summary', notes);
  const cached = summaryCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const ai = getAiClient();

  const response = await generateWithFallback((model) =>
    ai.models.generateContent({
      model,
      contents: `Analyze these college lecture notes and produce a concise study summary plus highlighted key concepts and definitions.\n\nLecture Notes:\n"""\n${notes}\n"""`,
      config: {
        systemInstruction:
          'You are an expert college academic tutor. Summarize lecture notes accurately without inventing facts outside the source material. Keep the overview to 2-4 crisp sentences, provide 3-5 clear bullet takeaways, and extract 4-7 important concepts with accurate academic definitions and brief explanations of why each concept matters.',
        thinkingConfig: thinkingConfigFor(model),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: 'Concise 3 to 8 word title for the lecture notes.',
            },
            overview: {
              type: Type.STRING,
              description: 'A clear, concise 2-4 sentence academic summary of the lecture.',
            },
            keyTakeaways: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 to 5 concise high-yield study takeaways.',
            },
            concepts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  term: {
                    type: Type.STRING,
                    description: 'Name of the key concept, mechanism, formula, or term.',
                  },
                  definition: {
                    type: Type.STRING,
                    description: 'Accurate, student-friendly definition grounded in the notes.',
                  },
                  importance: {
                    type: Type.STRING,
                    description: 'Brief 1-sentence note on why it matters or how it applies.',
                  },
                },
                required: ['term', 'definition', 'importance'],
              },
              description: '4 to 7 highlighted concepts and definitions from the notes.',
            },
          },
          required: ['title', 'overview', 'keyTakeaways', 'concepts'],
        },
      },
    })
  );

  const raw = (response.text ?? '').trim();
  if (!raw) {
    throw new GeminiServiceError(502, 'Gemini returned an empty summary response.');
  }

  let parsed: Partial<NoteSummary>;
  try {
    parsed = JSON.parse(raw) as Partial<NoteSummary>;
  } catch {
    throw new GeminiServiceError(502, 'Gemini returned malformed JSON for the summary.');
  }

  if (!parsed.overview || !Array.isArray(parsed.concepts) || parsed.concepts.length === 0) {
    throw new GeminiServiceError(502, 'Incomplete summary structure returned by Gemini.');
  }

  const result: NoteSummary = {
    title: parsed.title?.trim() || 'Lecture Summary',
    overview: parsed.overview.trim(),
    keyTakeaways: Array.isArray(parsed.keyTakeaways)
      ? parsed.keyTakeaways.map((t) => String(t).trim()).filter(Boolean)
      : [],
    concepts: parsed.concepts
      .map((c) => ({
        term: String(c.term ?? '').trim(),
        definition: String(c.definition ?? '').trim(),
        importance: String(c.importance ?? '').trim(),
      }))
      .filter((c) => c.term && c.definition),
  };

  summaryCache.set(cacheKey, result);
  return result;
}

export async function generateFlashcardsWithGemini(
  notes: string,
  forceRefresh = false
): Promise<Flashcard[]> {
  const cacheKey = buildCacheKey('flashcards', notes);
  if (!forceRefresh) {
    const cached = flashcardsCache.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const ai = getAiClient();

  const response = await generateWithFallback((model) =>
    ai.models.generateContent({
      model,
      contents: `Generate 8 focused question-and-answer study flashcards from these college lecture notes.\n\nLecture Notes:\n"""\n${notes}\n"""`,
      config: {
        systemInstruction:
          'You are an expert college study coach. Create exactly 8 active-recall flashcards based strictly on the provided lecture notes. Each question should test one clear concept, formula, mechanism, or distinction, and each answer should be concise (1-3 sentences) and directly answer the prompt.',
        thinkingConfig: thinkingConfigFor(model),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            flashcards: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topic: {
                    type: Type.STRING,
                    description: 'Short 1-3 word subtopic label.',
                  },
                  question: {
                    type: Type.STRING,
                    description: 'Clear active-recall prompt or question.',
                  },
                  answer: {
                    type: Type.STRING,
                    description: 'Concise, accurate answer grounded in the notes.',
                  },
                },
                required: ['topic', 'question', 'answer'],
              },
            },
          },
          required: ['flashcards'],
        },
      },
    })
  );

  const raw = (response.text ?? '').trim();
  if (!raw) {
    throw new GeminiServiceError(502, 'Gemini returned an empty flashcards response.');
  }

  let parsed: { flashcards?: Array<{ topic?: string; question?: string; answer?: string }> };
  try {
    parsed = JSON.parse(raw) as { flashcards?: Array<{ topic?: string; question?: string; answer?: string }> };
  } catch {
    throw new GeminiServiceError(502, 'Gemini returned malformed JSON for flashcards.');
  }

  const cards = (parsed.flashcards ?? [])
    .map((card, index) => ({
      id: `fc-${Date.now()}-${index + 1}`,
      topic: String(card.topic ?? 'Core Concept').trim(),
      question: String(card.question ?? '').trim(),
      answer: String(card.answer ?? '').trim(),
    }))
    .filter((card) => card.question && card.answer);

  if (cards.length === 0) {
    throw new GeminiServiceError(502, 'No valid flashcards were generated.');
  }

  flashcardsCache.set(cacheKey, cards);
  return cards;
}

export async function generateQuizWithGemini(
  notes: string,
  forceRefresh = false
): Promise<QuizQuestion[]> {
  const cacheKey = buildCacheKey('quiz', notes);
  if (!forceRefresh) {
    const cached = quizCache.get(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const ai = getAiClient();

  const response = await generateWithFallback((model) =>
    ai.models.generateContent({
      model,
      contents: `Generate exactly 5 multiple-choice questions (4 options each) from these college lecture notes.\n\nLecture Notes:\n"""\n${notes}\n"""`,
      config: {
        systemInstruction:
          'You are an expert university exam writer. Create exactly 5 multiple-choice questions based strictly on the provided lecture notes. Every question MUST have exactly 4 distinct answer options, one unambiguous correctIndex (0, 1, 2, or 3), a short topic name (2-4 words) for revision tracking, and a clear 1-2 sentence explanation of why the correct answer is right.',
        thinkingConfig: thinkingConfigFor(model),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topic: {
                    type: Type.STRING,
                    description: 'Short topic label for performance tracking (e.g., Glycolysis, Money Multiplier).',
                  },
                  question: {
                    type: Type.STRING,
                    description: 'Clear multiple-choice question text.',
                  },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Exactly 4 distinct answer options.',
                  },
                  correctIndex: {
                    type: Type.INTEGER,
                    description: 'Zero-based index (0 to 3) of the correct option.',
                  },
                  explanation: {
                    type: Type.STRING,
                    description: 'Concise explanation of why the correct option is right.',
                  },
                },
                required: ['topic', 'question', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['questions'],
        },
      },
    })
  );

  const raw = (response.text ?? '').trim();
  if (!raw) {
    throw new GeminiServiceError(502, 'Gemini returned an empty quiz response.');
  }

  let parsed: {
    questions?: Array<{
      topic?: string;
      question?: string;
      options?: string[];
      correctIndex?: number;
      explanation?: string;
    }>;
  };
  try {
    parsed = JSON.parse(raw) as typeof parsed;
  } catch {
    throw new GeminiServiceError(502, 'Gemini returned malformed JSON for the quiz.');
  }

  const questions: QuizQuestion[] = (parsed.questions ?? [])
    .map((q, index) => {
      const options = Array.isArray(q.options)
        ? q.options.map((opt) => String(opt).trim()).filter(Boolean).slice(0, 4)
        : [];
      const rawIdx = typeof q.correctIndex === 'number' ? Math.trunc(q.correctIndex) : 0;
      const correctIndex = rawIdx >= 0 && rawIdx < options.length ? rawIdx : 0;
      return {
        id: `q-${Date.now()}-${index + 1}`,
        topic: String(q.topic ?? 'Core Concept').trim(),
        question: String(q.question ?? '').trim(),
        options,
        correctIndex,
        explanation: String(q.explanation ?? '').trim() || 'Review the corresponding section in your lecture notes.',
      };
    })
    .filter((q) => q.question && q.options.length === 4)
    .slice(0, 5);

  if (questions.length < 5) {
    throw new GeminiServiceError(
      502,
      `Expected 5 complete 4-option questions from Gemini, received ${questions.length}. Please try again.`
    );
  }

  quizCache.set(cacheKey, questions);
  return questions;
}

export async function generateRemedialQuizWithGemini(
  payload: RemedialQuizRequestPayload
): Promise<QuizQuestion[]> {
  if (payload.missedQuestions.length === 0) {
    throw new GeminiServiceError(400, 'No incorrect answers to practice.');
  }

  const ai = getAiClient();
  const targetCount = Math.min(5, Math.max(payload.missedQuestions.length, 3));

  const missedSummary = payload.missedQuestions
    .slice(0, 10)
    .map(
      (m, idx) =>
        `${idx + 1}. Topic: ${m.topic}\n   Missed question: ${m.question}` +
        (m.selectedAnswer ? `\n   Student chose (incorrect): ${m.selectedAnswer}` : '') +
        (m.correctAnswer ? `\n   Correct answer: ${m.correctAnswer}` : '')
    )
    .join('\n');

  const notesContext = payload.notesExcerpt
    ? `\nReference Lecture Notes:\n"""\n${payload.notesExcerpt}\n"""`
    : '';

  const prompt = `Create a targeted ${targetCount}-question multiple-choice improvement quiz to help a student master ONLY the concepts they answered incorrectly below. Do NOT repeat the exact same wording from the missed questions—write fresh practice questions from new angles that test the same underlying concepts and address their specific misconceptions.

Incorrect Answers to Target:
${missedSummary}
${notesContext}`;

  const response = await generateWithFallback((model) =>
    ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction: `You are an expert university tutor designing a targeted remedial practice quiz. Generate exactly ${targetCount} multiple-choice questions focusing strictly on the topics and misconceptions from the student's missed questions. Each question MUST have exactly 4 distinct answer options, one unambiguous correctIndex (0, 1, 2, or 3), the corresponding topic label, and a clear 1-2 sentence explanation.`,
        thinkingConfig: thinkingConfigFor(model),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topic: {
                    type: Type.STRING,
                    description: 'Topic label matching the missed concept.',
                  },
                  question: {
                    type: Type.STRING,
                    description: 'Fresh multiple-choice question testing the missed concept.',
                  },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: 'Exactly 4 distinct answer options.',
                  },
                  correctIndex: {
                    type: Type.INTEGER,
                    description: 'Zero-based index (0 to 3) of the correct option.',
                  },
                  explanation: {
                    type: Type.STRING,
                    description: 'Clear explanation addressing the underlying concept.',
                  },
                },
                required: ['topic', 'question', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['questions'],
        },
      },
    })
  );

  const raw = (response.text ?? '').trim();
  if (!raw) {
    throw new GeminiServiceError(502, 'Gemini returned an empty improvement quiz response.');
  }

  let parsed: {
    questions?: Array<{
      topic?: string;
      question?: string;
      options?: string[];
      correctIndex?: number;
      explanation?: string;
    }>;
  };
  try {
    parsed = JSON.parse(raw) as typeof parsed;
  } catch {
    throw new GeminiServiceError(502, 'Gemini returned malformed JSON for the improvement quiz.');
  }

  const questions: QuizQuestion[] = (parsed.questions ?? [])
    .map((q, index) => {
      const options = Array.isArray(q.options)
        ? q.options.map((opt) => String(opt).trim()).filter(Boolean).slice(0, 4)
        : [];
      const rawIdx = typeof q.correctIndex === 'number' ? Math.trunc(q.correctIndex) : 0;
      const correctIndex = rawIdx >= 0 && rawIdx < options.length ? rawIdx : 0;
      return {
        id: `rq-${Date.now()}-${index + 1}`,
        topic: String(q.topic ?? 'Core Concept').trim(),
        question: String(q.question ?? '').trim(),
        options,
        correctIndex,
        explanation:
          String(q.explanation ?? '').trim() ||
          'Review this concept in your lecture notes.',
      };
    })
    .filter((q) => q.question && q.options.length === 4)
    .slice(0, targetCount);

  if (questions.length < 2) {
    throw new GeminiServiceError(
      502,
      'Could not generate enough valid practice questions for your missed answers. Please try again.'
    );
  }

  return questions;
}

function normalizeSeverity(value: unknown): WeaknessSeverity {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (normalized === 'high') return 'high';
  if (normalized === 'moderate' || normalized === 'medium') return 'moderate';
  return 'low';
}

export async function analyzeWeaknessesWithGemini(
  payload: WeaknessAnalysisRequestPayload
): Promise<WeaknessAnalysis> {
  const ai = getAiClient();

  const statsSummary = payload.topicStats
    .map(
      (s) =>
        `- ${s.topic}: ${s.accuracy}% accuracy (${s.correct}/${s.attempts} correct, ${s.missed} missed)`
    )
    .join('\n');

  const missedSummary =
    payload.missedQuestions.length > 0
      ? payload.missedQuestions
          .map(
            (m, i) =>
              `${i + 1}. Topic: ${m.topic}\n   Question: ${m.question}` +
              (m.selectedAnswer ? `\n   Student chose: ${m.selectedAnswer}` : '') +
              (m.correctAnswer ? `\n   Correct answer: ${m.correctAnswer}` : '')
          )
          .join('\n')
      : 'No missed questions recorded yet (student scored 100% on completed quizzes).';

  const notesContext = payload.notesExcerpt
    ? `\nCurrent Lecture Notes Excerpt:\n"""\n${payload.notesExcerpt}\n"""`
    : '';

  const prompt = `Analyze this college student's quiz performance and identify conceptual weaknesses, misunderstandings, and targeted practice drills.

Performance Summary:
- Quizzes completed: ${payload.totalQuizzes}
- Average score: ${payload.averagePercentage}%

Topic Accuracy Breakdown:
${statsSummary}

Missed Questions:
${missedSummary}
${notesContext}`;

  const response = await generateWithFallback((model) =>
    ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction:
          'You are an expert college learning diagnostician. Diagnose specific conceptual misunderstandings from the student\'s missed quiz questions and topic accuracy. If the student missed questions, prioritize the weakest topics with severity "high" or "moderate", explain the likely misconception, provide a concrete study action plan, and write a quick 1-question self-test drill with answer. If the student scored 100%, congratulate their mastery and provide 1-2 subtle edge-case checks ("low" severity) grounded in their tested topics or notes.',
        thinkingConfig: thinkingConfigFor(model),
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallReadiness: {
              type: Type.STRING,
              description: 'Concise 2-sentence diagnostic overview of current readiness and main gaps.',
            },
            strengths: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '1 to 4 topic names where the student demonstrated strong accuracy.',
            },
            weaknesses: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topic: {
                    type: Type.STRING,
                    description: 'Specific topic or concept needing attention.',
                  },
                  severity: {
                    type: Type.STRING,
                    description: 'One of: high, moderate, low.',
                  },
                  diagnosis: {
                    type: Type.STRING,
                    description: '1-2 sentence explanation of the conceptual gap or confusion pattern.',
                  },
                  actionPlan: {
                    type: Type.STRING,
                    description: 'Concrete 1-sentence study action to resolve this gap.',
                  },
                  drillQuestion: {
                    type: Type.STRING,
                    description: 'A targeted self-test recall question on this weak concept.',
                  },
                  drillAnswer: {
                    type: Type.STRING,
                    description: 'Concise, accurate answer to the drill question.',
                  },
                },
                required: [
                  'topic',
                  'severity',
                  'diagnosis',
                  'actionPlan',
                  'drillQuestion',
                  'drillAnswer',
                ],
              },
              description: '1 to 4 prioritized conceptual weaknesses.',
            },
          },
          required: ['overallReadiness', 'strengths', 'weaknesses'],
        },
      },
    })
  );

  const raw = (response.text ?? '').trim();
  if (!raw) {
    throw new GeminiServiceError(502, 'Gemini returned an empty weakness analysis.');
  }

  let parsed: {
    overallReadiness?: string;
    strengths?: string[];
    weaknesses?: Array<{
      topic?: string;
      severity?: string;
      diagnosis?: string;
      actionPlan?: string;
      drillQuestion?: string;
      drillAnswer?: string;
    }>;
  };

  try {
    parsed = JSON.parse(raw) as typeof parsed;
  } catch {
    throw new GeminiServiceError(502, 'Gemini returned malformed JSON for weakness analysis.');
  }

  const weaknesses = (parsed.weaknesses ?? [])
    .slice(0, 4)
    .map((w) => ({
      topic: String(w.topic ?? 'Core Concept').trim(),
      severity: normalizeSeverity(w.severity),
      diagnosis: String(w.diagnosis ?? '').trim(),
      actionPlan: String(w.actionPlan ?? '').trim(),
      drillQuestion: String(w.drillQuestion ?? '').trim(),
      drillAnswer: String(w.drillAnswer ?? '').trim(),
    }))
    .filter((w) => w.topic && w.diagnosis && w.drillQuestion && w.drillAnswer);

  if (!parsed.overallReadiness || weaknesses.length === 0) {
    throw new GeminiServiceError(502, 'Incomplete weakness analysis returned by Gemini.');
  }

  return {
    generatedAt: new Date().toISOString(),
    overallReadiness: parsed.overallReadiness.trim(),
    weaknesses,
    strengths: Array.isArray(parsed.strengths)
      ? parsed.strengths.map((s) => String(s).trim()).filter(Boolean).slice(0, 4)
      : [],
  };
}
