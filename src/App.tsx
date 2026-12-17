import { useState, useEffect, useCallback } from 'react';
import { AdaptationState, TopicId, SelectionMode, Question, AdaptationSignal, NextQuestionResult } from './types/quiz';
import { loadAdaptationState, saveAdaptationState, resetAdaptationState, DEFAULT_ADAPTATION_STATE } from './engine/storage';
import { processAnswer, selectNextQuestionAuto, selectNextQuestionManual } from './engine/adaptation';
import { QuizRunner } from './components/QuizRunner';
import { AdaptationPanel } from './components/AdaptationPanel';
import { SummaryView } from './components/SummaryView';
import './App.css';

type View = 'quiz' | 'summary';

function App() {
  const [state, setState] = useState<AdaptationState>(DEFAULT_ADAPTATION_STATE);
  const [view, setView] = useState<View>('quiz');
  const [mode, setMode] = useState<SelectionMode>('auto');
  const [selectedTopic, setSelectedTopic] = useState<TopicId>('networks');
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [lastSignal, setLastSignal] = useState<AdaptationSignal | null>(null);
  const [fallbackInfo, setFallbackInfo] = useState<{ used: boolean; reason: string | null } | null>(null);
  const [canGoNext, setCanGoNext] = useState(true);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  useEffect(() => {
    const loaded = loadAdaptationState();
    setState(loaded);
    selectNextQuestion(loaded);
  }, []);

  const selectNextQuestion = useCallback((currentState: AdaptationState) => {
    let result: NextQuestionResult;
    if (mode === 'auto') {
      result = selectNextQuestionAuto(currentState);
    } else {
      result = selectNextQuestionManual(currentState, selectedTopic);
    }
    setCurrentQuestion(result.question);
    setFallbackInfo({ used: result.fallbackUsed, reason: result.fallbackReason });
    setCanGoNext(!!result.question);
  }, [mode, selectedTopic]);

  const handleAnswer = useCallback((isCorrect: boolean) => {
    if (!currentQuestion) return;

    const { newState, signal } = processAnswer(state, currentQuestion, isCorrect);
    setState(newState);
    setLastSignal(signal);
    saveAdaptationState(newState);
    // НЕ загружаем следующий вопрос сразу — ждём нажатия «Следующий вопрос»
  }, [currentQuestion, state]);

  const handleNext = useCallback(() => {
    setLastSignal(null);
    setFallbackInfo(null);
    // Загружаем следующий вопрос ПОСЛЕ того, как пользователь увидел обратную связь
    selectNextQuestion(state);
  }, [state, selectNextQuestion]);

  const handleFinish = useCallback(() => {
    setView('summary');
  }, []);

  const handleRestart = useCallback(() => {
    const newState = resetAdaptationState();
    setState(newState);
    setView('quiz');
    setMode('auto');
    setSelectedTopic('networks');
    setLastSignal(null);
    setFallbackInfo(null);
    setShowResetConfirm(false);
    selectNextQuestion(newState);
  }, [selectNextQuestion]);

  const handleReset = useCallback(() => {
    setShowResetConfirm(true);
  }, []);

  const handleConfirmReset = useCallback(() => {
    const newState = resetAdaptationState();
    setState(newState);
    setLastSignal(null);
    setFallbackInfo(null);
    setShowResetConfirm(false);
    selectNextQuestion(newState);
  }, [selectNextQuestion]);

  if (view === 'summary') {
    return (
      <div className="app">
        <header className="app-header">
          <h1>Фабрика опросников</h1>
        </header>
        <main className="app-main">
          <SummaryView state={state} onRestart={handleRestart} />
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Фабрика опросников</h1>
        <div className="header-stats">
          <span>Всего: {state.totalAnswered}</span>
          <span>Верно: {state.totalCorrect}</span>
          <span>Точность: {state.totalAnswered > 0 ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : 0}%</span>
        </div>
      </header>
      <main className="app-main">
        <div className="app-layout">
          <div className="quiz-column">
            <QuizRunner
              question={currentQuestion}
              mode={mode}
              selectedTopic={selectedTopic}
              signal={lastSignal}
              fallbackInfo={fallbackInfo}
              onAnswer={handleAnswer}
              onNext={handleNext}
              onFinish={handleFinish}
              canGoNext={canGoNext}
              isFinished={false}
            />
          </div>
          <aside className="panel-column">
            <AdaptationPanel
              state={state}
              mode={mode}
              selectedTopic={selectedTopic}
              onModeChange={setMode}
              onTopicChange={setSelectedTopic}
              onReset={handleReset}
              onConfirmReset={handleConfirmReset}
              showResetConfirm={showResetConfirm}
            />
          </aside>
        </div>
      </main>
    </div>
  );
}

export default App;