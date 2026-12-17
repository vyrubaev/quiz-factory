export type TopicId = 'networks' | 'databases' | 'algorithms' | 'security';

export interface TopicMeta {
  id: TopicId;
  title: string;
  description: string;
}

export type DifficultyLevel = 1 | 2 | 3;

export interface Question {
  id: string;
  topic: TopicId;
  difficulty: DifficultyLevel;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  isPlaceholder?: boolean;
}

export interface AdaptationSignal {
  id: string;
  timestamp: number;
  topic: TopicId;
  questionId: string;
  isCorrect: boolean;
  previousWeight: number;
  newWeight: number;
  previousDifficulty: DifficultyLevel;
  newDifficulty: DifficultyLevel;
  reason: string;
}

export interface TopicStreak {
  correct: number;
  wrong: number;
}

export interface AdaptationState {
  version: number;
  topicWeights: Record<TopicId, number>;
  topicDifficulty: Record<TopicId, DifficultyLevel>;
  streaks: Record<TopicId, TopicStreak>;
  recentSignals: AdaptationSignal[];
  answeredQuestionIds: string[];
  totalAnswered: number;
  totalCorrect: number;
}

export type SelectionMode = 'auto' | 'manual';

export interface NextQuestionResult {
  question: Question | null;
  fallbackUsed: boolean;
  fallbackReason: string | null;
}