import { useCallback, useEffect, useState } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import { api, setUnauthorizedHandler } from './api.js';
import Shell from './components/Shell.jsx';
import { useToast } from './components/Toasts.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Home from './pages/Home.jsx';
import History from './pages/History.jsx';
import Stats from './pages/Stats.jsx';
import Settings from './pages/Settings.jsx';
import SystemPage from './pages/SystemPage.jsx';
import Landing from './pages/Landing.jsx';
import { SystemsProvider } from './systemsContext.jsx';

function NotFound() {
  return (
    <div className="panel empty-state">
      <h1>Page not found</h1>
      <p className="muted">The page you opened does not exist.</p>
      <Link to="/" className="btn btn-primary">
        Back to home
      </Link>
    </div>
  );
}

export default function App() {
  const toast = useToast();
  const [session, setSession] = useState(null);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    try {
      setSession(await api.me());
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setSession((s) => (s && s.authenticated ? { ...s, authenticated: false, user: null } : s));
      toast.info('Signed out', 'Your session has ended. Please sign in again.');
    });
  }, [toast]);

  useEffect(() => {
    if (session?.app?.name) document.title = session.app.name;
  }, [session?.app?.name]);

  if (error) {
    return (
      <main className="auth-page">
        <div className="panel auth-card">
          <h1>Cannot reach the server</h1>
          <p className="muted">{error}</p>
          <button className="btn btn-primary" onClick={refresh}>
            Retry
          </button>
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <div className="center-block full">
        <span className="spinner" aria-label="Loading" />
      </div>
    );
  }

  if (session.authEnabled && !session.authenticated) {
    return <Landing appName={session.app.name} onLoggedIn={refresh} />;
  }

  const logout = async () => {
    await api.logout().catch(() => {});
    sessionStorage.clear();
    refresh();
  };

  return (
    <SystemsProvider>
      <Shell appName={session.app.name} user={session.profile?.displayName || session.user} authEnabled={session.authEnabled} onLogout={logout}>
        <Routes>
          <Route path="/" element={<Home user={session.profile?.displayName || session.user} />} />
          <Route path="/settings" element={<Settings session={session} onProfileChange={refresh} onLogout={logout} />} />
          <Route path="/dashboard" element={<Stats />} />
          <Route path="/history" element={<History />} />
          <Route path="/workflows" element={<Dashboard />} />
          <Route path="/systems/:id" element={<SystemPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Shell>
    </SystemsProvider>
  );
}
