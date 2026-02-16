import React from 'react';

const questions = Array.from({ length: 10 }).map((_, i) => ({
  id: i + 1,
  text: `Question ${i + 1} — sample stem goes here`,
  options: ['A', 'B', 'C', 'D'],
}));

export const getNextTimerValue = (value: number): number => {
  return value <= 1 ? 0 : value - 1;
};

const Timer: React.FC<{ seconds: number; onExpire: () => void }> = ({ seconds, onExpire }) => {
  const [t, setT] = React.useState(seconds);
  const expiredRef = React.useRef(false);

  React.useEffect(() => {
    expiredRef.current = false;
    setT(seconds);
  }, [seconds]);

  React.useEffect(() => {
    const id = window.setInterval(() => {
      setT((value) => {
        const next = getNextTimerValue(value);
        if (next === 0) {
          if (!expiredRef.current) {
            expiredRef.current = true;
            onExpire();
          }
          window.clearInterval(id);
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [onExpire]);

  return <div className="text-sm">Time left: {t}s</div>;
};

const MockTest: React.FC = () => {
  const [current, setCurrent] = React.useState(0);
  const [answers, setAnswers] = React.useState<Record<number, string>>({});
  const [submitted, setSubmitted] = React.useState(false);

  const handleSelect = (qid: number, opt: string) => {
    setAnswers((s) => ({ ...s, [qid]: opt }));
  };

  const saveProgress = () => {
    localStorage.setItem('jee-mock-answers', JSON.stringify(answers));
  };

  const submit = () => {
    setSubmitted(true);
    // mock result
    localStorage.setItem('jee-mock-result', JSON.stringify({ score: Object.keys(answers).length * 2 }));
  };

  if (submitted) {
    return (
      <div className="p-6">
        <h2 className="text-2xl font-bold">Test Submitted</h2>
        <p className="mt-2">Results saved. Open Result page to view details.</p>
        <div className="mt-4">
          <a href="#" onClick={() => setSubmitted(false)} className="text-sm text-primary">Resume</a>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">JEE Mock Test</h2>
        <Timer seconds={60 * 30} onExpire={() => setSubmitted(true)} />
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="col-span-2 bg-bg-card p-4 rounded">
          <div className="mb-4 font-medium">{questions[current].text}</div>
          <div className="space-y-2">
            {questions[current].options.map((o) => (
              <button key={o} onClick={() => handleSelect(questions[current].id, o)} className={`block w-full text-left px-3 py-2 rounded ${answers[questions[current].id] === o ? 'bg-primary text-bg-primary' : 'hover:bg-bg-tertiary'}`}>
                {o}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 mt-4">
            <button onClick={() => setCurrent((c) => Math.max(0, c - 1))} className="btn">Previous</button>
            <button onClick={() => setCurrent((c) => Math.min(questions.length - 1, c + 1))} className="btn">Next</button>
            <button onClick={saveProgress} className="ml-auto text-sm text-subtle">Save</button>
          </div>
        </div>

        <div className="bg-bg-card p-4 rounded">
          <div className="font-medium mb-2">Question Palette</div>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((q, idx) => (
              <button key={q.id} onClick={() => setCurrent(idx)} className={`p-2 rounded ${answers[q.id] ? 'bg-primary text-bg-primary' : 'bg-bg-secondary'}`}>
                {q.id}
              </button>
            ))}
          </div>

          <div className="mt-4">
            <button onClick={submit} className="w-full bg-primary text-bg-primary py-2 rounded">Submit</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MockTest;
