import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";

import { useAuthStore } from "../state/authStore";
import api from "../utils/api";

type ReviewQuestion = {
  question_id: number;
  order: number;
  subject: string;
  question_type: "MCQ" | "NUM";
  question_text: string;
  options: string[] | null;
  selected_answer: string | null;
  correct_answer: string;
  marks_awarded: number;
};

type ReviewSummary = {
  total_score: number;
  total_questions: number;
  max_score: number;
  correct: number;
  incorrect: number;
  unanswered: number;
};

type ReviewResponse = {
  attempt_id: number;
  attempt_number: number;
  mockset_id: number;
  submitted_at: string;
  snapshot_data: {
    questions: ReviewQuestion[];
    summary: ReviewSummary;
  };
};

function AttemptReviewPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const [data, setData] = useState<ReviewResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchReview = async () => {
      if (!attemptId) {
        setError("Invalid attempt ID.");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const response = await api.get<ReviewResponse>(`jee/attempts/${attemptId}/review/`);
        setData(response.data);
      } catch (requestError: any) {
        const statusCode = requestError?.response?.status;
        if (statusCode === 400) {
          setError("Attempt is not submitted yet.");
        } else if (statusCode === 403) {
          setError("You are not allowed to review this attempt.");
        } else {
          setError("Unable to load attempt review.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    void fetchReview();
  }, [attemptId]);

  const percentage = useMemo(() => {
    if (!data) {
      return 0;
    }

    const maxScore = data.snapshot_data.summary.max_score;
    if (!maxScore) {
      return 0;
    }

    return (data.snapshot_data.summary.total_score / maxScore) * 100;
  }, [data]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "STUDENT") {
    return <Navigate to="/dashboard" replace />;
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-16">
        <p className="text-slate-700">Loading attempt review...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-16">
        <p className="text-red-600">{error}</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Attempt Review</h1>
          <p className="text-sm text-slate-600">
            Attempt #{data?.attempt_number} • Submitted: {data?.submitted_at ? new Date(data.submitted_at).toLocaleString() : "-"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/my-attempts")}
          className="rounded-md border border-slate-300 px-4 py-2"
        >
          Back
        </button>
      </div>

      <div className="mt-6 grid gap-2 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-3">
        <p>
          <span className="font-medium">Total Score:</span> {data?.snapshot_data.summary.total_score ?? 0}
        </p>
        <p>
          <span className="font-medium">Correct:</span> {data?.snapshot_data.summary.correct ?? 0}
        </p>
        <p>
          <span className="font-medium">Incorrect:</span> {data?.snapshot_data.summary.incorrect ?? 0}
        </p>
        <p>
          <span className="font-medium">Unanswered:</span> {data?.snapshot_data.summary.unanswered ?? 0}
        </p>
        <p>
          <span className="font-medium">Questions:</span> {data?.snapshot_data.summary.total_questions ?? 0}
        </p>
        <p>
          <span className="font-medium">Percentage:</span> {percentage.toFixed(2)}%
        </p>
      </div>

      <div className="mt-6 grid gap-4">
        {(data?.snapshot_data.questions ?? []).map((question) => (
          <article key={question.question_id} className="rounded-lg border p-4">
            <p className="text-sm text-slate-500">
              Q{question.order} • {question.subject} • {question.question_type}
            </p>
            <p className="mt-2 text-slate-900">{question.question_text}</p>
            <div className="mt-3 grid gap-1 text-sm">
              <p>
                <span className="font-medium">Selected:</span> {question.selected_answer || "Not answered"}
              </p>
              <p>
                <span className="font-medium">Correct:</span> {question.correct_answer}
              </p>
              <p>
                <span className="font-medium">Marks Awarded:</span> {question.marks_awarded}
              </p>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}

export default AttemptReviewPage;
