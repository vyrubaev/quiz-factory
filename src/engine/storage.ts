import { AdaptationState, TopicId } from '../types/quiz';

const STORAGE_KEY = 'quiz_factory_adaptation_v1';

const TOPICS: TopicId[] = ['networks', 'databases', 'algorithms', 'security'];

export const DEFAULT_ADAPTATION_STATE: AdaptationState = {
  version: 1,
  topicWeights: { networks: 1.0, databases: 1.0, algorithms: 1.0, security: 1.0 },
  topicDifficulty: { networks: 1, databases: 1, algorithms: 1, security: 1 },
  streaks: {
    networks: { correct: 0, wrong: 0 },
    databases: { correct: 0, wrong: 0 },
    algorithms: { correct: 0, wrong: 0 },
    security: { correct: 0, wrong: 0 },
  },
  recentSignals: [],
  answeredQuestionIds: [],
  totalAnswered: 0,
  totalCorrect: 0,
};

function createDefaultState(): AdaptationState {
  return { ...DEFAULT_ADAPTATION_STATE };
}

export function loadAdaptationState(): AdaptationState {
  if (typeof window === 'undefined') {
    return createDefaultState();
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    if (parsed.version !== DEFAULT_ADAPTATION_STATE.version) {
      return createDefaultState();
    }
    return {
      ...createDefaultState(),
      ...parsed,
      topicWeights: { ...DEFAULT_ADAPTATION_STATE.topicWeights, ...parsed.topicWeights },
      topicDifficulty: { ...DEFAULT_ADAPTATION_STATE.topicDifficulty, ...parsed.topicDifficulty },
      streaks: { ...DEFAULT_ADAPTATION_STATE.streaks, ...parsed.streaks },
      recentSignals: parsed.recentSignals || [],
    } as AdaptationState;
  } catch {
    return createDefaultState();
  }
}

export function saveAdaptationState(state: AdaptationState): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota exceeded
  }
}

export function resetAdaptationState(): AdaptationState {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
  }
  return createDefaultState();
}