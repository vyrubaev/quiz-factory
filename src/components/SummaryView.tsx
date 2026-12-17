import { AdaptationState, TopicId } from '../types/quiz';
import './SummaryView.css';

interface SummaryViewProps {
  state: AdaptationState;
  onRestart: () => void;
}

export function SummaryView({ state, onRestart }: SummaryViewProps) {
  const topics: TopicId[] = ['networks', 'databases', 'algorithms', 'security'];

  const topicStats = topics.map(topic => {
    const questions = state.answeredQuestionIds.filter(id => 
      id.startsWith(`${topic}-`)
    );
    const correctSignals = state.recentSignals.filter(s => s.topic === topic && s.isCorrect).length;
    const totalAnswered = questions.length;
    const accuracy = totalAnswered > 0 ? (correctSignals / totalAnswered) * 100 : 0;

    return {
      topic,
      title: getTopicTitle(topic),
      weight: state.topicWeights[topic],
      difficulty: state.topicDifficulty[topic],
      streakCorrect: state.streaks[topic].correct,
      streakWrong: state.streaks[topic].wrong,
      answered: totalAnswered,
      correct: correctSignals,
      accuracy: Math.round(accuracy),
    };
  });

  return (
    <div className="summary-view">
      <div className="summary-header">
        <h2>Сессия завершена</h2>
        <div className="summary-totals">
          <div className="total-stat">
            <span className="total-value">{state.totalAnswered}</span>
            <span className="total-label">Всего ответов</span>
          </div>
          <div className="total-stat">
            <span className="total-value">{state.totalCorrect}</span>
            <span className="total-label">Верных</span>
          </div>
          <div className="total-stat">
            <span className="total-value">
              {state.totalAnswered > 0 ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : 0}%
            </span>
            <span className="total-label">Точность</span>
          </div>
        </div>
      </div>

      <div className="summary-topics">
        <h3>Сводка по темам</h3>
        <div className="topics-table">
          <table>
            <thead>
              <tr>
                <th>Тема</th>
                <th>Вес</th>
                <th>Сложность</th>
                <th>Отвечено</th>
                <th>Верно</th>
                <th>Точность</th>
                <th>Серия верных</th>
                <th>Серия ошибок</th>
              </tr>
            </thead>
            <tbody>
              {topicStats.map(stat => (
                <tr key={stat.topic}>
                  <td className="topic-cell">
                    <span className="topic-name">{stat.title}</span>
                  </td>
                  <td>
                    <span className="weight-badge">{stat.weight.toFixed(2)}</span>
                  </td>
                  <td>
                    <span className="difficulty-badge">Ур. {stat.difficulty}</span>
                  </td>
                  <td>{stat.answered}</td>
                  <td>{stat.correct}</td>
                  <td>
                    <div className="accuracy-bar">
                      <div
                        className="accuracy-fill"
                        style={{ width: `${stat.accuracy}%` }}
                      />
                    </div>
                    <span>{stat.accuracy}%</span>
                  </td>
                  <td>{stat.streakCorrect}</td>
                  <td>{stat.streakWrong}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="summary-signals">
        <h3>История адаптации (последние 15)</h3>
        {state.recentSignals.length === 0 ? (
          <p className="empty">Сигналов нет</p>
        ) : (
          <div className="signals-list">
            {state.recentSignals.map(signal => (
              <div key={signal.id} className={`signal-row ${signal.isCorrect ? 'correct' : 'incorrect'}`}>
                <span className="signal-time">{formatTime(signal.timestamp)}</span>
                <span className="signal-topic">{getTopicTitle(signal.topic)}</span>
                <span className="signal-result">{signal.isCorrect ? '✓ Верно' : '✗ Неверно'}</span>
                <span className="signal-weight">
                  {signal.previousWeight.toFixed(2)} → {signal.newWeight.toFixed(2)}
                </span>
                <span className="signal-difficulty">
                  {signal.previousDifficulty} → {signal.newDifficulty}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="summary-actions">
        <button className="btn btn-primary" onClick={onRestart}>
          Начать заново
        </button>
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