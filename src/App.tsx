import { useEffect, useState } from 'react';
import { FlashcardStudio } from './components/FlashcardStudio';
import { NotesWorkspace } from './components/NotesWorkspace';
import { PerformanceView } from './components/PerformanceView';
import { QuizWorkspace } from './components/QuizWorkspace';
import { TopNav } from './components/TopNav';
import { SAMPLE_LECTURE_NOTES } from './data/sampleNotes';
import type {
  Flashcard,
  MissedQuestionInput,
  NoteSummary,
  QuizAttempt,
  QuizQuestion,
  StudyTab,
  WeaknessAnalysis,
} from './types/study';
import {
  buildWeaknessAnalysisPayload,
  validateNotesInput,
} from './utils/studyLogic';

const QUIZ_HISTORY_STORAGE_KEY = 'studyflow_quiz_history_v1';

function loadStoredQuizHistory(): QuizAttempt[] {
  try {
    const raw = window.localStorage.getItem(QUIZ_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as QuizAttempt[]) : [];
  } catch {
    return [];
  }
}

async function parseApiResponse<T>(response: Response): Promise<T & { error?: string }> {
  const text = await response.text();
  if (!text) {
    return {} as T & { error?: string };
  }
  try {
    return JSON.parse(text) as T & { error?: string };
  } catch {
    throw new Error(
      response.ok
        ? 'Received an unexpected response format from the server.'
        : `Request failed with status ${response.status}.`
    );
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<StudyTab>('notes');
  const [notes, setNotes] = useState<string>('');

  const [summary, setSummary] = useState<NoteSummary | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [flashcardsNotesSource, setFlashcardsNotesSource] = useState<string>('');
  const [flashcardsLoading, setFlashcardsLoading] = useState(false);
  const [flashcardsError, setFlashcardsError] = useState<string | null>(null);

  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizNotesSource, setQuizNotesSource] = useState<string>('');
  const [isImprovementQuiz, setIsImprovementQuiz] = useState(false);
  const [improvementTopics, setImprovementTopics] = useState<string[]>([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizError, setQuizError] = useState<string | null>(null);

  const [quizHistory, setQuizHistory] = useState<QuizAttempt[]>(() =>
    typeof window !== 'undefined' ? loadStoredQuizHistory() : []
  );

  const [weaknessAnalysis, setWeaknessAnalysis] =
    useState<WeaknessAnalysis | null>(null);
  const [weaknessAttemptCount, setWeaknessAttemptCount] = useState<number>(0);
  const [weaknessLoading, setWeaknessLoading] = useState(false);
  const [weaknessError, setWeaknessError] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        QUIZ_HISTORY_STORAGE_KEY,
        JSON.stringify(quizHistory)
      );
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [quizHistory]);

  const handleNotesChange = (value: string) => {
    setNotes(value);
    if (summaryError) setSummaryError(null);
    if (flashcardsError) setFlashcardsError(null);
    if (quizError) setQuizError(null);
  };

  const handleSelectSample = (content: string) => {
    setNotes(content);
    setSummary(null);
    setSummaryError(null);
    setFlashcards([]);
    setFlashcardsNotesSource('');
    setFlashcardsError(null);
    setQuizQuestions([]);
    setQuizNotesSource('');
    setIsImprovementQuiz(false);
    setImprovementTopics([]);
    setQuizError(null);
    setActiveTab('notes');
  };

  const handleLoadQuickSample = () => {
    const currentIdx = SAMPLE_LECTURE_NOTES.findIndex(
      (s) => s.content.trim() === notes.trim()
    );
    const nextSample =
      SAMPLE_LECTURE_NOTES[(currentIdx + 1) % SAMPLE_LECTURE_NOTES.length];
    handleSelectSample(nextSample.content);
  };

  const handleSummarize = async () => {
    const validation = validateNotesInput(notes);
    if (!validation.valid) {
      setSummaryError(validation.error ?? 'Please enter valid lecture notes.');
      return;
    }

    setSummaryLoading(true);
    setSummaryError(null);

    try {
      const response = await fetch('/api/study/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      });

      const payload = await parseApiResponse<{ summary?: NoteSummary }>(response);

      if (!response.ok || !payload.summary) {
        throw new Error(payload.error || 'Failed to generate summary.');
      }

      setSummary(payload.summary);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to summarize notes right now.';
      setSummaryError(message);
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleGenerateFlashcards = async () => {
    const validation = validateNotesInput(notes);
    if (!validation.valid) {
      setFlashcardsError(validation.error ?? 'Please enter valid lecture notes.');
      return;
    }

    setFlashcardsLoading(true);
    setFlashcardsError(null);

    try {
      const response = await fetch('/api/study/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes,
          forceRefresh: flashcards.length > 0,
        }),
      });

      const payload = await parseApiResponse<{ flashcards?: Flashcard[] }>(response);

      if (!response.ok || !payload.flashcards) {
        throw new Error(payload.error || 'Failed to generate flashcards.');
      }

      setFlashcards(payload.flashcards);
      setFlashcardsNotesSource(notes.trim());
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to generate flashcards right now.';
      setFlashcardsError(message);
    } finally {
      setFlashcardsLoading(false);
    }
  };

  const handleGenerateQuiz = async () => {
    const validation = validateNotesInput(notes);
    if (!validation.valid) {
      setQuizError(validation.error ?? 'Please enter valid lecture notes.');
      return;
    }

    setQuizLoading(true);
    setQuizError(null);
    setIsImprovementQuiz(false);
    setImprovementTopics([]);

    try {
      const response = await fetch('/api/study/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes,
          forceRefresh: quizQuestions.length > 0 && !isImprovementQuiz,
        }),
      });

      const payload = await parseApiResponse<{ questions?: QuizQuestion[] }>(response);

      if (!response.ok || !payload.questions) {
        throw new Error(payload.error || 'Failed to generate quiz.');
      }

      setQuizQuestions(payload.questions);
      setQuizNotesSource(notes.trim());
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to generate quiz right now.';
      setQuizError(message);
    } finally {
      setQuizLoading(false);
    }
  };

  const handleGenerateImprovementQuiz = async (missedQuestions: MissedQuestionInput[]) => {
    if (missedQuestions.length === 0) {
      return;
    }

    const previousIsImprovement = isImprovementQuiz;
    const previousTopics = improvementTopics;
    const uniqueTopics = Array.from(
      new Set(missedQuestions.map((m) => m.topic.trim()).filter(Boolean))
    );

    setIsImprovementQuiz(true);
    setImprovementTopics(uniqueTopics);
    setQuizLoading(true);
    setQuizError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const trimmedNotes = notes.trim();
      const response = await fetch('/api/study/remedial-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          missedQuestions,
          notesExcerpt: trimmedNotes.length > 0 ? trimmedNotes.slice(0, 4000) : undefined,
        }),
      });

      const payload = await parseApiResponse<{ questions?: QuizQuestion[] }>(response);

      if (!response.ok || !payload.questions) {
        throw new Error(payload.error || 'Failed to generate improvement quiz.');
      }

      setQuizQuestions(payload.questions);
      setQuizNotesSource(trimmedNotes);
    } catch (err) {
      setIsImprovementQuiz(previousIsImprovement);
      setImprovementTopics(previousTopics);
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to generate improvement quiz right now.';
      setQuizError(message);
    } finally {
      setQuizLoading(false);
    }
  };

  const handleCompleteQuiz = (attempt: QuizAttempt) => {
    setQuizHistory((prev) => [attempt, ...prev]);
    setWeaknessError(null);
  };

  const handleClearHistory = () => {
    setQuizHistory([]);
    setWeaknessAnalysis(null);
    setWeaknessAttemptCount(0);
    setWeaknessError(null);
  };

  const handleAnalyzeWeaknesses = async () => {
    if (quizHistory.length === 0) {
      setWeaknessError('Complete at least one quiz before analyzing weaknesses.');
      return;
    }

    setWeaknessLoading(true);
    setWeaknessError(null);

    try {
      const requestPayload = buildWeaknessAnalysisPayload(quizHistory, notes);
      const response = await fetch('/api/study/weaknesses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestPayload),
      });

      const payload = await parseApiResponse<{ analysis?: WeaknessAnalysis }>(
        response
      );

      if (!response.ok || !payload.analysis) {
        throw new Error(payload.error || 'Failed to analyze study weaknesses.');
      }

      setWeaknessAnalysis(payload.analysis);
      setWeaknessAttemptCount(quizHistory.length);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to analyze study weaknesses right now.';
      setWeaknessError(message);
    } finally {
      setWeaknessLoading(false);
    }
  };

  const trimmedNotes = notes.trim();
  const flashcardsStale =
    flashcards.length > 0 &&
    flashcardsNotesSource.length > 0 &&
    flashcardsNotesSource !== trimmedNotes;
  const quizStale =
    quizQuestions.length > 0 &&
    quizNotesSource.length > 0 &&
    quizNotesSource !== trimmedNotes;
  const weaknessStale =
    weaknessAnalysis !== null && weaknessAttemptCount !== quizHistory.length;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLoadSample={handleLoadQuickSample}
        hasNotes={trimmedNotes.length > 0}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {activeTab === 'notes' && (
          <NotesWorkspace
            notes={notes}
            onChangeNotes={handleNotesChange}
            onSelectSample={handleSelectSample}
            onSummarize={handleSummarize}
            onGoToFlashcards={() => setActiveTab('flashcards')}
            onGoToQuiz={() => setActiveTab('quiz')}
            summary={summary}
            isLoading={summaryLoading}
            error={summaryError}
          />
        )}

        {activeTab === 'flashcards' && (
          <FlashcardStudio
            notes={notes}
            notesChanged={flashcardsStale}
            flashcards={flashcards}
            isLoading={flashcardsLoading}
            error={flashcardsError}
            onGenerate={handleGenerateFlashcards}
            onBackToNotes={() => setActiveTab('notes')}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizWorkspace
            notes={notes}
            notesChanged={quizStale}
            summaryTitle={summary?.title}
            questions={quizQuestions}
            isImprovementQuiz={isImprovementQuiz}
            improvementTopics={improvementTopics}
            isLoading={quizLoading}
            error={quizError}
            onGenerate={handleGenerateQuiz}
            onGenerateImprovementQuiz={handleGenerateImprovementQuiz}
            onCompleteQuiz={handleCompleteQuiz}
            onBackToNotes={() => setActiveTab('notes')}
            onViewPerformance={() => setActiveTab('performance')}
          />
        )}

        {activeTab === 'performance' && (
          <PerformanceView
            attempts={quizHistory}
            weaknessAnalysis={weaknessAnalysis}
            weaknessLoading={weaknessLoading}
            weaknessError={weaknessError}
            weaknessStale={weaknessStale}
            onAnalyzeWeaknesses={handleAnalyzeWeaknesses}
            onClearHistory={handleClearHistory}
            onStartQuiz={() => setActiveTab('quiz')}
            onReviewNotes={() => setActiveTab('notes')}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 text-xs text-slate-500 sm:px-6">
          <span>StudyFlow AI</span>
          <span>Lecture Notes · Flashcards · Practice Quizzes</span>
        </div>
      </footer>
    </div>
  );
}
