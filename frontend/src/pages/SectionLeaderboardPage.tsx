import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";

import { useAuthStore } from "../state/authStore";
import api from "../utils/api";

type RankedAttempt = {
  student_id: number;
  best_attempt_id: number;
  attempt_number: number;
  subject_score: number;
  percentile: number;
  rank: number;
};

type StudentRank = {
  best_attempt_id: number;
  attempt_number: number;
  subject_score: number;
  percentile: number;
  rank: number;
};

type SectionLeaderboardResponse = {
  mockset_id: number;
  subject: string;
  total_participants: number;
  ranked: RankedAttempt[];
  student_rank?: StudentRank;
};

function SectionLeaderboardPage() {
  const { mocksetId, subject } = useParams<{ mocksetId: string; subject: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const [data, setData] = useState<SectionLeaderboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchLeaderboard = async () => {
      if (!mocksetId || !subject) {
        setError("Invalid leaderboard route.");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const response = await api.get<SectionLeaderboardResponse>(
          `jee/mocksets/${mocksetId}/leaderboard/subject/${subject.toUpperCase()}/`
        );
        setData(response.data);
      } catch (requestError: any) {
        if (requestError?.response?.status === 403) {
          setError("You are not allowed to view this sectional leaderboard.");
        } else if (requestError?.response?.status === 404) {
          setError("Mockset or subject not found.");
        } else {
          setError("Unable to load sectional leaderboard.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    void fetchLeaderboard();
  }, [mocksetId, subject]);

  const currentUserRank = useMemo(() => {
    if (!user || !data) {
      return null;
    }

    const inTop = data.ranked.find((row) => row.student_id === user.id);
    if (inTop) {
      return inTop;
    }

    return data.student_rank ?? null;
  }, [data, user]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-16">
        <p className="text-slate-700">Loading sectional leaderboard...</p>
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
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Section Leaderboard</h1>
          <p className="text-sm text-slate-600">
            Mockset #{data?.mockset_id} • Subject {data?.subject} • Participants: {data?.total_participants ?? 0}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate(`/leaderboard/${mocksetId}`)}
          className="rounded-md border border-slate-300 px-4 py-2"
        >
          Back to Overall
        </button>
      </div>

      {currentUserRank ? (
        <div className="mt-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Your Rank: {currentUserRank.rank} • Score: {currentUserRank.subject_score} • Percentile: {currentUserRank.percentile}%
        </div>
      ) : null}

      <div className="mt-6 overflow-hidden rounded-lg border">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-slate-100 text-slate-700">
            <tr>
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Student ID</th>
              <th className="px-4 py-3">Attempt #</th>
              <th className="px-4 py-3">Subject Score</th>
              <th className="px-4 py-3">Percentile</th>
            </tr>
          </thead>
          <tbody>
            {data?.ranked.length ? (
              data.ranked.map((row) => {
                const isCurrentUser = row.student_id === user.id;
                return (
                  <tr key={row.best_attempt_id} className={isCurrentUser ? "bg-blue-50" : "bg-white"}>
                    <td className="border-t px-4 py-3 font-medium">{row.rank}</td>
                    <td className="border-t px-4 py-3">{row.student_id}</td>
                    <td className="border-t px-4 py-3">{row.attempt_number}</td>
                    <td className="border-t px-4 py-3">{row.subject_score}</td>
                    <td className="border-t px-4 py-3">{row.percentile}%</td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td className="border-t px-4 py-4 text-slate-600" colSpan={5}>
                  No submitted attempts yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}

export default SectionLeaderboardPage;
