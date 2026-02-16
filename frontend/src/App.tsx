import { useEffect } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { useAuthStore } from "./state/authStore";
import { usePluginStore } from "./state/pluginStore";
import AdminPluginPage from "./pages/AdminPluginPage";
import DashboardPage from "./pages/DashboardPage";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import ProtectedRoute from "./components/ProtectedRoute";
import QuestionManagerPage from "./pages/QuestionManagerPage";
import AttemptPage from "./pages/AttemptPage";
import ResultPage from "./pages/ResultPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import MocksetAnalyticsPage from "./pages/MocksetAnalyticsPage";
import MyAttemptsPage from "./pages/MyAttemptsPage";
import AttemptReviewPage from "./pages/AttemptReviewPage";
import PerformancePage from "./pages/PerformancePage";
import SectionLeaderboardPage from "./pages/SectionLeaderboardPage";
import DifficultyCalibrationPage from "./pages/DifficultyCalibrationPage";
import RoleGuard from "./components/RoleGuard";

function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const fetchPlugins = usePluginStore((state) => state.fetchPlugins);
  const resetPlugins = usePluginStore((state) => state.resetPlugins);

  useEffect(() => {
    if (!isAuthenticated) {
      resetPlugins();
      return;
    }

    void fetchPlugins().catch(() => undefined);
  }, [isAuthenticated, fetchPlugins, resetPlugins]);

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/leaderboard/:mocksetId" element={<LeaderboardPage />} />
        <Route
          path="/leaderboard/:mocksetId/:subject"
          element={<SectionLeaderboardPage />}
        />
        <Route element={<RoleGuard allow={["ADMIN"]} />}>
          <Route path="/admin/plugins" element={<AdminPluginPage />} />
          <Route
            path="/admin/difficulty-calibration"
            element={<DifficultyCalibrationPage />}
          />
        </Route>
        <Route element={<RoleGuard allow={["ADMIN", "STAFF"]} />}>
          <Route path="/questions" element={<QuestionManagerPage />} />
          <Route
            path="/mocksets/:mocksetId/analytics"
            element={<MocksetAnalyticsPage />}
          />
        </Route>
        <Route element={<RoleGuard allow={["STUDENT"]} />}>
          <Route path="/my-attempts" element={<MyAttemptsPage />} />
          <Route path="/my-performance" element={<PerformancePage />} />
          <Route path="/attempt/:mocksetId" element={<AttemptPage />} />
          <Route path="/attempt/:attemptId/review" element={<AttemptReviewPage />} />
          <Route path="/result/:attemptId" element={<ResultPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
