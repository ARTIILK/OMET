import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";

import { useAuthStore } from "../state/authStore";
import api from "../utils/api";

type RankedAttempt = {
  student_id: number;
  best_attempt_id: number;
  attempt_number: number;
  best_score: number;
  percentile: number;
  rank: number;
};

type StudentRank = {
  best_attempt_id: number;
  attempt_number: number;
  best_score: number;
  percentile: number;
  rank: number;
};

type LeaderboardResponse = {
  mockset_id: number;
  total_participants: number;
  ranked: RankedAttempt[];
  student_rank?: StudentRank;
};

function LeaderboardPage() {
  const { mocksetId } = useParams<{ mocksetId: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchLeaderboard = async () => {
      if (!mocksetId) {
        setError("Invalid mockset ID.");
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError("");

      try {
        const response = await api.get<LeaderboardResponse>(
          `jee/mocksets/${mocksetId}/leaderboard/`
        );
        setData(response.data);
      } catch (requestError: any) {
        if (requestError?.response?.status === 403) {
          setError("You are not allowed to view this leaderboard.");
        } else {
          setError("Unable to load leaderboard.");
        }
      } finally {
        setIsLoading(false);
      }
    };

    void fetchLeaderboard();
  }, [mocksetId]);

  const currentUserRank = useMemo(() => {
    if (!user || !data) {
      return null;
    }

    const inTop = data.ranked.find((row) => row.student_id === user.id);
    if (inTop) {
      return {
        rank: inTop.rank,
        bestScore: inTop.best_score,
        attemptNumber: inTop.attempt_number,
        percentile: inTop.percentile,
      };
    }

    if (data.student_rank) {
      return {
        rank: data.student_rank.rank,
        bestScore: data.student_rank.best_score,
        attemptNumber: data.student_rank.attempt_number,
        percentile: data.student_rank.percentile,
      };
    }

    return null;
  }, [data, user]);

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-4xl px-6 py-16">
        <p className="text-slate-700">Loading leaderboard...</p>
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
          <h1 className="text-2xl font-bold">Leaderboard</h1>
          <p className="text-sm text-slate-600">
            Mockset #{data?.mockset_id} • Participants: {data?.total_participants ?? 0}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="rounded-md border border-slate-300 px-4 py-2"
        >
          Back
        </button>
      </div>

      {currentUserRank ? (
        <div className="mt-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Your Rank: {currentUserRank.rank} • Best Score: {currentUserRank.bestScore} • Attempt #
          {currentUserRank.attemptNumber} • Percentile: {currentUserRank.percentile}%
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {["PHY", "CHEM", "MATH"].map((subjectCode) => (
          <button
            key={subjectCode}
            type="button"
            onClick={() => navigate(`/leaderboard/${mocksetId}/${subjectCode}`)}
            className="rounded-md border border-slate-300 px-3 py-1 text-sm"
          >
            {subjectCode} Section
          </button>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-slate-100 text-slate-700">
            <tr>
              <th className="px-4 py-3">Rank</th>
              <th className="px-4 py-3">Student ID</th>
              <th className="px-4 py-3">Best Attempt</th>
              <th className="px-4 py-3">Best Score</th>
              <th className="px-4 py-3">Percentile</th>
            </tr>
          </thead>
          <tbody>
            {data?.ranked.length ? (
              data.ranked.map((row) => {
                const isCurrentUser = row.student_id === user.id;
                return (
                  <tr
                    key={row.best_attempt_id}
                    className={isCurrentUser ? "bg-blue-50" : "bg-white"}
                  >
                    <td className="border-t px-4 py-3 font-medium">{row.rank}</td>
                    <td className="border-t px-4 py-3">{row.student_id}</td>
                    <td className="border-t px-4 py-3">#{row.attempt_number}</td>
                    <td className="border-t px-4 py-3">{row.best_score}</td>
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

export default LeaderboardPage;
