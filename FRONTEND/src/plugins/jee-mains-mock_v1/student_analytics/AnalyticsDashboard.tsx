import React from 'react';

const mock = {
  trend: [45, 50, 60, 62, 75, 80, 78],
  attempts: [
    { id: 1, date: '2025-11-11', score: 45 },
    { id: 2, date: '2025-12-01', score: 50 },
  ],
  accuracyBySubject: {
    physics: 72,
    chemistry: 65,
    maths: 58,
  },
};

const AnalyticsDashboard: React.FC = () => {
  return (
    <div className="p-6">
      <h3 className="text-xl font-semibold">Student Analytics</h3>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-bg-card p-4 rounded">
          <div className="text-sm text-subtle">Score Trend</div>
          <div className="mt-2">(Chart placeholder)</div>
        </div>

        <div className="bg-bg-card p-4 rounded">
          <div className="text-sm text-subtle">Attempt History</div>
          <ul className="mt-2 text-sm">
            {mock.attempts.map((a) => (
              <li key={a.id} className="py-1">{a.date} — {a.score}</li>
            ))}
          </ul>
        </div>

        <div className="bg-bg-card p-4 rounded">
          <div className="text-sm text-subtle">Accuracy by Subject</div>
          <ul className="mt-2 text-sm">
            {Object.entries(mock.accuracyBySubject).map(([k, v]) => (
              <li key={k} className="py-1">{k}: {v}%</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
