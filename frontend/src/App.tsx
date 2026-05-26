import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { usePreferencesStore } from './store/preferencesStore';
import { api } from './api/client';
import { ProtectedRoute } from './components/ProtectedRoute';
import { PublicRoute } from './components/PublicRoute';
import { RegisterPage } from './pages/Register/RegisterPage';
import { LoginPage } from './pages/Login/LoginPage';
import { DashboardLayout } from './pages/Dashboard/DashboardLayout';
import { PreferencesPage } from './pages/Preferences/PreferencesPage';
import { MembersPage } from './pages/Members/MembersPage';

export default function App() {
  const { setUser, setLoading, user } = useAuthStore();
  const { setPreferences, preferences } = usePreferencesStore();

  useEffect(() => {
    api.getMe()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!user) return;
    api.getUserPreferences(user.id).then(setPreferences).catch(() => null);
  }, [user?.id]);

  useEffect(() => {
    const theme = preferences?.theme ?? 'light';
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [preferences?.theme]);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/register"
          element={<PublicRoute><RegisterPage /></PublicRoute>}
        />
        <Route
          path="/login"
          element={<PublicRoute><LoginPage /></PublicRoute>}
        />
        <Route
          path="/"
          element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}
        >
          <Route index element={<Navigate to="/members" replace />} />
          <Route path="preferences" element={<PreferencesPage />} />
          <Route path="members" element={<MembersPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
