import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { QuizAttempt, WeaknessAnalysis, WeaknessSeverity } from '../types/study';
import { computePerformanceMetrics } from '../utils/studyLogic';

interface PerformanceViewProps {
  attempts: QuizAttempt[];
  weaknessAnalysis: WeaknessAnalysis | null;
  weaknessLoading: boolean;
  weaknessError: string | null;
  weaknessStale: boolean;
  onAnalyzeWeaknesses: () => void;
  onClearHistory: () => void;
  onStartQuiz: () => void;
  onReviewNotes: () => void;
}

function getSeverityDisplay(severity: WeaknessSeverity) {
  if (severity === 'high') {
    return {
      label: 'High Priority',
      textClass: 'text-red-700',
      Icon: AlertCircle,
    };
  }
  if (severity === 'moderate') {
    return {
      label: 'Moderate Priority',
      textClass: 'text-amber-700',
      Icon: AlertTriangle,
    };
  }
  return {
    label: 'Fine-Tuning',
    textClass: 'text-blue-700',
    Icon: Info,
  };
}

export function PerformanceView({
  attempts,
  weaknessAnalysis,
  weaknessLoading,
  weaknessError,
  weaknessStale,
  onAnalyzeWeaknesses,
  onClearHistory,
  onStartQuiz,
  onReviewNotes,
}: PerformanceViewProps) {
  const metrics = computePerformanceMetrics(attempts);
  const [revealedDrills, setRevealedDrills] = useState<Record<number, boolean>>({});

  const toggleDrill = (index: number) => {
    setRevealedDrills((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  return (
    <section aria-labelledby="performance-heading" className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1
            id="performance-heading"
            className="font-display text-2xl font-bold tracking-tight text-slate-900"
          >
            Performance &amp; Revision
          </h1>
          <p className="text-sm text-slate-600">
            Track your quiz scores across study sessions, diagnose conceptual gaps, and drill weak topics.
          </p>
        </div>

        {attempts.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Reset History
          </button>
        )}
      </div>

      {attempts.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <BarChart3 className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            No completed quizzes yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
            Complete a 5-question practice quiz to unlock score tracking, topic accuracy breakdown, and the AI Weakness Detector.
          </p>
          <button
            type="button"
            onClick={onStartQuiz}
            className="mt-5 inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
          >
            Go to Quiz
          </button>
        </div>
      ) : (
        <>
          {/* Summary KPI Grid */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Quizzes Completed</div>
              <div className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {metrics.totalQuizzes}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Average Score</div>
              <div className="mt-2 font-display text-2xl font-bold text-blue-600 tabular-nums">
                {metrics.averagePercentage}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Best Score</div>
              <div className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {metrics.bestPercentage}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Topics to Revise</div>
              <div className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {metrics.topicsNeedingRevision.length}
              </div>
            </div>
          </div>

          {/* AI Weakness Detector */}
          <section
            aria-labelledby="weakness-detector-heading"
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <h2
                  id="weakness-detector-heading"
                  className="font-display text-lg font-semibold text-slate-900"
                >
                  AI Weakness Detector
                </h2>
                <p className="text-xs leading-relaxed text-slate-500">
                  Diagnoses underlying misconceptions from your missed answers and builds targeted self-test drills.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setRevealedDrills({});
                  onAnalyzeWeaknesses();
                }}
                disabled={weaknessLoading}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                {weaknessLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Analyzing gaps...
                  </>
                ) : weaknessAnalysis ? (
                  <>
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Refresh Analysis
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Detect Weaknesses
                  </>
                )}
              </button>
            </div>

            {weaknessError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <div className="flex items-start gap-2.5 flex-1 min-w-[200px]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                  <span>{weaknessError}</span>
                </div>
                <button
                  type="button"
                  onClick={onAnalyzeWeaknesses}
                  disabled={weaknessLoading}
                  className="rounded-md border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 whitespace-nowrap shrink-0"
                >
                  Try again
                </button>
              </div>
            )}

            {weaknessLoading ? (
              <div aria-live="polite" className="space-y-4 border-t border-slate-100 pt-5">
                <div className="flex items-center gap-2 text-sm font-medium text-blue-700">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Reviewing your quiz responses and identifying conceptual gaps...</span>
                </div>
                <div className="space-y-3 animate-pulse">
                  <div className="h-4 w-3/4 rounded bg-slate-100" />
                  <div className="h-20 w-full rounded-lg bg-slate-100" />
                  <div className="h-20 w-full rounded-lg bg-slate-100" />
                </div>
              </div>
            ) : weaknessAnalysis ? (
              <div aria-live="polite" className="space-y-5 border-t border-slate-100 pt-5">
                {weaknessStale && (
                  <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-900">
                    New quiz results were recorded after this diagnostic. Click Refresh Analysis for an updated breakdown.
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-sm leading-relaxed text-slate-800">
                    {weaknessAnalysis.overallReadiness}
                  </p>
                  {weaknessAnalysis.strengths.length > 0 && (
                    <p className="text-xs text-slate-600">
                      <span className="font-semibold text-emerald-700">Demonstrated strengths: </span>
                      {weaknessAnalysis.strengths.join(' · ')}
                    </p>
                  )}
                </div>

                <div className="divide-y divide-slate-100">
                  {weaknessAnalysis.weaknesses.map((item, idx) => {
                    const severityMeta = getSeverityDisplay(item.severity);
                    const SeverityIcon = severityMeta.Icon;
                    const isDrillOpen = Boolean(revealedDrills[idx]);

                    return (
                      <div key={`${item.topic}-${idx}`} className="py-4 first:pt-2 last:pb-0 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-display text-base font-semibold text-slate-900">
                            {item.topic}
                          </h3>
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${severityMeta.textClass}`}
                          >
                            <SeverityIcon className="h-3.5 w-3.5" aria-hidden="true" />
                            {severityMeta.label}
                          </span>
                        </div>

                        <p className="text-sm leading-relaxed text-slate-700">
                          {item.diagnosis}
                        </p>

                        <p className="text-xs leading-relaxed text-slate-600">
                          <span className="font-semibold text-slate-800">Action plan: </span>
                          {item.actionPlan}
                        </p>

                        <div className="rounded-lg bg-slate-50 px-4 py-3 space-y-2">
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                            <p className="text-xs leading-relaxed text-slate-800">
                              <span className="font-semibold text-blue-700">Quick check: </span>
                              {item.drillQuestion}
                            </p>
                            <button
                              type="button"
                              aria-expanded={isDrillOpen}
                              onClick={() => toggleDrill(idx)}
                              className="inline-flex items-center gap-1 self-start text-xs font-semibold text-blue-600 transition-colors hover:text-blue-800 whitespace-nowrap shrink-0"
                            >
                              {isDrillOpen ? (
                                <>
                                  Hide Answer
                                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                </>
                              ) : (
                                <>
                                  Reveal Answer
                                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                </>
                              )}
                            </button>
                          </div>

                          {isDrillOpen && (
                            <p className="border-t border-slate-200/80 pt-2 text-xs leading-relaxed text-slate-700">
                              <span className="font-semibold text-slate-900">Answer: </span>
                              {item.drillAnswer}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="border-t border-slate-100 pt-4 text-sm text-slate-500">
                Click <span className="font-medium text-slate-700">Detect Weaknesses</span> above to let Gemini analyze your quiz mistakes and generate targeted practice checks.
              </div>
            )}
          </section>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            {/* Topics Requiring Revision */}
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Topics Requiring Revision
                </h2>
                <p className="text-xs text-slate-500">
                  Concepts below 80% accuracy across your quiz attempts
                </p>
              </div>

              {metrics.topicsNeedingRevision.length === 0 ? (
                <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">All tested topics are on track</p>
                    <p className="mt-0.5 text-xs text-emerald-800">
                      Every topic you have been quizzed on has at least 80% accuracy.
                    </p>
                  </div>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {metrics.topicsNeedingRevision.map((topic) => (
                    <li key={topic.topic} className="py-3.5 first:pt-1 last:pb-1">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 min-w-0">
                          <AlertTriangle
                            className={`h-4 w-4 shrink-0 ${
                              topic.accuracy < 50 ? 'text-red-600' : 'text-amber-600'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate text-sm font-semibold text-slate-900">
                            {topic.topic}
                          </span>
                        </div>
                        <span
                          className={`font-mono text-xs font-semibold tabular-nums shrink-0 ${
                            topic.accuracy < 50 ? 'text-red-700' : 'text-amber-700'
                          }`}
                        >
                          {topic.accuracy}% · {topic.missed} missed
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            topic.accuracy < 50 ? 'bg-red-500' : 'bg-amber-500'
                          }`}
                          style={{ width: `${Math.max(topic.accuracy, 8)}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="border-t border-slate-100 pt-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={onReviewNotes}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Review Lecture Notes
                </button>
                <button
                  type="button"
                  onClick={onStartQuiz}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Take Another Quiz
                </button>
              </div>
            </div>

            {/* Quiz Score History */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  Quiz Score History
                </h2>
                <p className="text-xs text-slate-500">
                  Recent graded attempts sorted newest first
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                      <th className="py-2.5 pr-4">Lecture Topic</th>
                      <th className="py-2.5 px-3 text-right">Score</th>
                      <th className="py-2.5 pl-3 text-right">Accuracy</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {attempts.map((attempt) => {
                      const dateLabel = new Date(attempt.completedAt).toLocaleDateString(
                        undefined,
                        { month: 'short', day: 'numeric' }
                      );
                      return (
                        <tr key={attempt.id} className="hover:bg-slate-50/60">
                          <td className="py-3 pr-4">
                            <div className="font-medium text-slate-900">
                              {attempt.noteTitle}
                            </div>
                            <div className="text-xs text-slate-500">{dateLabel}</div>
                          </td>
                          <td className="py-3 px-3 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                            {attempt.score} / {attempt.totalQuestions}
                          </td>
                          <td className="py-3 pl-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                            <span
                              className={
                                attempt.percentage >= 80
                                  ? 'text-emerald-700'
                                  : attempt.percentage >= 60
                                  ? 'text-amber-700'
                                  : 'text-red-700'
                              }
                            >
                              {attempt.percentage}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
