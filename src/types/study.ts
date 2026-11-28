export type StudyTab = 'notes' | 'flashcards' | 'quiz' | 'performance';

export interface ConceptHighlight {
  term: string;
  definition: string;
  importance: string;
}

export interface NoteSummary {
  title: string;
  overview: string;
  keyTakeaways: string[];
  concepts: ConceptHighlight[];
}

export interface Flashcard {
  id: string;
  topic: string;
  question: string;
  answer: string;
}

export interface QuizQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizAttemptQuestionResult {
  questionId: string;
  topic: string;
  question: string;
  selectedIndex: number;
  correctIndex: number;
  selectedText?: string;
  correctText?: string;
  isCorrect: boolean;
}

export interface QuizAttempt {
  id: string;
  noteTitle: string;
  completedAt: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  results: QuizAttemptQuestionResult[];
}

export interface TopicRevisionStat {
  topic: string;
  attempts: number;
  correct: number;
  missed: number;
  accuracy: number;
}

export interface PerformanceSummary {
  totalQuizzes: number;
  averagePercentage: number;
  bestPercentage: number;
  totalQuestionsAnswered: number;
  topicsNeedingRevision: TopicRevisionStat[];
  allTopics: TopicRevisionStat[];
}

export type WeaknessSeverity = 'high' | 'moderate' | 'low';

export interface DetectedWeakness {
  topic: string;
  severity: WeaknessSeverity;
  diagnosis: string;
  actionPlan: string;
  drillQuestion: string;
  drillAnswer: string;
}

export interface WeaknessAnalysis {
  generatedAt: string;
  overallReadiness: string;
  weaknesses: DetectedWeakness[];
  strengths: string[];
}

export interface MissedQuestionInput {
  topic: string;
  question: string;
  selectedAnswer?: string;
  correctAnswer?: string;
}

export interface WeaknessAnalysisRequestPayload {
  totalQuizzes: number;
  averagePercentage: number;
  topicStats: TopicRevisionStat[];
  missedQuestions: MissedQuestionInput[];
  notesExcerpt?: string;
}

export interface RemedialQuizRequestPayload {
  missedQuestions: MissedQuestionInput[];
  notesExcerpt?: string;
}

export interface SampleNote {
  id: string;
  course: string;
  title: string;
  content: string;
}
