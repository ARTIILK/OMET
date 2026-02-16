import React from 'react';

const ResultPage: React.FC = () => {
  const result = JSON.parse(localStorage.getItem('jee-mock-result') || 'null');
  if (!result) return <div className="p-6">No result found.</div>;
  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold">Result</h2>
      <div className="mt-4">Score: <strong>{result.score}</strong></div>
    </div>
  );
};

export default ResultPage;
