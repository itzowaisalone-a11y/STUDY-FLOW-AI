import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRemedialQuizPayload,
  buildWeaknessAnalysisPayload,
  calculateQuizScore,
  computePerformanceMetrics,
  detectNoteTitle,
  extractMissedQuestions,
  validateNotesInput,
} from './studyLogic';
import type { QuizAttempt, QuizQuestion } from '../types/study';

const SAMPLE_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    topic: 'Glycolysis',
    question: 'Where does glycolysis occur?',
    options: ['Mitochondrial matrix', 'Cytosol', 'Nucleus', 'Cristae'],
    correctIndex: 1,
    explanation: 'Glycolysis takes place in the cytosol.',
  },
  {
    id: 'q2',
    topic: 'Citric Acid Cycle',
    question: 'Which molecule enters the Citric Acid Cycle?',
    options: ['Glucose', 'Lactate', 'Acetyl-CoA', 'Ethanol'],
    correctIndex: 2,
    explanation: 'Pyruvate is converted into Acetyl-CoA before entering.',
  },
  {
    id: 'q3',
    topic: 'Electron Transport Chain',
    question: 'What is the final electron acceptor?',
    options: ['NAD+', 'Oxygen', 'CO2', 'FAD'],
    correctIndex: 1,
    explanation: 'Oxygen accepts electrons at Complex IV.',
  },
];

test('validateNotesInput rejects empty and short notes', () => {
  assert.equal(validateNotesInput('').valid, false);
  assert.equal(validateNotesInput('   \n  ').valid, false);
  assert.equal(validateNotesInput('Too short').valid, false);
  assert.equal(
    validateNotesInput('Cellular respiration converts glucose into ATP across three primary stages.').valid,
    true
  );
});

test('detectNoteTitle extracts concise first line and strips markdown headings', () => {
  assert.equal(detectNoteTitle(''), 'Untitled Lecture Notes');
  assert.equal(detectNoteTitle('## BIO 101: Mitosis\nDetails follow'), 'BIO 101: Mitosis');
  const longTitle = 'A'.repeat(80);
  assert.equal(detectNoteTitle(longTitle).length, 64);
  assert.equal(detectNoteTitle(longTitle).endsWith('...'), true);
});

test('calculateQuizScore handles partial, perfect, and mixed selections', () => {
  const partial = calculateQuizScore(SAMPLE_QUESTIONS, { q1: 1, q2: 0 });
  assert.equal(partial.isComplete, false);
  assert.equal(partial.answeredCount, 2);
  assert.equal(partial.correctCount, 1);
  assert.equal(partial.percentage, 33);

  const perfect = calculateQuizScore(SAMPLE_QUESTIONS, { q1: 1, q2: 2, q3: 1 });
  assert.equal(perfect.isComplete, true);
  assert.equal(perfect.correctCount, 3);
  assert.equal(perfect.percentage, 100);
});

