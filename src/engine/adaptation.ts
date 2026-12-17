import { AdaptationState, AdaptationSignal, TopicId, DifficultyLevel, Question, NextQuestionResult } from '../types/quiz';
import { DEFAULT_ADAPTATION_STATE } from './storage';
import { getUnansweredQuestions, getAnyUnansweredQuestion, getQuestionsByTopicAndDifficulty, QUESTIONS } from '../data/questions';

const WEIGHT_MIN = 0.4;
const WEIGHT_MAX = 3.0;
const WEIGHT_STEP_CORRECT = 0.15;
const WEIGHT_STEP_WRONG = 0.35;
const MAX_SIGNALS = 15;

function clampWeight(w: number): number {
  return Math.round(Math.max(WEIGHT_MIN, Math.min(WEIGHT_MAX, w)) * 100) / 100;
}

function clampDifficulty(d: number): DifficultyLevel {
  return Math.max(1, Math.min(3, d)) as DifficultyLevel;
}

function generateSignalId(): string {
  return `sig_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function processAnswer(
  state: AdaptationState,
  question: Question,
  isCorrect: boolean
): { newState: AdaptationState; signal: AdaptationSignal } {
  const topic = question.topic;
  const prevWeight = state.topicWeights[topic];
  const prevDifficulty = state.topicDifficulty[topic];
  const prevStreak = { ...state.streaks[topic] };

  let newWeight = prevWeight;
  let newDifficulty = prevDifficulty;
  let newStreak = { ...prevStreak };
  let reason = '';

  if (isCorrect) {
    newStreak.correct = prevStreak.correct + 1;
    newStreak.wrong = 0;
    newWeight = clampWeight(prevWeight - WEIGHT_STEP_CORRECT);

    if (newStreak.correct >= 2) {
      newDifficulty = clampDifficulty(prevDifficulty + 1);
      newStreak.correct = 0;
      reason = `Верный ответ. Серия верных: ${prevStreak.correct + 1} → повышение сложности ${prevDifficulty} → ${newDifficulty}. Вес: ${prevWeight.toFixed(2)} → ${newWeight.toFixed(2)}.`;
    } else {
      reason = `Верный ответ. Серия верных: ${newStreak.correct}. Вес снижен: ${prevWeight.toFixed(2)} → ${newWeight.toFixed(2)}. Сложность осталась ${prevDifficulty}.`;
    }
  } else {
    newStreak.wrong = prevStreak.wrong + 1;
    newStreak.correct = 0;
    newWeight = clampWeight(prevWeight + WEIGHT_STEP_WRONG);

    if (newStreak.wrong >= 2) {
      newDifficulty = clampDifficulty(prevDifficulty - 1);
      newStreak.wrong = 0;
      reason = `Неверный ответ. Серия ошибок: ${prevStreak.wrong + 1} → понижение сложности ${prevDifficulty} → ${newDifficulty}. Вес повышен: ${prevWeight.toFixed(2)} → ${newWeight.toFixed(2)}.`;
    } else {
      reason = `Неверный ответ. Серия ошибок: ${newStreak.wrong}. Вес повышен: ${prevWeight.toFixed(2)} → ${newWeight.toFixed(2)}. Сложность осталась ${prevDifficulty}.`;
    }
  }

  const signal: AdaptationSignal = {
    id: generateSignalId(),
    timestamp: Date.now(),
    topic,
    questionId: question.id,
    isCorrect,
    previousWeight: prevWeight,
    newWeight,
    previousDifficulty: prevDifficulty,
    newDifficulty,
    reason,
  };

  const recentSignals = [signal, ...state.recentSignals].slice(0, MAX_SIGNALS);

  const newState: AdaptationState = {
    ...state,
    version: DEFAULT_ADAPTATION_STATE.version,
    topicWeights: { ...state.topicWeights, [topic]: newWeight },
    topicDifficulty: { ...state.topicDifficulty, [topic]: newDifficulty },
    streaks: { ...state.streaks, [topic]: newStreak },
    recentSignals,
    answeredQuestionIds: [...state.answeredQuestionIds, question.id],
    totalAnswered: state.totalAnswered + 1,
    totalCorrect: state.totalCorrect + (isCorrect ? 1 : 0),
  };

  return { newState, signal };
}

export function selectNextQuestionAuto(state: AdaptationState): NextQuestionResult {
  const topics: TopicId[] = ['networks', 'databases', 'algorithms', 'security'];

  const weights = topics.map(t => state.topicWeights[t]);
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  if (totalWeight === 0) {
    const fallback = getAnyUnansweredQuestion(state, topics[0]);
    return {
      question: fallback,
      fallbackUsed: true,
      fallbackReason: 'Все веса нулевые, выбран первый доступный вопрос',
    };
  }

  let random = Math.random() * totalWeight;
  let selectedTopic: TopicId = topics[0];

  for (let i = 0; i < topics.length; i++) {
    random -= weights[i];
    if (random <= 0) {
      selectedTopic = topics[i];
      break;
    }
  }

  const difficulty = state.topicDifficulty[selectedTopic];
  let question: Question | null = getUnansweredQuestions(state, selectedTopic, difficulty)[0] ?? null;

  let fallbackUsed = false;
  let fallbackReason = null;

  if (!question) {
    for (const d of [difficulty, ...([1, 2, 3].filter(x => x !== difficulty))] as DifficultyLevel[]) {
      question = getUnansweredQuestions(state, selectedTopic, d)[0];
      if (question) {
        fallbackUsed = true;
        fallbackReason = d === difficulty ? null : `Нет неотвеченных на уровне ${difficulty}, взят уровень ${d}`;
        break;
      }
    }
  }

  if (!question) {
    question = getAnyUnansweredQuestion(state, selectedTopic);
    if (question) {
      fallbackUsed = true;
      fallbackReason = `Нет неотвеченных на уровне ${difficulty} и соседних, взят любой доступный`;
    }
  }

  if (!question) {
    const allQuestions = getQuestionsByTopicAndDifficulty(selectedTopic, difficulty);
    if (allQuestions.length > 0) {
      question = allQuestions[0];
      fallbackUsed = true;
      fallbackReason = 'Все вопросы отвечены, разрешен повторный круг';
    }
  }

  return { question, fallbackUsed, fallbackReason };
}

export function selectNextQuestionManual(state: AdaptationState, topic: TopicId): NextQuestionResult {
  const difficulty = state.topicDifficulty[topic];
  let question: Question | null = getUnansweredQuestions(state, topic, difficulty)[0] ?? null;

  let fallbackUsed = false;
  let fallbackReason = null;

  if (!question) {
    for (const d of [difficulty, ...([1, 2, 3].filter(x => x !== difficulty))] as DifficultyLevel[]) {
      question = getUnansweredQuestions(state, topic, d)[0];
      if (question) {
        fallbackUsed = true;
        fallbackReason = d === difficulty ? null : `Нет неотвеченных на уровне ${difficulty}, взят уровень ${d}`;
        break;
      }
    }
  }

  if (!question) {
    question = getAnyUnansweredQuestion(state, topic);
    if (question) {
      fallbackUsed = true;
      fallbackReason = `Нет неотвеченных на уровне ${difficulty} и соседних, взят любой доступный`;
    }
  }

  if (!question) {
    const allQuestions = getQuestionsByTopicAndDifficulty(topic, difficulty);
    if (allQuestions.length > 0) {
      question = allQuestions[0];
      fallbackUsed = true;
      fallbackReason = 'Все вопросы отвечены, разрешен повторный круг';
    }
  }

  return { question, fallbackUsed, fallbackReason };
}

export function getTopicProgress(state: AdaptationState, topic: TopicId): {
  answered: number;
  total: number;
  correct: number;
  accuracy: number;
} {
  const questions = QUESTIONS.filter(q => q.topic === topic);
  const answeredIds = state.answeredQuestionIds.filter(id => questions.some(q => q.id === id));
  const correctCount = state.recentSignals.filter(s => s.topic === topic && s.isCorrect).length;

  return {
    answered: answeredIds.length,
    total: questions.length,
    correct: correctCount,
    accuracy: answeredIds.length > 0 ? correctCount / answeredIds.length : 0,
  };
}