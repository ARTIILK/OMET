import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from './pages/LoginPage';
import { BasePage } from './pages/BasePage';
import { TestPage } from './pages/TestPage';
import { VoidPage } from './pages/VoidPage';
import ParxViewer from './pages/ParxViewer';
import { DashboardShell } from './layout/DashboardShell';
import AdminPanel from './pages/AdminPanel';
import { ProtectedRoute } from './core/rbac/ProtectedRoute';
import { ALLOW_MOCK_DATA } from './core/env';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/base" element={<BasePage />} />
        <Route path="/test" element={ALLOW_MOCK_DATA ? <TestPage /> : <Navigate to="/base" replace />} />
        <Route path="/void" element={<VoidPage />} />
        <Route path="/parx" element={ALLOW_MOCK_DATA ? <ParxViewer /> : <Navigate to="/base" replace />} />
        <Route
          path="/dashboard/*"
          element={(
            <ProtectedRoute>
              <DashboardShell />
            </ProtectedRoute>
          )}
        />
        <Route
          path="/admin"
          element={(
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminPanel />
            </ProtectedRoute>
          )}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
