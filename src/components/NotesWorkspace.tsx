import { AlertCircle, ArrowRight, BookOpen, Download, Eraser, Loader2, Sparkles } from 'lucide-react';
import { SAMPLE_LECTURE_NOTES } from '../data/sampleNotes';
import type { NoteSummary } from '../types/study';
import { downloadSummaryPdf } from '../utils/summaryPdf';

interface NotesWorkspaceProps {
  notes: string;
  onChangeNotes: (value: string) => void;
  onSelectSample: (content: string) => void;
  onSummarize: () => void;
  onGoToFlashcards: () => void;
  onGoToQuiz: () => void;
  summary: NoteSummary | null;
  isLoading: boolean;
  error: string | null;
}

export function NotesWorkspace({
  notes,
  onChangeNotes,
  onSelectSample,
  onSummarize,
  onGoToFlashcards,
  onGoToQuiz,
  summary,
  isLoading,
  error,
}: NotesWorkspaceProps) {
  const charCount = notes.trim().length;
  const wordCount = notes.trim() ? notes.trim().split(/\s+/).length : 0;

  return (
    <section aria-labelledby="notes-heading" className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1
            id="notes-heading"
            className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance"
          >
            Convert lecture notes into focused study guides
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Paste your raw class notes below to extract a concise summary, highlight core definitions, and build flashcards or a graded quiz.
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums shrink-0">
          <span>{wordCount.toLocaleString()} words</span>
          <span aria-hidden="true">·</span>
          <span>{charCount.toLocaleString()} chars</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Column: Lecture Notes Input */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="lecture-notes-input"
                className="text-sm font-semibold text-slate-900"
              >
                Lecture Notes
              </label>

              {notes.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChangeNotes('')}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear notes
                </button>
              )}
            </div>

            <textarea
              id="lecture-notes-input"
              value={notes}
              onChange={(e) => onChangeNotes(e.target.value)}
              rows={13}
              placeholder="Paste your lecture transcript, textbook outline, or class notes here..."
              className="w-full resize-y rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />

            <div className="mt-4 border-t border-slate-100 pt-4">
              <div className="mb-2.5 text-xs font-medium text-slate-500">
                Sample lecture notes for demonstration
              </div>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_LECTURE_NOTES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => onSelectSample(sample.content)}
                    className="max-w-full truncate rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:opacity-50"
                  >
                    {sample.course} · {sample.title}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <div className="flex items-start gap-2.5 flex-1 min-w-[200px]">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
                  <span>{error}</span>
                </div>
                {charCount >= 40 && (
                  <button
                    type="button"
                    onClick={onSummarize}
                    disabled={isLoading}
                    className="rounded-md border border-red-300 bg-white px-3 py-1 text-xs font-semibold text-red-800 hover:bg-red-100 whitespace-nowrap shrink-0"
                  >
                    Try again
                  </button>
                )}
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={onSummarize}
                disabled={isLoading}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Summarizing notes...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Summarize Notes
                  </>
                )}
              </button>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onGoToFlashcards}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 transition-colors hover:text-blue-800 whitespace-nowrap shrink-0"
                >
                  Open Flashcards
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span aria-hidden="true" className="text-slate-300">/</span>
                <button
                  type="button"
                  onClick={onGoToQuiz}
                  disabled={isLoading}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 transition-colors hover:text-blue-800 whitespace-nowrap shrink-0"
                >
                  Take Quiz
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: AI Summary & Highlighted Concepts */}
        <div className="lg:col-span-6">
          {isLoading ? (
            <div
              aria-live="polite"
              className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
            >
              <div className="flex items-center gap-2.5 text-sm font-medium text-blue-700">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Analyzing lecture structure and extracting key concepts...</span>
              </div>
              <div className="space-y-3 animate-pulse">
                <div className="h-5 w-2/3 rounded bg-slate-200" />
                <div className="h-4 w-full rounded bg-slate-100" />
                <div className="h-4 w-5/6 rounded bg-slate-100" />
                <div className="h-4 w-3/4 rounded bg-slate-100" />
              </div>
              <div className="border-t border-slate-100 pt-5 space-y-3 animate-pulse">
                <div className="h-4 w-1/3 rounded bg-slate-200" />
                <div className="h-20 w-full rounded-lg bg-slate-100" />
                <div className="h-20 w-full rounded-lg bg-slate-100" />
              </div>
            </div>
          ) : summary ? (
            <article
              aria-live="polite"
              className="rounded-xl border border-slate-200 bg-white p-6 space-y-6"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 min-w-0 flex-1">
                    <div className="text-xs font-medium text-blue-600">
                      Concise Summary · {summary.concepts.length} Key Concepts
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      {summary.title}
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => downloadSummaryPdf(summary)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download PDF
                  </button>
                </div>

                <p className="text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                  {summary.overview}
                </p>
              </div>

              {summary.keyTakeaways.length > 0 && (
                <div className="border-t border-slate-100 pt-5 space-y-2.5">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Core Takeaways
                  </h3>
                  <ul className="space-y-2 text-sm leading-relaxed text-slate-700">
                    {summary.keyTakeaways.map((takeaway, index) => (
                      <li key={index} className="flex items-start gap-2.5">
                        <span className="mt-1 font-mono text-xs font-semibold text-blue-600 tabular-nums">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <span>{takeaway}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="border-t border-slate-100 pt-5 space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">
                  Important Concepts &amp; Definitions
                </h3>
                <dl className="divide-y divide-slate-100">
                  {summary.concepts.map((concept, idx) => (
                    <div key={`${concept.term}-${idx}`} className="py-3.5 first:pt-1 last:pb-0">
                      <dt className="inline-block rounded bg-blue-50 px-2 py-0.5 text-sm font-semibold text-blue-900">
                        {concept.term}
                      </dt>
                      <dd className="mt-1.5 text-sm leading-relaxed text-slate-700">
                        {concept.definition}
                      </dd>
                      {concept.importance && (
                        <dd className="mt-1 text-xs leading-relaxed text-slate-500">
                          Why it matters: {concept.importance}
                        </dd>
                      )}
                    </div>
                  ))}
                </dl>
              </div>
            </article>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Your AI study summary will appear here
              </h2>
              <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
                Paste lecture notes on the left or pick one of the sample courses, then click Summarize Notes to extract concepts and definitions.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
