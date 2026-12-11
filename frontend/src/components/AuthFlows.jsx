import { useState } from 'react';
import { api } from '../api.js';

function Field({ id, label, error, hint, ...props }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={Boolean(error)} {...props} />
      {error ? <p className="field-error">{error}</p> : hint ? <p className="muted small">{hint}</p> : null}
    </div>
  );
}

function Notice({ error, info }) {
  return (
    <>
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {info && !error && <div className="alert alert-info">{info}</div>}
    </>
  );
}

const Back = ({ onBack }) => (
  <button type="button" className="link-btn" onClick={onBack}>
    ← Back to sign in
  </button>
);

/** Forgot password: 1 ask for username/email, 2 enter the emailed code, 3 choose a new password. */
export function ForgotFlow({ onBack, onDone }) {
  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [token, setToken] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = (fn) => async (e) => {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const send = run(async () => {
    const r = await api.forgotStart(identifier);
    setInfo(r.message);
    setStep(2);
  });
  const verify = run(async () => {
    const r = await api.forgotVerify(identifier, code);
    setToken(r.resetToken);
    setInfo(null);
    setStep(3);
  });
  const reset = run(async () => {
    if (pw !== pw2) throw new Error('The two passwords do not match.');
    await api.forgotReset(token, pw);
    onDone('Password changed. Sign in with your new password.');
  });

  return (
    <>
      <h2 className="auth-title">Forgot password</h2>
      <Notice error={error} info={info} />
      {step === 1 && (
        <form onSubmit={send}>
          <p className="muted">Enter your username or the email you registered with. We will email you a 6-digit code.</p>
          <Field id="fp-id" label="Username or email" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoFocus required />
          <button className="btn btn-primary btn-block" disabled={busy || !identifier.trim()}>
            {busy && <span className="spinner spinner-xs" aria-hidden="true" />}Send code
          </button>
        </form>
      )}
      {step === 2 && (
        <form onSubmit={verify}>
          <Field id="fp-code" label="6-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus required />
          <button className="btn btn-primary btn-block" disabled={busy || code.length !== 6}>
            {busy && <span className="spinner spinner-xs" aria-hidden="true" />}Verify code
          </button>
          <button type="button" className="link-btn" onClick={send} disabled={busy}>
            Send a new code
          </button>
        </form>
      )}
      {step === 3 && (
        <form onSubmit={reset}>
          <p className="muted">Code accepted. Choose a new password.</p>
          <Field id="fp-pw" label="New password" type="password" autoComplete="new-password" hint="At least 8 characters." value={pw} onChange={(e) => setPw(e.target.value)} autoFocus required />
          <Field id="fp-pw2" label="Confirm new password" type="password" autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required />
          <button className="btn btn-primary btn-block" disabled={busy || pw.length < 8 || !pw2}>
            {busy && <span className="spinner spinner-xs" aria-hidden="true" />}Change password
          </button>
        </form>
      )}
      <Back onBack={onBack} />
    </>
  );
}

/** Sign up: 1 details, 2 enter the emailed code, which creates the account and signs in. */
export function RegisterFlow({ onBack, onRegistered }) {
  const [step, setStep] = useState(1);
  const [f, setF] = useState({ username: '', email: '', phone: '', password: '', confirm: '' });
  const [code, setCode] = useState('');
  const [errors, setErrors] = useState({});
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => {
    setF((p) => ({ ...p, [k]: e.target.value }));
    setErrors(({ [k]: _, ...rest }) => rest);
  };

  const start = async (e) => {
    e?.preventDefault();
    setError(null);
    if (f.password !== f.confirm) {
      setErrors({ confirm: 'The two passwords do not match.' });
      return;
    }
    setBusy(true);
    try {
      const r = await api.registerStart({ username: f.username, email: f.email, phone: f.phone, password: f.password });
      setInfo(r.message);
      setStep(2);
    } catch (err) {
      setErrors(err.data?.fieldErrors ?? {});
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };
  const verify = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.registerVerify(f.email, code);
      await onRegistered();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <>
      <h2 className="auth-title">Create your account</h2>
      <Notice error={error} info={info} />
      {step === 1 && (
        <form onSubmit={start}>
          <Field id="rg-user" label="Username" value={f.username} onChange={set('username')} error={errors.username} autoComplete="username" autoFocus required />
          <Field id="rg-email" label="Email" type="email" value={f.email} onChange={set('email')} error={errors.email} autoComplete="email" hint="We email a code to confirm it." required />
          <Field id="rg-phone" label="Phone number" type="tel" value={f.phone} onChange={set('phone')} error={errors.phone} autoComplete="tel" placeholder="+91 98765 43210" required />
          <Field id="rg-pw" label="Set password" type="password" value={f.password} onChange={set('password')} error={errors.password} autoComplete="new-password" hint="At least 8 characters." required />
          <Field id="rg-pw2" label="Confirm password" type="password" value={f.confirm} onChange={set('confirm')} error={errors.confirm} autoComplete="new-password" required />
          <button className="btn btn-primary btn-block" disabled={busy || !f.username || !f.email || !f.phone || f.password.length < 8}>
            {busy && <span className="spinner spinner-xs" aria-hidden="true" />}Send verification code
          </button>
        </form>
      )}
      {step === 2 && (
        <form onSubmit={verify}>
          <Field id="rg-code" label="6-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} autoFocus required />
          <button className="btn btn-primary btn-block" disabled={busy || code.length !== 6}>
            {busy && <span className="spinner spinner-xs" aria-hidden="true" />}Verify and create account
          </button>
          <button type="button" className="link-btn" onClick={start} disabled={busy}>
            Send a new code
          </button>
          <button type="button" className="link-btn" onClick={() => setStep(1)}>
            Change my details
          </button>
        </form>
      )}
      <Back onBack={onBack} />
    </>
  );
}
