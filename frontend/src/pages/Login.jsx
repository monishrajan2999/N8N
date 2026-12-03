import { useState } from 'react';
import { api } from '../api.js';
import Logo from '../components/Logo.jsx';

export default function Login({ appName, onLoggedIn }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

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
    <main className="auth-page">
      <form className="panel auth-card" onSubmit={submit}>
        <div className="auth-brand">
          <Logo size={40} />
          <h1>{appName}</h1>
        </div>
        <p className="muted">Sign in to run workflows.</p>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}
        <div className="field">
          <label htmlFor="username">Username</label>
          <input id="username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        <button className="btn btn-primary btn-block" disabled={busy || !username || !password}>
          {busy && <span className="spinner spinner-xs" aria-hidden="true" />}
          Sign in
        </button>
      </form>
    </main>
  );
}
