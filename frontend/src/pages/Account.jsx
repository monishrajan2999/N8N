import { useEffect, useState } from 'react';
import { api } from '../api.js';
import Avatar from '../components/Avatar.jsx';
import Icon from '../components/Icon.jsx';
import { useToast } from '../components/Toasts.jsx';

function strength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4);
}
const LEVELS = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];

function Field({ label, id, children, hint }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="muted small">{hint}</p>}
    </div>
  );
}

/** Centre-crops the picture to a square and shrinks it to 256 px JPEG, which also drops camera metadata. */
function toSquareJpeg(file, px = 256) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const c = document.createElement('canvas');
      c.width = c.height = px;
      c.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, px, px);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That file is not a picture the browser can open.'));
    };
    img.src = url;
  });
}

function Picture({ account, onSaved }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const upload = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return toast.error('Not a picture', 'Choose a JPEG, PNG or WebP image.');
    setBusy(true);
    try {
      onSaved((await api.uploadAvatar(await toSquareJpeg(file))).account);
      toast.success('Picture updated', 'Your photo now shows next to your name.');
    } catch (err) {
      toast.error('Could not update the picture', err.message);
    } finally {
      setBusy(false);
    }
  };
  const pick = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    upload(file);
  };
  const remove = async () => {
    setBusy(true);
    try {
      onSaved((await api.removeAvatar()).account);
    } catch (err) {
      toast.error('Could not remove it', err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section
      className={`panel pic-panel${over ? ' drop' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); upload(e.dataTransfer.files?.[0]); }}
    >
      <h2>Profile picture</h2>
      <div className="pic-row">
        <Avatar user={account.username} name={account.displayName} profile={account} size={96} />
        <div>
          <p className="muted">A photo makes it easy to see who is signed in. It is cropped to a square and kept on this server. You can also drag a picture onto this card.</p>
          <div className="row-gap">
            <label className={`btn btn-primary${busy ? ' disabled' : ''}`}>
              {busy && <span className="spinner spinner-xs" aria-hidden="true" />} {account.hasAvatar ? 'Change photo' : 'Upload photo'}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} disabled={busy} hidden />
            </label>
            {account.hasAvatar && (
              <button type="button" className="btn btn-ghost" onClick={remove} disabled={busy}>
                Remove
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function Profile({ account, onSaved }) {
  const toast = useToast();
  const [f, setF] = useState({ displayName: account.displayName, email: account.email, jobTitle: account.jobTitle });
  const [busy, setBusy] = useState(false);
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      onSaved((await api.updateAccount(f)).account);
      toast.success('Profile saved', 'Your details were updated.');
    } catch (err) {
      toast.error('Could not save', err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="panel" onSubmit={save}>
      <h2>Profile</h2>
      <Field label="Username" id="acc-user" hint="Your sign-in name. It can only be changed by the administrator.">
        <input id="acc-user" value={account.username} disabled />
      </Field>
      <Field label="Display name" id="acc-name">
        <input id="acc-name" value={f.displayName} maxLength={80} onChange={(e) => setF({ ...f, displayName: e.target.value })} placeholder="e.g. Kavin" />
      </Field>
      <Field label="Email" id="acc-email">
        <input id="acc-email" type="email" value={f.email} maxLength={200} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="you@example.com" />
      </Field>
      <Field label="Job title" id="acc-title">
        <input id="acc-title" value={f.jobTitle} maxLength={80} onChange={(e) => setF({ ...f, jobTitle: e.target.value })} placeholder="e.g. Exam officer" />
      </Field>
      <button className="btn btn-primary" disabled={busy}>
        {busy && <span className="spinner spinner-xs" aria-hidden="true" />} Save profile
      </button>
    </form>
  );
}

function Password({ account, onSaved }) {
  const toast = useToast();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const s = strength(next);
  const mismatch = again && again !== next;
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      onSaved((await api.changePassword(cur, next)).account);
      setCur('');
      setNext('');
      setAgain('');
      toast.success('Password changed', 'Your other devices were signed out.');
    } catch (err) {
      toast.error('Password not changed', err.message);
    } finally {
      setBusy(false);
    }
  };
  const type = show ? 'text' : 'password';
  return (
    <form className="panel" onSubmit={submit}>
      <h2>Change password</h2>
      <p className="muted small">
        {account.passwordChangedAt ? `Last changed ${new Date(account.passwordChangedAt).toLocaleString()}.` : 'Never changed here. You are using the password the administrator set.'}
      </p>
      <Field label="Current password" id="pw-cur">
        <input id="pw-cur" type={type} value={cur} autoComplete="current-password" onChange={(e) => setCur(e.target.value)} required />
      </Field>
      <Field label="New password" id="pw-new" hint="At least 8 characters. Longer is better; mix letters, numbers and symbols.">
        <input id="pw-new" type={type} value={next} autoComplete="new-password" onChange={(e) => setNext(e.target.value)} required minLength={8} />
        {next && (
          <div className="meter" aria-live="polite">
            <span className={`meter-bar s${s}`} style={{ width: `${(s + 1) * 20}%` }} />
            <span className="small muted">{LEVELS[s]}</span>
          </div>
        )}
      </Field>
      <Field label="Repeat new password" id="pw-again">
        <input id="pw-again" type={type} value={again} autoComplete="new-password" onChange={(e) => setAgain(e.target.value)} required />
        {mismatch && <p className="small" style={{ color: 'var(--err)' }}>The passwords do not match.</p>}
      </Field>
      <label className="check">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords
      </label>
      <button className="btn btn-primary" disabled={busy || !cur || next.length < 8 || next !== again}>
        {busy && <span className="spinner spinner-xs" aria-hidden="true" />} Change password
      </button>
    </form>
  );
}

function RecoveryCodes({ codes, onDone }) {
  const text = codes.join('\n');
  const download = () => {
    const url = URL.createObjectURL(new Blob([`Recovery codes\n\n${text}\n\nEach code works once.\n`], { type: 'text/plain' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'recovery-codes.txt' });
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div>
      <div className="alert alert-warn">
        <Icon name="alert" /> Save these recovery codes now. They are shown only once. Each works one time if you lose your phone.
      </div>
      <ul className="codes">
        {codes.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
      <div className="row-gap">
        <button className="btn" onClick={() => navigator.clipboard?.writeText(text)}>
          Copy
        </button>
        <button className="btn" onClick={download}>
          Download
        </button>
        <button className="btn btn-primary" onClick={onDone}>
          I have saved them
        </button>
      </div>
    </div>
  );
}

function TwoStep({ account, onSaved }) {
  const toast = useToast();
  const [setup, setSetup] = useState(null);
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState(null);
  const [pw, setPw] = useState('');
  const [disabling, setDisabling] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      toast.error('Two-step verification', err.message);
    } finally {
      setBusy(false);
    }
  };
  const start = () => run(async () => setSetup(await api.setup2fa()));
  const verify = (e) => {
    e.preventDefault();
    run(async () => {
      const d = await api.enable2fa(code);
      onSaved(d.account);
      setCodes(d.recoveryCodes);
      setSetup(null);
      setCode('');
    });
  };
  const turnOff = (e) => {
    e.preventDefault();
    run(async () => {
      onSaved((await api.disable2fa(pw)).account);
      setPw('');
      setDisabling(false);
      toast.info('Two-step verification is off', 'Sign-in now needs only your password.');
    });
  };

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Two-step verification (OTP)</h2>
        <span className={`pill ${account.totpEnabled ? 'pill-ok' : ''}`}>{account.totpEnabled ? 'On' : 'Off'}</span>
      </div>
      <p className="muted small">
        After your password, sign-in asks for a 6-digit code from an authenticator app (Google Authenticator, Microsoft Authenticator, Authy, 1Password). A stolen password alone is then not enough.
      </p>

      {codes ? (
        <RecoveryCodes codes={codes} onDone={() => setCodes(null)} />
      ) : account.totpEnabled ? (
        <>
          <p className="small">
            <Icon name="check" size={14} /> Recovery codes left: <strong>{account.recoveryCodesLeft}</strong>
          </p>
          {disabling ? (
            <form onSubmit={turnOff} className="inline-form">
              <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Confirm with your password" autoComplete="current-password" required />
              <button className="btn btn-danger" disabled={busy || !pw}>
                Turn off
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setDisabling(false)}>
                Cancel
              </button>
            </form>
          ) : (
            <button className="btn" onClick={() => setDisabling(true)}>
              Turn off two-step verification
            </button>
          )}
        </>
      ) : setup ? (
        <form onSubmit={verify} className="twofa-setup">
          <ol className="help-steps">
            <li>Open your authenticator app and add an account by scanning this code.</li>
            <li>Type the 6-digit code the app shows, then press Verify and turn on.</li>
          </ol>
          <div className="twofa-grid">
            {setup.qr ? <img src={setup.qr} alt="QR code to scan with your authenticator app" width="180" height="180" /> : <p className="muted small">QR code unavailable. Use the key.</p>}
            <div>
              <p className="muted small">Cannot scan? Enter this key in the app:</p>
              <code className="secret">{setup.secret.match(/.{1,4}/g).join(' ')}</code>
              <Field label="6-digit code" id="otp-code">
                <input id="otp-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} value={code} onChange={(e) => setCode(e.target.value)} placeholder="123456" required autoFocus />
              </Field>
              <div className="row-gap">
                <button className="btn btn-primary" disabled={busy || code.replace(/\s/g, '').length !== 6}>
                  Verify and turn on
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setSetup(null)}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <button className="btn btn-primary" onClick={start} disabled={busy}>
          Set up two-step verification
        </button>
      )}
    </section>
  );
}

function Sessions({ account, onLogout }) {
  const toast = useToast();
  const out = async () => {
    try {
      await api.signoutAll();
      toast.info('Signed out everywhere', 'Every device, including this one, was signed out.');
      onLogout(true);
    } catch (err) {
      toast.error('Could not sign out', err.message);
    }
  };
  return (
    <section className="panel">
      <h2>Sessions</h2>
      <p className="muted small">You stay signed in for up to {account.sessionHours} hours on each device. If you lost a device or shared your login, end every session at once.</p>
      <div className="row-gap">
        <button className="btn" onClick={() => onLogout(false)}>
          <Icon name="logout" size={16} /> Sign out
        </button>
        <button className="btn btn-danger" onClick={out}>
          Sign out of all devices
        </button>
      </div>
    </section>
  );
}

const initials = (n) => (n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

function browserInfo() {
  const u = navigator.userAgent;
  const b = /Edg\//.test(u) ? 'Edge' : /OPR\//.test(u) ? 'Opera' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'Browser';
  const o = /Windows/.test(u) ? 'Windows' : /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iOS' : /Mac OS/.test(u) ? 'macOS' : /Linux/.test(u) ? 'Linux' : 'this device';
  return `${b} on ${o}`;
}

/** What is still missing from the account, with a score out of 100. */
function checklist(a) {
  return [
    ['Add a profile picture', a.hasAvatar, 'profile'],
    ['Set your display name', Boolean(a.displayName), 'profile'],
    ['Add an email for recovery codes', Boolean(a.email), 'profile'],
    ['Add your job title', Boolean(a.jobTitle), 'profile'],
    ['Change the password the administrator set', Boolean(a.passwordChangedAt), 'security'],
    ['Turn on two-step verification', Boolean(a.totpEnabled), 'security'],
  ];
}

function Ring({ value }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <svg className="acct-ring" viewBox="0 0 84 84" role="img" aria-label={`${value} percent complete`}>
      <circle cx="42" cy="42" r={r} className="bg" />
      <circle cx="42" cy="42" r={r} className="fg" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} transform="rotate(-90 42 42)" />
      <text x="42" y="47" textAnchor="middle">{value}%</text>
    </svg>
  );
}

function Hero({ account, tab, setTab }) {
  const toast = useToast();
  const items = checklist(account);
  const score = Math.round((items.filter((i) => i[1]).length / items.length) * 100);
  const todo = items.filter((i) => !i[1]);
  const copy = (text, what) => navigator.clipboard?.writeText(text).then(() => toast.success('Copied', `${what} copied to the clipboard.`));
  return (
    <section className="acct-hero">
      <div className="acct-id">
        <Avatar user={account.username} name={account.displayName} profile={account} size={112} />
        <div className="acct-who">
          <h1>{account.displayName || account.username}</h1>
          <p className="acct-role">{account.jobTitle || 'Citizen Services Portal member'}</p>
          <div className="acct-chips">
            <button type="button" className="acct-chip" onClick={() => copy(account.username, 'Username')} title="Copy username">
              <Icon name="user" size={14} /> {account.username}
            </button>
            {account.email && (
              <button type="button" className="acct-chip" onClick={() => copy(account.email, 'Email')} title="Copy email">
                <Icon name="mail" size={14} /> {account.email}
              </button>
            )}
            <span className={`acct-chip ${account.totpEnabled ? 'ok' : 'warn'}`}>
              <Icon name={account.totpEnabled ? 'check' : 'alert'} size={14} /> {account.totpEnabled ? 'Two-step on' : 'Two-step off'}
            </span>
          </div>
        </div>
        <div className="acct-score">
          <Ring value={score} />
          <span>Account strength</span>
        </div>
      </div>
      {todo.length > 0 && (
        <ul className="acct-todo" aria-label="Suggestions">
          {todo.slice(0, 3).map(([label, , to]) => (
            <li key={label}>
              <button type="button" onClick={() => setTab(to)}>
                <span aria-hidden="true">+</span> {label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <nav className="acct-tabs" role="tablist" aria-label="Account sections">
        {[['profile', 'Profile', 'user'], ['security', 'Security', 'shield'], ['sessions', 'Sessions', 'history']].map(([id, label, icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            <Icon name={icon} size={16} /> {label}
          </button>
        ))}
      </nav>
    </section>
  );
}

function Device({ account }) {
  return (
    <section className="panel">
      <h2>This device</h2>
      <dl className="acct-facts">
        <div><dt>Browser</dt><dd>{browserInfo()}</dd></div>
        <div><dt>Signed in for up to</dt><dd>{account.sessionHours} hours</dd></div>
        <div><dt>Time zone</dt><dd>{Intl.DateTimeFormat().resolvedOptions().timeZone}</dd></div>
        <div><dt>Password last changed</dt><dd>{account.passwordChangedAt ? new Date(account.passwordChangedAt).toLocaleDateString() : 'Never'}</dd></div>
      </dl>
    </section>
  );
}

export default function Account({ onLogout, onProfile }) {
  const [account, setAccount] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState(() => (location.hash.slice(1) || 'profile'));
  useEffect(() => {
    api
      .account()
      .then((d) => setAccount(d.account))
      .catch((e) => setError(e.message));
  }, []);
  useEffect(() => {
    history.replaceState(null, '', '#' + tab);
  }, [tab]);
  const saved = (a) => {
    setAccount(a);
    onProfile?.(a);
  };

  if (error) {
    return (
      <div className="page settings acct">
        <div className="alert alert-error">
          <Icon name="x" /> {error}
        </div>
      </div>
    );
  }
  if (!account) {
    return (
      <div className="center-block">
        <span className="spinner" aria-label="Loading" />
      </div>
    );
  }
  return (
    <div className="page settings acct">
      <Hero account={account} tab={tab} setTab={setTab} />
      <div className="acct-body" role="tabpanel">
        {tab === 'profile' && (
          <>
            <Picture account={account} onSaved={saved} />
            <Profile account={account} onSaved={saved} />
          </>
        )}
        {tab === 'security' && (
          <>
            <Password account={account} onSaved={saved} />
            <TwoStep account={account} onSaved={saved} />
          </>
        )}
        {tab === 'sessions' && (
          <>
            <Device account={account} />
            <Sessions account={account} onLogout={onLogout} />
          </>
        )}
      </div>
    </div>
  );
}
