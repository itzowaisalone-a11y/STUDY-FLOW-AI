import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
  RefreshCw,
  RotateCw,
} from 'lucide-react';
import type { Flashcard } from '../types/study';

interface FlashcardStudioProps {
  notes: string;
  notesChanged: boolean;
  flashcards: Flashcard[];
  isLoading: boolean;
  error: string | null;
  onGenerate: () => void;
  onBackToNotes: () => void;
}

export function FlashcardStudio({
  notes,
  notesChanged,
  flashcards,
  isLoading,
  error,
  onGenerate,
  onBackToNotes,
}: FlashcardStudioProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [flashcards]);

  const totalCards = flashcards.length;
  const activeCard = totalCards > 0 ? flashcards[Math.min(currentIndex, totalCards - 1)] : null;

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setIsFlipped(false);
    }
  };

  const handleNext = () => {
    if (currentIndex < totalCards - 1) {
      setCurrentIndex((prev) => prev + 1);
      setIsFlipped(false);
    }
  };

  const handleFlip = () => {
    setIsFlipped((prev) => !prev);
  };

  return (
    <section aria-labelledby="flashcards-heading" className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1
            id="flashcards-heading"
            className="font-display text-2xl font-bold tracking-tight text-slate-900"
          >
            Flashcards
          </h1>
          <p className="text-sm text-slate-600">
            Active-recall question and answer cards generated directly from your lecture notes.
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
              Generating deck...
            </>
          ) : flashcards.length > 0 ? (
            <>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Regenerate Flashcards
            </>
          ) : (
            <>
              <Layers className="h-4 w-4" aria-hidden="true" />
              Generate Flashcards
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
          className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-center"
        >
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-slate-700">
            Building Q&amp;A flashcards from your notes...
          </p>
        </div>
      ) : activeCard ? (
        <div className="space-y-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>
              {activeCard.topic}
            </span>
            <span className="font-mono tabular-nums text-slate-700">
              Card {currentIndex + 1} / {totalCards}
            </span>
          </div>

          {notesChanged && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs text-blue-900">
              Your lecture notes were edited after this deck was generated. Click Regenerate Flashcards to update them.
            </div>
          )}

          {/* Single-Card Stage */}
          <div className="card-perspective">
            <div
              className={`grid w-full transition-transform duration-300 card-preserve-3d ${
                isFlipped ? 'card-rotate-y-180' : ''
              }`}
            >
              {/* Front: Question */}
              <div
                aria-hidden={isFlipped}
                className="card-backface-hidden col-start-1 row-start-1 flex min-h-[300px] sm:min-h-[330px] flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
              >
                <div className="flex items-center justify-between text-xs font-medium text-blue-600">
                  <span>Question</span>
                  <span className="text-slate-400">Front</span>
                </div>

                <div className="my-auto py-4 text-center">
                  <p className="font-display text-xl font-semibold leading-snug text-slate-900 sm:text-2xl text-balance">
                    {activeCard.question}
                  </p>
                </div>

                <div className="text-center text-xs text-slate-400">
                  Click Flip Card below to reveal the answer
                </div>
              </div>

              {/* Back: Answer */}
              <div
                aria-hidden={!isFlipped}
                className="card-backface-hidden card-rotate-y-180 col-start-1 row-start-1 flex min-h-[300px] sm:min-h-[330px] flex-col justify-between rounded-xl border border-blue-200 bg-blue-50/50 p-6 sm:p-8"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-blue-700">
                  <span>Answer</span>
                  <span className="text-blue-500">Back</span>
                </div>

                <div className="my-auto py-4 text-center">
                  <p className="mx-auto max-w-xl text-base leading-relaxed text-slate-800 sm:text-lg">
                    {activeCard.answer}
                  </p>
                </div>

                <div className="text-center text-xs text-blue-600/80">
                  Topic: {activeCard.topic}
                </div>
              </div>
            </div>
          </div>

          {/* Card Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </button>

            <button
              type="button"
              onClick={handleFlip}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
              {isFlipped ? 'Show Question' : 'Flip Card'}
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={currentIndex >= totalCards - 1}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            {notes.trim().length >= 40
              ? 'Ready to build your flashcard deck'
              : 'Add lecture notes first'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
            {notes.trim().length >= 40
              ? 'Click Generate Flashcards above to turn your current notes into an interactive Q&A deck.'
              : 'Paste your notes or load a sample lecture in the Notes tab before generating flashcards.'}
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
