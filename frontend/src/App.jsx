import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { api, setUnauthorizedHandler } from './api.js';
import { applySettings, loadSettings } from './settings.js';
import Shell from './components/Shell.jsx';
import { useToast } from './components/Toasts.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Department from './pages/Department.jsx';
import LiveDashboard from './pages/LiveDashboard.jsx';
import Account from './pages/Account.jsx';
import Help from './pages/Help.jsx';
import History from './pages/History.jsx';
import SystemPage from './pages/SystemPage.jsx';
import Login from './pages/Login.jsx';
import Landing from './pages/Landing.jsx';
import Settings from './pages/Settings.jsx';
import { SystemsProvider } from './systemsContext.jsx';

function NotFound() {
  return (
    <div className="panel empty-state">
      <h1>Page not found</h1>
      <p className="muted">The page you opened does not exist.</p>
      <Link to="/" className="btn btn-primary">
        Back to overview
      </Link>
    </div>
  );
}

export default function App() {
  const toast = useToast();
  const navigate = useNavigate();
  const [session, setSession] = useState(null);
  const [error, setError] = useState(null);
  const [guest, setGuest] = useState({ view: 'landing', mode: 'signin' }); // before sign-in: landing page or the sign-in card

  const refresh = useCallback(async () => {
    try {
      const me = await api.me();
      if (me?.app?.theme) document.documentElement.dataset.brand = me.app.theme;
      else delete document.documentElement.dataset.brand;
      setSession(me);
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

  const inApp = !!session && !(session.authEnabled && !session.authenticated);
  useEffect(() => {
    document.documentElement.dataset.scope = inApp ? 'app' : 'public';
    applySettings();
  }, [inApp]);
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
    if (guest.view === 'landing') {
      return (
        <Landing
          appName={session.app.name}
          tagline={session.app.tagline}
          onSignIn={() => setGuest({ view: 'login', mode: 'signin' })}
          onSignUp={() => setGuest({ view: 'login', mode: 'register' })}
        />
      );
    }
    return <Login appName={session.app.name} tagline={session.app.tagline} onLoggedIn={async () => { navigate('/dashboard', { replace: true }); await refresh(); }} initialMode={guest.mode} onBack={() => setGuest({ view: 'landing', mode: 'signin' })} />;
  }

  const logout = async () => {
    await api.logout().catch(() => {});
    sessionStorage.clear();
    setGuest({ view: 'landing', mode: 'signin' });
    refresh();
  };

  return (
    <SystemsProvider>
      <Shell appName={session.app.name} app={session.app} user={session.user} displayName={session.profile?.displayName} profile={session.profile} authEnabled={session.authEnabled} onLogout={logout}>
        <Routes>
          <Route path="/" element={<Navigate to={'/' + (loadSettings().startPage || 'dashboard')} replace />} />
          <Route path="/dashboard" element={<LiveDashboard name={session.profile?.displayName || session.user} profile={session.profile} />} />
          <Route path="/history" element={<History />} />
          <Route path="/help" element={<Help app={session.app} />} />
          <Route path="/account" element={<Account onLogout={logout} onProfile={refresh} />} />
          <Route path="/departments/:id" element={<Department />} />
          <Route path="/settings" element={<Settings app={session.app} user={session.user} authEnabled={session.authEnabled} onLogout={logout} />} />
          <Route path="/systems/:id" element={<SystemPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Shell>
    </SystemsProvider>
  );
}
