import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import { useAuthStore } from "../state/authStore";
import api from "../utils/api";

type MyAttempt = {
  attempt_id: number;
  attempt_number: number;
  mockset_id: number;
  mockset_title: string;
  subject: string;
  total_score: number;
  is_submitted: boolean;
  is_adaptive: boolean;
  is_best_attempt: boolean;
  started_at: string;
  submitted_at: string | null;
};

function MyAttemptsPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const [attempts, setAttempts] = useState<MyAttempt[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAttempts = async () => {
      setIsLoading(true);
      setError("");

      try {
        const response = await api.get<MyAttempt[]>("jee/my-attempts/");
        setAttempts(response.data);
      } catch {
        setError("Unable to load your attempts.");
      } finally {
        setIsLoading(false);
      }
    };

    void fetchAttempts();
  }, []);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "STUDENT") {
    return <Navigate to="/dashboard" replace />;
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-16">
        <p className="text-slate-700">Loading attempts...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-16">
        <p className="text-red-600">{error}</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">My Attempts</h1>
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="rounded-md border border-slate-300 px-4 py-2"
        >
          Back
        </button>
      </div>

      <div className="grid gap-3">
        {attempts.length === 0 ? (
          <p className="text-slate-600">No attempts found.</p>
        ) : (
          attempts.map((attempt) => (
            <article key={attempt.attempt_id} className="rounded-lg border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-semibold">{attempt.mockset_title}</h2>
                    {attempt.is_adaptive ? (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                        Adaptive Practice
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-slate-600">Attempt #{attempt.attempt_number}</p>
                  <p className="text-sm text-slate-600">Subjects: {attempt.subject}</p>
                  <p className="text-sm text-slate-600">
                    Started: {new Date(attempt.started_at).toLocaleString()}
                  </p>
                  {attempt.submitted_at ? (
                    <p className="text-sm text-slate-600">
                      Submitted: {new Date(attempt.submitted_at).toLocaleString()}
                    </p>
                  ) : null}
                </div>
                <div className="text-right">
                  <p className="text-sm text-slate-700">
                    Status: {attempt.is_submitted ? "Submitted" : "In Progress"}
                  </p>
                  <p className="text-sm text-slate-700">Score: {attempt.total_score}</p>
                  {attempt.is_best_attempt ? (
                    <p className="text-sm font-medium text-emerald-700">Best Attempt</p>
                  ) : null}
                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        attempt.is_submitted
                          ? `/result/${attempt.attempt_id}`
                          : `/attempt/${attempt.mockset_id}`
                      )
                    }
                    className="mt-2 rounded-md bg-slate-900 px-4 py-2 text-sm text-white"
                  >
                    {attempt.is_submitted ? "View Result" : "Resume Attempt"}
                  </button>
                  {attempt.is_submitted ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/attempt/${attempt.attempt_id}/review`)}
                      className="ml-2 mt-2 rounded-md border border-slate-300 px-4 py-2 text-sm"
                    >
                      Review
                    </button>
                  ) : null}
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </main>
  );
}

export default MyAttemptsPage;
