import { useState } from 'react';
import { api } from '../api.js';
import LanguageMenu from '../components/LanguageMenu.jsx';
import Logo from '../components/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import HeroBackground from '../components/HeroBackground.jsx';
import { ForgotFlow, RegisterFlow } from '../components/AuthFlows.jsx';

export default function Login({ appName, tagline, onLoggedIn, initialMode = 'signin', onBack }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [needCode, setNeedCode] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState(initialMode); // signin | forgot | register
  const [notice, setNotice] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.login(username, password, needCode ? code : undefined);
      await onLoggedIn();
    } catch (err) {
      if (err.data?.otpRequired) setNeedCode(true);
      setError(err.message);
      setBusy(false);
    }
  };

  // The sign-up and reset flows have their own forms, which cannot sit inside another form.
  const Wrap = mode === 'signin' ? 'form' : 'div';
  const goMode = (m) => {
    setError(null);
    setNotice(null);
    setMode(m);
  };
  return (
    <div className="cg cg-login">
      <div className="cg-bg" aria-hidden="true">
        <HeroBackground src="/videos/education.mp4" />
        <div className="cg-tint login" />
      </div>
      {onBack && (
        <button type="button" className="cg-home-pill" onClick={onBack}>
          <span aria-hidden="true">←</span> Home
        </button>
      )}
      <div className="cg-login-tools">
        <LanguageMenu icon />
        <ThemeToggle />
      </div>
      <main className="cg-auth">
        <Wrap className="panel auth-card cg-auth-card" {...(mode === 'signin' ? { onSubmit: submit } : {})}>
          <div className="cg-auth-brand">
            <Logo size={50} />
            <h1>{appName}</h1>
            <p>{mode === 'register' ? 'Create your citizen account' : mode === 'forgot' ? 'Reset your password' : 'Sign in to your portal'}</p>
          </div>
          {mode !== 'forgot' && (
            <div className="cg-tabs" role="tablist">
              <button type="button" role="tab" aria-selected={mode === 'signin'} className={mode === 'signin' ? 'on' : ''} onClick={() => goMode('signin')}>Sign In</button>
              <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'on' : ''} onClick={() => goMode('register')}>Sign Up</button>
            </div>
          )}
          {mode === 'forgot' && (
            <ForgotFlow
              onBack={() => setMode('signin')}
              onDone={(msg) => {
                setNotice(msg);
                setMode('signin');
              }}
            />
          )}
          {mode === 'register' && <RegisterFlow onBack={() => setMode('signin')} onRegistered={onLoggedIn} />}
          {mode === 'signin' && (
            <>
              {notice && !error && <div className="alert alert-info">{notice}</div>}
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
              {needCode && (
                <div className="field">
                  <label htmlFor="otp">Verification code</label>
                  <input id="otp" inputMode="text" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="6-digit code or recovery code" required autoFocus />
                  <p className="muted small">Open your authenticator app. Lost your phone? Use a recovery code.</p>
                </div>
              )}
              <button className="btn btn-primary btn-block" disabled={busy || !username || !password || (needCode && !code)}>
                {busy && <span className="spinner spinner-xs" aria-hidden="true" />}
                Sign in
              </button>
              <button type="button" className="link-btn cg-forgot" onClick={() => goMode('forgot')}>
                Forgot password?
              </button>
              <p className="cg-alt">
                Don’t have an account?{' '}
                <button type="button" className="link-btn" onClick={() => goMode('register')}>Sign Up</button>
              </p>
            </>
          )}
          {onBack && (
            <div className="cg-back">
              <button type="button" className="link-btn" onClick={onBack}>⌂ Back to Home</button>
            </div>
          )}
        </Wrap>
      </main>
    </div>
  );
}
