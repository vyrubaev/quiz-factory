import { AdaptationState, TopicId } from '../types/quiz';
import './AdaptationPanel.css';

interface AdaptationPanelProps {
  state: AdaptationState;
  mode: 'auto' | 'manual';
  selectedTopic: TopicId;
  onModeChange: (mode: 'auto' | 'manual') => void;
  onTopicChange: (topic: TopicId) => void;
  onReset: () => void;
  onConfirmReset: () => void;
  showResetConfirm: boolean;
}

export function AdaptationPanel({
  state,
  mode,
  selectedTopic,
  onModeChange,
  onTopicChange,
  onReset,
  onConfirmReset,
  showResetConfirm,
}: AdaptationPanelProps) {
  const topics: TopicId[] = ['networks', 'databases', 'algorithms', 'security'];

  return (
    <div className="adaptation-panel">
      <div className="panel-section">
        <h3>Режим и тема</h3>
        <div className="mode-selector">
          <label className={`mode-option ${mode === 'auto' ? 'active' : ''}`}>
            <input
              type="radio"
              name="mode"
              value="auto"
              checked={mode === 'auto'}
              onChange={() => onModeChange('auto')}
            />
            <span>Автоподбор (по весам)</span>
          </label>
          <label className={`mode-option ${mode === 'manual' ? 'active' : ''}`}>
            <input
              type="radio"
              name="mode"
              value="manual"
              checked={mode === 'manual'}
              onChange={() => onModeChange('manual')}
            />
            <span>Ручной выбор темы</span>
          </label>
        </div>

        {mode === 'manual' && (
          <div className="topic-selector">
            <label>Выберите тему: </label>
            <select value={selectedTopic} onChange={e => onTopicChange(e.target.value as TopicId)}>
              {topics.map(t => (
                <option key={t} value={t}>
                  {getTopicTitle(t)} (вес: {state.topicWeights[t].toFixed(2)}, ур. {state.topicDifficulty[t]})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="panel-section">
        <h3>Текущие параметры адаптации</h3>
        <div className="topics-grid">
          {topics.map(topic => (
            <div key={topic} className="topic-card">
              <div className="topic-card-header">
                <span className="topic-name">{getTopicTitle(topic)}</span>
                <span className="topic-level">Ур. {state.topicDifficulty[topic]}</span>
              </div>
              <div className="topic-stats">
                <div className="stat">
                  <span className="stat-label">Вес</span>
                  <span className="stat-value weight">{state.topicWeights[topic].toFixed(2)}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Серия верных</span>
                  <span className="stat-value">{state.streaks[topic].correct}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Серия ошибок</span>
                  <span className="stat-value">{state.streaks[topic].wrong}</span>
                </div>
              </div>
              <div className="weight-bar">
                <div
                  className="weight-bar-fill"
                  style={{ width: `${Math.min(100, (state.topicWeights[topic] / 3) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel-section">
        <h3>Лог сигналов адаптации (последние 15)</h3>
        <div className="signals-log">
          {state.recentSignals.length === 0 ? (
            <p className="empty-log">Сигналов пока нет. Начните отвечать на вопросы.</p>
          ) : (
            state.recentSignals.map(signal => (
              <div key={signal.id} className={`signal-entry ${signal.isCorrect ? 'correct' : 'incorrect'}`}>
                <div className="signal-main">
                  <span className="signal-topic">{getTopicTitle(signal.topic)}</span>
                  <span className="signal-result">{signal.isCorrect ? '✓' : '✗'}</span>
                  <span className="signal-time">{formatTime(signal.timestamp)}</span>
                </div>
                <div className="signal-details">
                  <span>Вес: {signal.previousWeight.toFixed(2)} → {signal.newWeight.toFixed(2)}</span>
                  <span>Сложность: {signal.previousDifficulty} → {signal.newDifficulty}</span>
                </div>
                <div className="signal-reason">{signal.reason}</div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="panel-section reset-section">
        {showResetConfirm ? (
          <div className="reset-confirm">
            <p>Вы уверены? Это удалит весь прогресс адаптации (веса, сложность, серии, историю).</p>
            <div className="reset-actions">
              <button className="btn btn-danger" onClick={onConfirmReset}>Да, сбросить</button>
              <button className="btn btn-secondary" onClick={onReset}>Отмена</button>
            </div>
          </div>
        ) : (
          <button className="btn btn-danger reset-btn" onClick={onReset}>
            Сбросить параметры адаптации
          </button>
        )}
      </div>
    </div>
  );
}

function getTopicTitle(topic: TopicId): string {
  const titles: Record<TopicId, string> = {
    networks: 'Сети',
    databases: 'Базы данных',
    algorithms: 'Алгоритмы',
    security: 'Безопасность',
  };
  return titles[topic];
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}