import { useState, useEffect } from 'react';
import { Question, AdaptationSignal } from '../types/quiz';
import './QuizRunner.css';

interface QuizRunnerProps {
  question: Question | null;
  mode: 'auto' | 'manual';
  selectedTopic: string;
  signal: AdaptationSignal | null;
  fallbackInfo: { used: boolean; reason: string | null } | null;
  onAnswer: (isCorrect: boolean) => void;
  onNext: () => void;
  onFinish: () => void;
  canGoNext: boolean;
  isFinished: boolean;
}

export function QuizRunner({
  question,
  mode,
  selectedTopic,
  signal,
  fallbackInfo,
  onAnswer,
  onNext,
  onFinish,
  canGoNext,
  isFinished,
}: QuizRunnerProps) {
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  // Сброс локального состояния при смене вопроса
  useEffect(() => {
    setSelectedOption(null);
    setShowResult(false);
    setIsCorrect(false);
  }, [question?.id]);

  const handleOptionClick = (index: number) => {
    if (!showResult) {
      setSelectedOption(index);
    }
  };

  const handleSubmit = () => {
    if (selectedOption !== null && !showResult && question) {
      const correct = selectedOption === question.correctIndex;
      setIsCorrect(correct);
      setShowResult(true);
      onAnswer(correct);
    }
  };

  const handleNext = () => {
    setSelectedOption(null);
    setShowResult(false);
    onNext();
  };

  if (!question) {
    return (
      <div className="quiz-runner">
        <div className="empty-state">
          <h3>Нет доступных вопросов</h3>
          <p>Все вопросы пройдены или произошла ошибка загрузки.</p>
          <button className="btn btn-primary" onClick={onFinish}>
            Завершить сессию
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="quiz-runner">
      <div className="question-header">
        <span className="topic-badge">{getTopicTitle(question.topic)}</span>
        <span className="difficulty-badge">Уровень {question.difficulty}</span>
        {mode === 'auto' && <span className="mode-badge auto">Автоподбор</span>}
        {mode === 'manual' && <span className="mode-badge manual">Ручной: {getTopicTitle(selectedTopic as any)}</span>}
      </div>

      <div className="question-card">
        <div className="question-text">{question.prompt}</div>

        <div className="options">
          {question.options.map((option, index) => (
            <button
              key={index}
              className={`option ${getOptionClass(index, selectedOption, showResult, question.correctIndex)}`}
              onClick={() => handleOptionClick(index)}
              disabled={showResult}
            >
              <span className="option-letter">{String.fromCharCode(65 + index)}</span>
              <span className="option-text">{option}</span>
              {showResult && index === question.correctIndex && (
                <span className="correct-indicator">✓</span>
              )}
              {showResult && index === selectedOption && index !== question.correctIndex && (
                <span className="wrong-indicator">✗</span>
              )}
            </button>
          ))}
        </div>

        {!showResult && selectedOption !== null && (
          <button className="btn btn-primary submit-btn" onClick={handleSubmit}>
            Проверить ответ
          </button>
        )}

        {showResult && (
          <div className="feedback-banner">
            <div className={`feedback-status ${isCorrect ? 'correct' : 'incorrect'}`}>
              {isCorrect ? 'ВЕРНО!' : 'НЕВЕРНО!'}
            </div>
            <div className="feedback-details">
              <div className="feedback-row">
                <span className="feedback-label">Ваш ответ:</span>
                <span className={`feedback-value ${selectedOption === question.correctIndex ? 'correct' : 'incorrect'}`}>
                  {String.fromCharCode(65 + (selectedOption ?? 0))}
                  {selectedOption !== question.correctIndex && (
                    <span className="correct-answer"> (правильный: {String.fromCharCode(65 + question.correctIndex)})</span>
                  )}
                </span>
              </div>
            </div>
            <div className="explanation">{question.explanation}</div>
            <button className="btn btn-primary" onClick={handleNext}>
              {canGoNext ? 'Следующий вопрос' : 'Завершить'}
            </button>
          </div>
        )}

        {fallbackInfo?.used && (
          <div className="fallback-notice">
            ⚠ {fallbackInfo.reason}
          </div>
        )}
      </div>

      {signal && (
        <div className="signal-panel">
          <h4>Что изменилось после ответа</h4>
          <div className="signal-content">
            <div className="signal-row">
              <span className="signal-label">Тема:</span>
              <span className="signal-value">{getTopicTitle(signal.topic)}</span>
            </div>
            <div className="signal-row">
              <span className="signal-label">Вес:</span>
              <span className="signal-value">
                {signal.previousWeight.toFixed(2)} → {signal.newWeight.toFixed(2)}
                {signal.newWeight > signal.previousWeight ? ' (повышен)' : ' (снижен)'}
              </span>
            </div>
            <div className="signal-row">
              <span className="signal-label">Сложность:</span>
              <span className="signal-value">
                {signal.previousDifficulty} → {signal.newDifficulty}
                {signal.newDifficulty > signal.previousDifficulty ? ' (повышена)' : signal.newDifficulty < signal.previousDifficulty ? ' (понижена)' : ' (без изменений)'}
              </span>
            </div>
            <div className="signal-reason">{signal.reason}</div>
          </div>
        </div>
      )}
    </div>
  );
}

function getTopicTitle(topic: string): string {
  const titles: Record<string, string> = {
    networks: 'Сети',
    databases: 'Базы данных',
    algorithms: 'Алгоритмы',
    security: 'Безопасность',
  };
  return titles[topic] || topic;
}

function getOptionClass(
  index: number,
  selected: number | null,
  showResult: boolean,
  correctIndex: number
): string {
  let cls = 'option';
  if (showResult) {
    if (index === correctIndex) cls += ' correct';
    else if (index === selected) cls += ' wrong';
  } else if (index === selected) {
    cls += ' selected';
  }
  return cls;
}