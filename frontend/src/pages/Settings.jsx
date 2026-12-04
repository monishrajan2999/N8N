import { useState } from 'react';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import { useToast } from '../components/Toasts.jsx';

function ProfileForm({ profile, username, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ displayName: profile?.displayName ?? '', email: profile?.email ?? '', jobTitle: profile?.jobTitle ?? '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.updateProfile(form);
      await onSaved();
      toast.success?.('Profile saved', 'Your details were updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel settings-card" onSubmit={submit}>
      <div className="panel-head">
        <div>
          <h2>Profile</h2>
          <p className="muted small">How you appear in the app.</p>
        </div>
      </div>
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      <div className="field">
        <label htmlFor="p-username">Username</label>
        <input id="p-username" value={username} disabled />
      </div>
      <div className="field">
        <label htmlFor="p-name">Display name</label>
        <input id="p-name" value={form.displayName} onChange={set('displayName')} maxLength={80} placeholder="Your name" autoComplete="name" />
      </div>
      <div className="field">
        <label htmlFor="p-email">Email</label>
        <input id="p-email" type="email" value={form.email} onChange={set('email')} maxLength={120} placeholder="you@example.com" autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="p-title">Job title</label>
        <input id="p-title" value={form.jobTitle} onChange={set('jobTitle')} maxLength={80} placeholder="e.g. Hospital administrator" autoComplete="organization-title" />
      </div>
      <div className="settings-actions">
        <button className="btn btn-primary" disabled={busy}>
          {busy && <span className="spinner spinner-xs" aria-hidden="true" />}
          Save profile
        </button>
      </div>
    </form>
  );
}

function PasswordForm() {
  const toast = useToast();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError(null);
    if (form.next !== form.confirm) return setError('The new passwords do not match.');
    setBusy(true);
    try {
      await api.changePassword(form.current, form.next);
      setForm({ current: '', next: '', confirm: '' });
      toast.success?.('Password changed', 'Use the new password next time you sign in.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="panel settings-card" onSubmit={submit}>
      <div className="panel-head">
        <div>
          <h2>Password</h2>
          <p className="muted small">At least 5 characters. Longer is safer.</p>
        </div>
      </div>
      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      <div className="field">
        <label htmlFor="pw-current">Current password</label>
        <input id="pw-current" type="password" autoComplete="current-password" value={form.current} onChange={set('current')} required />
      </div>
      <div className="field">
        <label htmlFor="pw-new">New password</label>
        <input id="pw-new" type="password" autoComplete="new-password" value={form.next} onChange={set('next')} minLength={5} required />
      </div>
      <div className="field">
        <label htmlFor="pw-confirm">Confirm new password</label>
        <input id="pw-confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} required />
      </div>
      <div className="settings-actions">
        <button className="btn btn-primary" disabled={busy || !form.current || !form.next || !form.confirm}>
          {busy && <span className="spinner spinner-xs" aria-hidden="true" />}
          Change password
        </button>
      </div>
    </form>
  );
}

export default function Settings({ session, onProfileChange, onLogout }) {
  const profile = session.profile;
  const canEdit = session.authEnabled && Boolean(profile);
  const name = profile?.displayName || session.user || 'Guest';

  return (
    <div className="page settings">
      <header className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="muted">Manage your profile and your session.</p>
        </div>
      </header>

      <section className="panel settings-me">
        <span className="avatar avatar-lg" aria-hidden="true">
          {name.slice(0, 1).toUpperCase()}
        </span>
        <div className="settings-me-text">
          <strong>{name}</strong>
          <span className="muted small">
            {profile?.jobTitle || 'Signed in'}
            {profile?.email ? ` · ${profile.email}` : ''}
          </span>
        </div>
        {session.authEnabled && (
          <button className="btn btn-ghost" onClick={onLogout}>
            <Icon name="logout" size={16} /> Sign out
          </button>
        )}
      </section>

      {canEdit ? (
        <div className="settings-grid">
          <ProfileForm key={profile.username} profile={profile} username={profile.username} onSaved={onProfileChange} />
          <PasswordForm />
        </div>
      ) : (
        <div className="panel empty-state">
          <h2>Profile editing is not available</h2>
          <p className="muted">Sign in with a username and password to edit your profile.</p>
        </div>
      )}
    </div>
  );
}
