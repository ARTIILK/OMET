import { useEffect, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";

import { useAuthStore } from "../state/authStore";
import api from "../utils/api";

type QuestionStat = {
  question_id: number;
  correct_percentage: number;
  total_attempted: number;
};

type AnalyticsResponse = {
  total_attempts: number;
  submitted_attempts: number;
  unique_participants: number;
  best_average_score: number;
  average_score?: number;
  highest_score: number;
  lowest_score: number;
  average_accuracy_percentage: number;
  scoring_basis: string;
  subject_wise_average: Record<string, number>;
  subject_difficulty_index: Record<string, number>;
  question_level_stats: QuestionStat[];
};

function MocksetAnalyticsPage() {
  const { mocksetId } = useParams<{ mocksetId: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchAnalytics = async () => {
      if (!mocksetId) {
        setError("Invalid mockset ID.");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const response = await api.get<AnalyticsResponse>(
          `jee/mocksets/${mocksetId}/analytics/`
        );
        setData(response.data);
      } catch (requestError: any) {
        if (requestError?.response?.status === 403) {
          setError("You are not allowed to view analytics for this mockset.");
        } else {
          setError("Unable to load analytics.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    void fetchAnalytics();
  }, [mocksetId]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === "STUDENT") {
    return <Navigate to="/dashboard" replace />;
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-5xl px-6 py-16">
        <p className="text-slate-700">Loading analytics...</p>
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
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Mockset Analytics</h1>
          <p className="text-sm text-slate-600">Mockset #{mocksetId}</p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="rounded-md border border-slate-300 px-4 py-2"
        >
          Back
        </button>
      </div>

      <div className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2 lg:grid-cols-3">
        <p>
          <span className="font-medium">Total Attempts:</span> {data?.total_attempts ?? 0}
        </p>
        <p>
          <span className="font-medium">Submitted Attempts:</span>{" "}
          {data?.submitted_attempts ?? 0}
        </p>
        <p>
          <span className="font-medium">Unique Participants:</span>{" "}
          {data?.unique_participants ?? 0}
        </p>
        <p>
          <span className="font-medium">Best Average Score:</span>{" "}
          {data?.best_average_score ?? 0}
        </p>
        <p>
          <span className="font-medium">Highest Score:</span> {data?.highest_score ?? 0}
        </p>
        <p>
          <span className="font-medium">Lowest Score:</span> {data?.lowest_score ?? 0}
        </p>
        <p>
          <span className="font-medium">Average Accuracy:</span>{" "}
          {data?.average_accuracy_percentage ?? 0}%
        </p>
        <p>
          <span className="font-medium">Basis:</span>{" "}
          {data?.scoring_basis ?? "best_attempt_per_student_snapshot"}
        </p>
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-slate-100 text-slate-700">
            <tr>
              <th className="px-4 py-3">Subject</th>
              <th className="px-4 py-3">Average Score</th>
              <th className="px-4 py-3">Difficulty Index</th>
            </tr>
          </thead>
          <tbody>
            {data && Object.keys(data.subject_wise_average).length > 0 ? (
              Object.keys(data.subject_wise_average)
                .sort()
                .map((subjectCode) => (
                  <tr key={subjectCode}>
                    <td className="border-t px-4 py-3">{subjectCode}</td>
                    <td className="border-t px-4 py-3">
                      {data.subject_wise_average[subjectCode]}
                    </td>
                    <td className="border-t px-4 py-3">
                      {data.subject_difficulty_index[subjectCode] ?? 0}
                    </td>
                  </tr>
                ))
            ) : (
              <tr>
                <td className="border-t px-4 py-4 text-slate-600" colSpan={3}>
                  No subject analytics available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-slate-100 text-slate-700">
            <tr>
              <th className="px-4 py-3">Question ID</th>
              <th className="px-4 py-3">Total Attempted</th>
              <th className="px-4 py-3">Correct %</th>
            </tr>
          </thead>
          <tbody>
            {data?.question_level_stats.length ? (
              data.question_level_stats.map((row) => (
                <tr key={row.question_id}>
                  <td className="border-t px-4 py-3">{row.question_id}</td>
                  <td className="border-t px-4 py-3">{row.total_attempted}</td>
                  <td className="border-t px-4 py-3">{row.correct_percentage}%</td>
                </tr>
              ))
            ) : (
              <tr>
                <td className="border-t px-4 py-4 text-slate-600" colSpan={3}>
                  No question analytics available.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}

export default MocksetAnalyticsPage;
