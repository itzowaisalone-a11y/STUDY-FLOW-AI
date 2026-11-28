import type {
  MissedQuestionInput,
  PerformanceSummary,
  QuizAttempt,
  QuizAttemptQuestionResult,
  QuizQuestion,
  RemedialQuizRequestPayload,
  TopicRevisionStat,
  WeaknessAnalysisRequestPayload,
} from '../types/study';

export const MIN_NOTES_LENGTH = 40;

export interface NotesValidationResult {
  valid: boolean;
  error?: string;
}

export function validateNotesInput(notes: string): NotesValidationResult {
  const trimmed = notes.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Please paste your lecture notes or load a sample note before generating study material.',
    };
  }
  if (trimmed.length < MIN_NOTES_LENGTH) {
    return {
      valid: false,
      error: `Please provide at least ${MIN_NOTES_LENGTH} characters of lecture notes so Gemini AI has enough context.`,
    };
  }
  return { valid: true };
}

export function detectNoteTitle(notes: string): string {
  const firstLine = notes
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line.length > 0);

  if (!firstLine) {
    return 'Untitled Lecture Notes';
  }

  const cleaned = firstLine.replace(/^#+\s*/, '').trim();
  if (cleaned.length <= 64) {
    return cleaned;
  }
  return `${cleaned.slice(0, 61).trimEnd()}...`;
}

export interface QuizScoreResult {
  correctCount: number;
  totalCount: number;
  answeredCount: number;
  isComplete: boolean;
  percentage: number;
  results: QuizAttemptQuestionResult[];
}

export function calculateQuizScore(
  questions: QuizQuestion[],
  selectedAnswers: Record<string, number>
): QuizScoreResult {
  const totalCount = questions.length;
  let answeredCount = 0;
  let correctCount = 0;

  const results: QuizAttemptQuestionResult[] = questions.map((q) => {
    const hasSelection = Object.prototype.hasOwnProperty.call(selectedAnswers, q.id);
    const selectedIndex = hasSelection ? selectedAnswers[q.id] : -1;
    if (hasSelection && selectedIndex >= 0 && selectedIndex < q.options.length) {
      answeredCount += 1;
    }
    const isCorrect = selectedIndex === q.correctIndex;
    if (isCorrect) {
      correctCount += 1;
    }
    return {
      questionId: q.id,
      topic: q.topic,
      question: q.question,
      selectedIndex,
      correctIndex: q.correctIndex,
      selectedText:
        selectedIndex >= 0 && selectedIndex < q.options.length
          ? q.options[selectedIndex]
          : undefined,
      correctText:
        q.correctIndex >= 0 && q.correctIndex < q.options.length
          ? q.options[q.correctIndex]
          : undefined,
      isCorrect,
    };
  });

  const percentage = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  return {
    correctCount,
    totalCount,
    answeredCount,
    isComplete: totalCount > 0 && answeredCount === totalCount,
    percentage,
    results,
  };
}

export function computePerformanceMetrics(attempts: QuizAttempt[]): PerformanceSummary {
  if (attempts.length === 0) {
    return {
      totalQuizzes: 0,
      averagePercentage: 0,
      bestPercentage: 0,
      totalQuestionsAnswered: 0,
      topicsNeedingRevision: [],
      allTopics: [],
    };
  }

  let percentageSum = 0;
  let bestPercentage = 0;
  let totalQuestionsAnswered = 0;

  const topicMap = new Map<string, { attempts: number; correct: number; missed: number }>();

  for (const attempt of attempts) {
    percentageSum += attempt.percentage;
    if (attempt.percentage > bestPercentage) {
      bestPercentage = attempt.percentage;
    }
    totalQuestionsAnswered += attempt.totalQuestions;

    for (const item of attempt.results) {
      const normalizedTopic = item.topic.trim() || 'General Concepts';
      const existing = topicMap.get(normalizedTopic) ?? {
        attempts: 0,
        correct: 0,
        missed: 0,
      };
      existing.attempts += 1;
      if (item.isCorrect) {
        existing.correct += 1;
      } else {
        existing.missed += 1;
      }
      topicMap.set(normalizedTopic, existing);
    }
  }

  const allTopics: TopicRevisionStat[] = Array.from(topicMap.entries())
    .map(([topic, stat]) => ({
      topic,
      attempts: stat.attempts,
      correct: stat.correct,
      missed: stat.missed,
      accuracy: stat.attempts > 0 ? Math.round((stat.correct / stat.attempts) * 100) : 0,
    }))
    .sort((a, b) => {
      if (a.accuracy !== b.accuracy) {
        return a.accuracy - b.accuracy;
      }
      return b.missed - a.missed;
    });

  const topicsNeedingRevision = allTopics.filter(
    (stat) => stat.missed > 0 && stat.accuracy < 80
  );

  return {
    totalQuizzes: attempts.length,
    averagePercentage: Math.round(percentageSum / attempts.length),
    bestPercentage,
    totalQuestionsAnswered,
    topicsNeedingRevision,
    allTopics,
  };
}

export function buildWeaknessAnalysisPayload(
  attempts: QuizAttempt[],
  notes?: string
): WeaknessAnalysisRequestPayload {
  const metrics = computePerformanceMetrics(attempts);
  const missedQuestions: MissedQuestionInput[] = [];

  for (const attempt of attempts) {
    for (const item of attempt.results) {
      if (!item.isCorrect) {
        missedQuestions.push({
          topic: item.topic.trim() || 'General Concepts',
          question: item.question,
          selectedAnswer: item.selectedText,
          correctAnswer: item.correctText,
        });
      }
    }
  }

  const trimmedNotes = notes?.trim() ?? '';
  const notesExcerpt =
    trimmedNotes.length > 0 ? trimmedNotes.slice(0, 4000) : undefined;

  return {
    totalQuizzes: metrics.totalQuizzes,
    averagePercentage: metrics.averagePercentage,
    topicStats: metrics.allTopics,
    missedQuestions: missedQuestions.slice(0, 20),
    notesExcerpt,
  };
}

export function extractMissedQuestions(
  questions: QuizQuestion[],
  selectedAnswers: Record<string, number>
): MissedQuestionInput[] {
  const missed: MissedQuestionInput[] = [];

  for (const q of questions) {
    const selectedIndex = Object.prototype.hasOwnProperty.call(selectedAnswers, q.id)
      ? selectedAnswers[q.id]
      : -1;
    if (selectedIndex !== q.correctIndex) {
      missed.push({
        topic: q.topic.trim() || 'Core Concept',
        question: q.question,
        selectedAnswer:
          selectedIndex >= 0 && selectedIndex < q.options.length
            ? q.options[selectedIndex]
            : undefined,
        correctAnswer:
          q.correctIndex >= 0 && q.correctIndex < q.options.length
            ? q.options[q.correctIndex]
            : undefined,
      });
    }
  }

  return missed;
}

export function buildRemedialQuizPayload(
  questions: QuizQuestion[],
  selectedAnswers: Record<string, number>,
  notes?: string
): RemedialQuizRequestPayload {
  const missedQuestions = extractMissedQuestions(questions, selectedAnswers);
  const trimmedNotes = notes?.trim() ?? '';

  return {
    missedQuestions,
    notesExcerpt: trimmedNotes.length > 0 ? trimmedNotes.slice(0, 4000) : undefined,
  };
}
