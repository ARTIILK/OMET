import { useEffect, useMemo, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";

import { useAuthStore } from "../state/authStore";
import api from "../utils/api";

type SubmitResult = {
  attempt_id: number;
  attempt_number?: number;
  mockset_id?: number;
  mockset_name?: string;
  is_adaptive?: boolean;
  total_score: number;
  total_questions: number;
  max_score?: number;
  correct_count: number;
  incorrect_count: number;
  unanswered_count: number;
  is_submitted: boolean;
  submitted_at: string;
};

type AttemptDetailResponse = {
  attempt_id: number;
  attempt_number?: number;
  mockset_id: number;
  mockset_name?: string;
  is_adaptive?: boolean;
  is_submitted: boolean;
  result?: SubmitResult;
};

type LocationState = {
  result?: SubmitResult;
};

function ResultPage() {
  const user = useAuthStore((state) => state.user);
  const { attemptId } = useParams<{ attemptId: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const initialState = location.state as LocationState | null;

  const [result, setResult] = useState<SubmitResult | null>(initialState?.result ?? null);
  const [attemptNumber, setAttemptNumber] = useState<number | null>(
    initialState?.result?.attempt_number ?? null
  );
  const [mocksetId, setMocksetId] = useState<number | null>(initialState?.result?.mockset_id ?? null);
  const [mocksetName, setMocksetName] = useState<string>(initialState?.result?.mockset_name ?? "");
  const [isAdaptive, setIsAdaptive] = useState(Boolean(initialState?.result?.is_adaptive));
  const [isLoading, setIsLoading] = useState(!initialState?.result);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchResult = async () => {
      if (!attemptId || result) {
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const response = await api.get<AttemptDetailResponse>(`jee/attempts/${attemptId}/`);
        const data = response.data;

        setMocksetId(data.mockset_id);
        setMocksetName(data.mockset_name ?? "");
        setIsAdaptive(Boolean(data.is_adaptive));
        if (typeof data.attempt_number === "number") {
          setAttemptNumber(data.attempt_number);
        }

        if (data.is_submitted && data.result) {
          setResult(data.result);
          setIsAdaptive(Boolean(data.result.is_adaptive ?? data.is_adaptive));
          if (data.result.mockset_name) {
            setMocksetName(data.result.mockset_name);
          }
          if (typeof data.result.mockset_id === "number") {
            setMocksetId(data.result.mockset_id);
          }
          if (typeof data.result.attempt_number === "number") {
            setAttemptNumber(data.result.attempt_number);
          }
        }
      } catch {
        setError("Unable to load attempt result.");
      } finally {
        setIsLoading(false);
      }
    };

    void fetchResult();
  }, [attemptId, result]);

  const percentage = useMemo(() => {
    if (!result) {
      return 0;
    }

    if (result.max_score && result.max_score > 0) {
      return (result.total_score / result.max_score) * 100;
    }

    if (result.total_questions <= 0) {
      return 0;
    }

    return (result.correct_count / result.total_questions) * 100;
  }, [result]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "STUDENT") {
    return <Navigate to="/dashboard" replace />;
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-slate-700">Loading result...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-red-600">{error}</p>
      </main>
    );
  }

  if (!result) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-16">
        <h1 className="text-2xl font-bold">Attempt In Progress</h1>
        <p className="mt-3 text-slate-700">This attempt has not been submitted yet.</p>
        {mocksetId ? (
          <button
            type="button"
            onClick={() => navigate(`/attempt/${mocksetId}`)}
            className="mt-5 rounded-md bg-slate-900 px-4 py-2 text-white"
          >
            Resume Attempt
          </button>
        ) : null}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-bold">Attempt Result</h1>
      <div className="mt-2 flex items-center gap-2">
        {isAdaptive ? (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
            Adaptive Practice
          </span>
        ) : null}
        {mocksetName ? <p className="text-sm text-slate-600">{mocksetName}</p> : null}
      </div>
      {attemptNumber ? (
        <p className="mt-2 text-sm text-slate-600">Attempt #{attemptNumber}</p>
      ) : null}
      <div className="mt-6 grid gap-3 rounded-lg border p-6">
        <p>
          <span className="font-medium">Total Score:</span> {result.total_score}
        </p>
        <p>
          <span className="font-medium">Correct:</span> {result.correct_count}
        </p>
        <p>
          <span className="font-medium">Incorrect:</span> {result.incorrect_count}
        </p>
        <p>
          <span className="font-medium">Unanswered:</span> {result.unanswered_count}
        </p>
        <p>
          <span className="font-medium">Percentage:</span> {percentage.toFixed(2)}%
        </p>
      </div>
      <button
        type="button"
        onClick={() => navigate("/dashboard")}
        className="mt-6 rounded-md border border-slate-300 px-4 py-2"
      >
        Back to Dashboard
      </button>
      <button
        type="button"
        onClick={() => navigate(`/attempt/${attemptId}/review`)}
        className="ml-2 mt-6 rounded-md bg-slate-900 px-4 py-2 text-white"
      >
        Review Attempt
      </button>
    </main>
  );
}

export default ResultPage;
