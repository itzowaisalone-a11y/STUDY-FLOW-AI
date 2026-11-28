import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RefreshCw,
  Target,
  XCircle,
} from 'lucide-react';
import type { MissedQuestionInput, QuizAttempt, QuizQuestion } from '../types/study';
import {
  calculateQuizScore,
  detectNoteTitle,
  extractMissedQuestions,
} from '../utils/studyLogic';

interface QuizWorkspaceProps {
  notes: string;
  notesChanged: boolean;
  summaryTitle?: string;
  questions: QuizQuestion[];
  isImprovementQuiz: boolean;
  improvementTopics: string[];
  isLoading: boolean;
  error: string | null;
  onGenerate: () => void;
  onGenerateImprovementQuiz: (missed: MissedQuestionInput[]) => void;
  onCompleteQuiz: (attempt: QuizAttempt) => void;
  onBackToNotes: () => void;
  onViewPerformance: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export function QuizWorkspace({
  notes,
  notesChanged,
  summaryTitle,
  questions,
  isImprovementQuiz,
  improvementTopics,
  isLoading,
  error,
  onGenerate,
  onGenerateImprovementQuiz,
  onCompleteQuiz,
  onBackToNotes,
  onViewPerformance,
}: QuizWorkspaceProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [submittedAttempt, setSubmittedAttempt] = useState<QuizAttempt | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedAnswers({});
    setSubmittedAttempt(null);
    setValidationError(null);
  }, [questions]);

  const scoreSummary = calculateQuizScore(questions, selectedAnswers);
  const missedItems = submittedAttempt
    ? extractMissedQuestions(questions, selectedAnswers)
    : [];

  const handleSelectOption = (questionId: string, optionIndex: number) => {
    if (submittedAttempt) {
      return;
    }
    setValidationError(null);
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));
  };

  const handleSubmitQuiz = () => {
    if (!scoreSummary.isComplete) {
      setValidationError(
        `Please answer all ${scoreSummary.totalCount} questions before submitting (${scoreSummary.answeredCount} of ${scoreSummary.totalCount} answered).`
      );
      return;
    }

    const baseTitle = summaryTitle?.trim() || detectNoteTitle(notes);
    const attempt: QuizAttempt = {
      id: `quiz-${Date.now()}`,
      noteTitle: isImprovementQuiz ? `${baseTitle} (Improvement Quiz)` : baseTitle,
      completedAt: new Date().toISOString(),
      score: scoreSummary.correctCount,
      totalQuestions: scoreSummary.totalCount,
      percentage: scoreSummary.percentage,
      results: scoreSummary.results,
    };

    setSubmittedAttempt(attempt);
    setValidationError(null);
    onCompleteQuiz(attempt);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetake = () => {
    setSelectedAnswers({});
    setSubmittedAttempt(null);
    setValidationError(null);
  };

  return (
    <section aria-labelledby="quiz-heading" className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1
            id="quiz-heading"
            className="font-display text-2xl font-bold tracking-tight text-slate-900"
          >
            {isImprovementQuiz ? 'Improvement Quiz' : 'Practice Quiz'}
          </h1>
          <p className="text-sm text-slate-600">
            {isImprovementQuiz
              ? 'Targeted practice questions built from the concepts you previously missed.'
              : '5 multiple-choice questions generated from your notes with instant grading and explanations.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={isLoading}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          {isLoading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Building quiz...
            </>
          ) : questions.length > 0 ? (
            <>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              New 5-Question Quiz
            </>
          ) : (
            <>
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              Generate 5-Question Quiz
            </>
          )}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <div className="flex items-start gap-2.5 flex-1 min-w-[200px]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
          {notes.trim().length >= 40 && (
            <button
              type="button"
              onClick={onGenerate}
              disabled={isLoading}
              className="rounded-md border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 whitespace-nowrap shrink-0"
            >
              Try again
            </button>
          )}
        </div>
      )}

      {isLoading ? (
        <div
          aria-live="polite"
          className="flex min-h-[300px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center"
        >
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-slate-700">
            {isImprovementQuiz
              ? 'Creating targeted questions for the concepts you missed...'
              : 'Writing 5 multiple-choice questions and explanations...'}
          </p>
        </div>
      ) : questions.length > 0 ? (
        <div className="space-y-6">
          {isImprovementQuiz && !submittedAttempt && (
            <div className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-blue-900">
              <Target className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" aria-hidden="true" />
              <div>
                <span className="font-semibold">Focused Improvement Drill: </span>
                <span>
                  Targeting {improvementTopics.join(' · ')}. Complete this quiz to strengthen your weak areas.
                </span>
              </div>
            </div>
          )}

          {notesChanged && !isImprovementQuiz && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-900">
              Your lecture notes were edited after this quiz was generated. Click New 5-Question Quiz to match your updated notes.
            </div>
          )}

          {submittedAttempt && (
            <div
              role="status"
              className="flex flex-col gap-4 rounded-xl border border-blue-200 bg-blue-50/70 p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1">
                <div className="text-xs font-semibold text-blue-700">
                  {isImprovementQuiz ? 'Improvement Quiz Results' : 'Quiz Results'}
                </div>
                <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
                  {submittedAttempt.score} / {submittedAttempt.totalQuestions} correct · {submittedAttempt.percentage}%
                </div>
                <p className="text-sm text-slate-600">
                  {missedItems.length === 0
                    ? 'Perfect score! Strong mastery of these lecture concepts.'
                    : `You missed ${missedItems.length} ${missedItems.length === 1 ? 'question' : 'questions'}. Practice those concepts again right away to lock them in.`}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {missedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onGenerateImprovementQuiz(missedItems)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
                  >
                    <Target className="h-3.5 w-3.5" aria-hidden="true" />
                    Practice Missed Questions ({missedItems.length})
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRetake}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
                >
                  Retake Quiz
                </button>
                <button
                  type="button"
                  onClick={onViewPerformance}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    missedItems.length > 0
                      ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  View Performance
                </button>
              </div>
            </div>
          )}

          <div className="space-y-5">
            {questions.map((question, qIndex) => {
              const selected = selectedAnswers[question.id];
              const isSubmitted = Boolean(submittedAttempt);
              const isQuestionCorrect = selected === question.correctIndex;

              return (
                <div
                  key={question.id}
                  role="group"
                  aria-labelledby={`quiz-q-${question.id}`}
                  className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                >
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-medium">
                      Question {qIndex + 1} / {questions.length} · {question.topic}
                    </span>

                    {isSubmitted && (
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isQuestionCorrect ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {isQuestionCorrect ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Correct
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Incorrect
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <h2
                    id={`quiz-q-${question.id}`}
                    className="mb-4 font-display text-base font-semibold leading-snug text-slate-900"
                  >
                    {question.question}
                  </h2>

                  <div className="space-y-2.5">
                    {question.options.map((option, optIndex) => {
                      const isSelected = selected === optIndex;
                      const isCorrectOption = question.correctIndex === optIndex;

                      let optionClasses =
                        'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-slate-50';
                      if (!isSubmitted && isSelected) {
                        optionClasses =
                          'border-blue-600 bg-blue-50/70 text-blue-950 ring-1 ring-blue-600';
                      } else if (isSubmitted && isCorrectOption) {
                        optionClasses =
                          'border-emerald-500 bg-emerald-50/70 text-emerald-950 ring-1 ring-emerald-500';
                      } else if (isSubmitted && isSelected && !isCorrectOption) {
                        optionClasses =
                          'border-red-400 bg-red-50/70 text-red-950 ring-1 ring-red-400';
                      }

                      return (
                        <label
                          key={optIndex}
                          className={`flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 text-sm transition-colors ${
                            isSubmitted ? 'cursor-default' : ''
                          } ${optionClasses}`}
                        >
                          <input
                            type="radio"
                            name={`question-${question.id}`}
                            value={optIndex}
                            checked={isSelected}
                            disabled={isSubmitted}
                            onChange={() => handleSelectOption(question.id, optIndex)}
                            className="mt-0.5 h-4 w-4 accent-blue-600 shrink-0"
                          />
                          <span className="font-mono text-xs font-semibold text-slate-500 mt-0.5 shrink-0">
                            {OPTION_LETTERS[optIndex]}.
                          </span>
                          <span className="flex-1 leading-relaxed">{option}</span>
                        </label>
                      );
                    })}
                  </div>

                  {isSubmitted && (
                    <div className="mt-4 border-t border-slate-100 pt-3.5 text-sm leading-relaxed text-slate-700">
                      <span className="font-semibold text-slate-900">Explanation: </span>
                      {question.explanation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {validationError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <span>{validationError}</span>
            </div>
          )}

          {!submittedAttempt && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
              <span className="text-sm text-slate-600 tabular-nums">
                {scoreSummary.answeredCount} of {scoreSummary.totalCount} questions answered
              </span>
              <button
                type="button"
                onClick={handleSubmitQuiz}
                className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                Submit Quiz
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            {notes.trim().length >= 40
              ? 'Ready to test your understanding'
              : 'Add lecture notes first'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
            {notes.trim().length >= 40
              ? 'Click Generate 5-Question Quiz above to test yourself on the current notes.'
              : 'Paste your notes or load a sample lecture in the Notes tab before generating a quiz.'}
          </p>
          {notes.trim().length < 40 && (
            <button
              type="button"
              onClick={onBackToNotes}
              className="mt-5 inline-flex items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Go to Notes
            </button>
          )}
        </div>
      )}
    </section>
  );
}
