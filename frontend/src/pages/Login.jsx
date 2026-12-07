import { useState } from 'react';
import { api } from '../api.js';
import Logo from '../components/Logo.jsx';

/** The sign-in fields. Used inside the landing page (and by the stand-alone Login page). */
export function LoginForm({ onLoggedIn, usernameRef }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.login(username, password);
      await onLoggedIn();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="login-form">
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      <div className="lf-field">
        <label htmlFor="username">Username</label>
        <div className="lf-input">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" /></svg>
          <input id="username" ref={usernameRef} placeholder="Enter your username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </div>
      </div>
      <div className="lf-field">
        <label htmlFor="password">Password</label>
        <div className="lf-input">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="3" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
          <input id="password" type={show ? 'text' : 'password'} placeholder="Enter your password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <button type="button" className="lf-eye" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? 'Hide' : 'Show'}</button>
        </div>
      </div>
      <button className="lf-submit" disabled={busy || !username || !password}>
        {busy ? <span className="spinner spinner-xs" aria-hidden="true" /> : null}
        {busy ? 'Signing in' : 'Sign in'}
        {!busy && <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>}
      </button>
    </form>
  );
}

export default function Login({ appName, onLoggedIn }) {
  return (
    <main className="auth-page">
      <div className="panel auth-card">
        <div className="auth-brand">
          <Logo size={40} />
          <h1>{appName}</h1>
        </div>
        <p className="muted">Sign in to run workflows.</p>
        <LoginForm onLoggedIn={onLoggedIn} />
      </div>
    </main>
  );
}
