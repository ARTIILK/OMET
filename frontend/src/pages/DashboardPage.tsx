import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuthStore } from "../state/authStore";
import { usePluginStore } from "../state/pluginStore";
import api from "../utils/api";

type MockSet = {
  id: number;
  name: string;
  duration_minutes: number;
  max_attempts: number | null;
  is_published: boolean;
  is_adaptive: boolean;
};

type MyAttempt = {
  attempt_id: number;
  attempt_number: number;
  mockset_id: number;
  total_score: number;
  is_submitted: boolean;
};

function DashboardPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const activePlugins = usePluginStore((state) => state.activePlugins);
  const [mocksets, setMocksets] = useState<MockSet[]>([]);
  const [attemptsByMockset, setAttemptsByMockset] = useState<Record<number, MyAttempt[]>>({});
  const [mocksetLoading, setMocksetLoading] = useState(false);
  const [mocksetError, setMocksetError] = useState("");

  useEffect(() => {
    const fetchMocksets = async () => {
      if (!user) {
        setMocksets([]);
        return;
      }

      setMocksetLoading(true);
      setMocksetError("");

      try {
        const mocksetPromise = api.get<MockSet[]>("jee/mocksets/");

        if (user.role === "STUDENT") {
          const attemptsPromise = api.get<MyAttempt[]>("jee/my-attempts/");
          const [mocksetResponse, attemptsResponse] = await Promise.all([
            mocksetPromise,
            attemptsPromise,
          ]);

          setMocksets(mocksetResponse.data);
          const nextAttemptsByMockset: Record<number, MyAttempt[]> = {};
          for (const attempt of attemptsResponse.data) {
            if (!nextAttemptsByMockset[attempt.mockset_id]) {
              nextAttemptsByMockset[attempt.mockset_id] = [];
            }
            nextAttemptsByMockset[attempt.mockset_id].push(attempt);
          }
          setAttemptsByMockset(nextAttemptsByMockset);
        } else {
          const mocksetResponse = await mocksetPromise;
          setMocksets(mocksetResponse.data);
          setAttemptsByMockset({});
        }
      } catch {
        setMocksetError("Unable to load published mock sets.");
      } finally {
        setMocksetLoading(false);
      }
    };

    void fetchMocksets();
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-bold">Dashboard</h1>
      <p className="mt-4 text-slate-700">
        Logged in as <span className="font-medium">{user?.email || "unknown user"}</span>
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        {user?.role === "ADMIN" ? (
          <button
            type="button"
            onClick={() => navigate("/admin/plugins")}
            className="rounded-md border border-slate-300 px-4 py-2 text-slate-800"
          >
            Manage Plugins
          </button>
        ) : null}
        {user?.role === "ADMIN" ? (
          <button
            type="button"
            onClick={() => navigate("/admin/difficulty-calibration")}
            className="rounded-md border border-slate-300 px-4 py-2 text-slate-800"
          >
            Difficulty Calibration
          </button>
        ) : null}
        {user?.role === "ADMIN" || user?.role === "STAFF" ? (
          <button
            type="button"
            onClick={() => navigate("/questions")}
            className="rounded-md border border-slate-300 px-4 py-2 text-slate-800"
          >
            Manage Questions
          </button>
        ) : null}
        {user?.role === "STUDENT" ? (
          <button
            type="button"
            onClick={() => navigate("/my-attempts")}
            className="rounded-md border border-slate-300 px-4 py-2 text-slate-800"
          >
            My Attempts
          </button>
        ) : null}
        {user?.role === "STUDENT" ? (
          <button
            type="button"
            onClick={() => navigate("/my-performance")}
            className="rounded-md border border-slate-300 px-4 py-2 text-slate-800"
          >
            My Performance
          </button>
        ) : null}
      </div>
      <section className="mt-8">
        <h2 className="text-xl font-semibold">Active Plugins</h2>
        {activePlugins.length === 0 ? (
          <p className="mt-3 text-slate-600">No plugins active right now.</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {activePlugins.map((plugin) => (
              <article key={plugin.slug} className="rounded-lg border p-4">
                <h3 className="text-base font-semibold">{plugin.name}</h3>
                <p className="text-sm text-slate-600">
                  {plugin.slug} • v{plugin.version}
                </p>
                <p className="mt-2 text-sm text-slate-700">
                  {plugin.description || "No description."}
                </p>
              </article>
            ))}
          </div>
        )}
      </section>
      <section className="mt-8">
        <h2 className="text-xl font-semibold">
          {user?.role === "STUDENT" ? "Published Mock Sets" : "Mock Sets"}
        </h2>
        {mocksetLoading ? <p className="mt-3 text-slate-600">Loading mock sets...</p> : null}
        {mocksetError ? <p className="mt-3 text-red-600">{mocksetError}</p> : null}
        {!mocksetLoading && !mocksetError && mocksets.length === 0 ? (
          <p className="mt-3 text-slate-600">No mock sets available.</p>
        ) : null}
        <div className="mt-4 grid gap-3">
          {mocksets.map((mockset) => (
            <article key={mockset.id} className="rounded-lg border p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold">{mockset.name}</h3>
                  <p className="text-sm text-slate-600">
                    Duration: {mockset.duration_minutes} minutes
                  </p>
                  {user?.role !== "STUDENT" ? (
                    <p className="text-sm text-slate-600">
                      Published: {mockset.is_published ? "Yes" : "No"}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/leaderboard/${mockset.id}`)}
                    className="rounded-md border border-slate-300 px-4 py-2 text-sm"
                  >
                    Leaderboard
                  </button>
                  {user?.role === "STUDENT" ? (
                    <>
                      {(() => {
                        const attempts = attemptsByMockset[mockset.id] ?? [];
                        const submittedAttempts = attempts
                          .filter((attempt) => attempt.is_submitted)
                          .sort((a, b) => a.attempt_number - b.attempt_number);
                        const activeAttempt = attempts.find((attempt) => !attempt.is_submitted);
                        const maxAttempts = mockset.max_attempts;
                        const reachedLimit =
                          maxAttempts !== null && attempts.length >= maxAttempts && !activeAttempt;

                        return (
                          <div className="flex flex-col items-end gap-2">
                            {submittedAttempts.length > 0 ? (
                              <div className="text-right text-xs text-slate-600">
                                {submittedAttempts.map((attempt) => (
                                  <p key={attempt.attempt_id}>
                                    Attempt #{attempt.attempt_number} - Score {attempt.total_score}
                                  </p>
                                ))}
                              </div>
                            ) : null}
                            <button
                              type="button"
                              onClick={() => navigate(`/attempt/${mockset.id}`)}
                              disabled={reachedLimit}
                              className="rounded-md bg-slate-900 px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {activeAttempt ? "Resume Active Attempt" : "Start New Attempt"}
                            </button>
                            {maxAttempts !== null ? (
                              <p className="text-xs text-slate-500">
                                Attempts used: {attempts.length}/{maxAttempts}
                              </p>
                            ) : null}
                          </div>
                        );
                      })()}
                    </>
                  ) : null}
                  {user?.role === "ADMIN" || user?.role === "STAFF" ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/mocksets/${mockset.id}/analytics`)}
                      className="rounded-md bg-slate-900 px-4 py-2 text-sm text-white"
                    >
                      Analytics
                    </button>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
      <button
        type="button"
        onClick={handleLogout}
        className="mt-6 rounded-md bg-slate-900 px-4 py-2 text-white"
      >
        Logout
      </button>
    </main>
  );
}

export default DashboardPage;