test('computePerformanceMetrics handles empty attempts and identifies topics needing revision', () => {
  const empty = computePerformanceMetrics([]);
  assert.equal(empty.totalQuizzes, 0);
  assert.equal(empty.topicsNeedingRevision.length, 0);

  const attempts: QuizAttempt[] = [
    {
      id: 'a1',
      noteTitle: 'BIO 101',
      completedAt: '2026-11-27T12:00:00.000Z',
      score: 2,
      totalQuestions: 3,
      percentage: 67,
      results: [
        {
          questionId: 'q1',
          topic: 'Glycolysis',
          question: 'Q1',
          selectedIndex: 1,
          correctIndex: 1,
          isCorrect: true,
        },
        {
          questionId: 'q2',
          topic: 'Citric Acid Cycle',
          question: 'Q2',
          selectedIndex: 0,
          correctIndex: 2,
          isCorrect: false,
        },
        {
          questionId: 'q3',
          topic: 'Electron Transport Chain',
          question: 'Q3',
          selectedIndex: 1,
          correctIndex: 1,
          isCorrect: true,
        },
      ],
    },
    {
      id: 'a2',
      noteTitle: 'BIO 101 Review',
      completedAt: '2026-11-27T13:00:00.000Z',
      score: 3,
      totalQuestions: 3,
      percentage: 100,
      results: [
        {
          questionId: 'q1',
          topic: 'Glycolysis',
          question: 'Q1',
          selectedIndex: 1,
          correctIndex: 1,
          isCorrect: true,
        },
        {
          questionId: 'q2',
          topic: 'Citric Acid Cycle',
          question: 'Q2',
          selectedIndex: 2,
          correctIndex: 2,
          isCorrect: true,
        },
        {
          questionId: 'q3',
          topic: 'Electron Transport Chain',
          question: 'Q3',
          selectedIndex: 1,
          correctIndex: 1,
          isCorrect: true,
        },
      ],
    },
  ];

  const metrics = computePerformanceMetrics(attempts);
  assert.equal(metrics.totalQuizzes, 2);
  assert.equal(metrics.averagePercentage, 84);
  assert.equal(metrics.bestPercentage, 100);
  assert.equal(metrics.totalQuestionsAnswered, 6);
  assert.equal(metrics.topicsNeedingRevision.length, 1);
  assert.equal(metrics.topicsNeedingRevision[0].topic, 'Citric Acid Cycle');
  assert.equal(metrics.topicsNeedingRevision[0].accuracy, 50);
  assert.equal(metrics.topicsNeedingRevision[0].missed, 1);
});

test('calculateQuizScore records selectedText/correctText and buildWeaknessAnalysisPayload extracts missed items', () => {
  const scored = calculateQuizScore(SAMPLE_QUESTIONS, { q1: 1, q2: 0, q3: 1 });
  assert.equal(scored.results[1].selectedText, 'Glucose');
  assert.equal(scored.results[1].correctText, 'Acetyl-CoA');

  const payload = buildWeaknessAnalysisPayload(
    [
      {
        id: 'attempt-1',
        noteTitle: 'BIO 101',
        completedAt: '2026-11-27T12:00:00.000Z',
        score: scored.correctCount,
        totalQuestions: scored.totalCount,
        percentage: scored.percentage,
        results: scored.results,
      },
    ],
    'Lecture notes about glycolysis and Krebs cycle.'
  );

  assert.equal(payload.totalQuizzes, 1);
  assert.equal(payload.averagePercentage, 67);
  assert.equal(payload.missedQuestions.length, 1);
  assert.equal(payload.missedQuestions[0].topic, 'Citric Acid Cycle');
  assert.equal(payload.missedQuestions[0].selectedAnswer, 'Glucose');
  assert.equal(payload.missedQuestions[0].correctAnswer, 'Acetyl-CoA');
  assert.equal(payload.notesExcerpt, 'Lecture notes about glycolysis and Krebs cycle.');
});

test('extractMissedQuestions and buildRemedialQuizPayload isolate only incorrect questions', () => {
  const missed = extractMissedQuestions(SAMPLE_QUESTIONS, {
    q1: 1,
    q2: 0,
    q3: 2,
  });

  assert.equal(missed.length, 2);
  assert.equal(missed[0].topic, 'Citric Acid Cycle');
  assert.equal(missed[0].selectedAnswer, 'Glucose');
  assert.equal(missed[0].correctAnswer, 'Acetyl-CoA');
  assert.equal(missed[1].topic, 'Electron Transport Chain');
  assert.equal(missed[1].selectedAnswer, 'CO2');
  assert.equal(missed[1].correctAnswer, 'Oxygen');

  const noneMissed = extractMissedQuestions(SAMPLE_QUESTIONS, {
    q1: 1,
    q2: 2,
    q3: 1,
  });
  assert.equal(noneMissed.length, 0);

  const remedialPayload = buildRemedialQuizPayload(
    SAMPLE_QUESTIONS,
    { q1: 1, q2: 0, q3: 1 },
    'Sample notes'
  );
  assert.equal(remedialPayload.missedQuestions.length, 1);
  assert.equal(remedialPayload.notesExcerpt, 'Sample notes');
});
