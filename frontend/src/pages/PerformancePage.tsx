import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";

import { useAuthStore } from "../state/authStore";
import api from "../utils/api";

type PerformanceResponse = {
  total_attempts: number;
  best_score: number;
  average_score: number;
  latest_score: number;
  improvement_trend: "UP" | "DOWN" | "STABLE";
  weakest_subject: string | null;
  strongest_subject: string | null;
};

type AdaptivePracticeResponse = {
  generated_mock_id: number;
  band: string;
  average_percentile: number;
  breakdown: {
    subject_distribution: Record<string, number>;
    difficulty_distribution: Record<string, number>;
  };
};

function PerformancePage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const [data, setData] = useState<PerformanceResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState("");
  const [generateError, setGenerateError] = useState("");

  useEffect(() => {
    const fetchPerformance = async () => {
      setIsLoading(true);
      setError("");

      try {
        const response = await api.get<PerformanceResponse>("jee/my-performance/");
        setData(response.data);
      } catch {
        setError("Unable to load performance data.");
      } finally {
        setIsLoading(false);
      }
    };

    void fetchPerformance();
  }, []);

  const handleGenerateAdaptivePractice = async () => {
    setIsGenerating(true);
    setGenerateError("");

    try {
      const response = await api.post<AdaptivePracticeResponse>("jee/adaptive-practice/");
      navigate(`/attempt/${response.data.generated_mock_id}`);
    } catch (requestError: any) {
      setGenerateError(
        requestError?.response?.data?.detail || "Unable to generate adaptive practice."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const trendSymbol = useMemo(() => {
    if (!data) {
      return "-";
    }
    if (data.improvement_trend === "UP") {
      return "^";
    }
    if (data.improvement_trend === "DOWN") {
      return "v";
    }
    return "->";
  }, [data]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== "STUDENT") {
    return <Navigate to="/dashboard" replace />;
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-16">
        <p className="text-slate-700">Loading performance...</p>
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
        <h1 className="text-2xl font-bold">My Performance</h1>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void handleGenerateAdaptivePractice()}
            disabled={isGenerating}
            className="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-50"
          >
            {isGenerating ? "Generating..." : "Generate Adaptive Practice"}
          </button>
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="rounded-md border border-slate-300 px-4 py-2"
          >
            Back
          </button>
        </div>
      </div>

      {generateError ? <p className="mb-4 text-sm text-red-600">{generateError}</p> : null}

      <div className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
        <p>
          <span className="font-medium">Total Attempts:</span> {data?.total_attempts ?? 0}
        </p>
        <p>
          <span className="font-medium">Best Score:</span> {data?.best_score ?? 0}
        </p>
        <p>
          <span className="font-medium">Average Score:</span> {data?.average_score ?? 0}
        </p>
        <p>
          <span className="font-medium">Latest Score:</span> {data?.latest_score ?? 0}
        </p>
        <p>
          <span className="font-medium">Trend:</span> {trendSymbol} {data?.improvement_trend ?? "STABLE"}
        </p>
        <p>
          <span className="font-medium">Weakest Subject:</span> {data?.weakest_subject ?? "-"}
        </p>
        <p>
          <span className="font-medium">Strongest Subject:</span> {data?.strongest_subject ?? "-"}
        </p>
      </div>
    </main>
  );
}

export default PerformancePage;
