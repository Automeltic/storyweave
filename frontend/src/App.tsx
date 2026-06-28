import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import AppLayout from './components/layout/AppLayout';
import Dashboard from './pages/Dashboard';
import ProjectEditor from './pages/ProjectEditor';
import Storyboard from './pages/Storyboard';
import SceneEditorPage from './pages/SceneEditorPage';
import Preview from './pages/Preview';
import VersionHistory from './pages/VersionHistory';
import Collaborators from './pages/Collaborators';
import Settings from './pages/Settings';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import UserSettings from './pages/UserSettings';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="project/:id" element={<ProjectEditor />}>
          <Route index element={<Storyboard />} />
          <Route path="storyboard" element={<Storyboard />} />
          <Route path="scene/:sceneId" element={<SceneEditorPage />} />
          <Route path="preview" element={<Preview />} />
          <Route path="versions" element={<VersionHistory />} />
          <Route path="collaborators" element={<Collaborators />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="settings" element={<UserSettings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
