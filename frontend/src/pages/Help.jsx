import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { useToast } from '../components/Toasts.jsx';
import { byDepartment } from '../departments.js';
import { loadSettings } from '../settings.js';
import { useSystems } from '../systemsContext.jsx';

const FAQ = [
  ['How do I run a service?', 'Open a department from the sidebar, choose a service, fill in the form and press Run workflow. The result and a live activity log appear beside the form.'],
  ['What do the statuses mean?', 'Pending: waiting for a free slot. Running: n8n is working on it. Waiting: the workflow needs one more answer from you, for example a confirm page. Finished: done. Failed: something stopped it; the message says what.'],
  ['What does "Setup needed" mean?', 'The service is known but the server has no n8n address for it yet. Ask the administrator to set it in backend/.env. The Settings page lists exactly what is missing.'],
  ['Why does a service ask for an access code?', 'Some workflows check a code before they send emails or save records. The code is set inside the workflow; ask whoever owns it.'],
  ['Why did I get no email?', 'Some workflows only email when a rule is met, for example stock at or below its minimum. The result panel says whether an email was sent.'],
  ['Where are my results kept?', 'Only in this browser tab (Run history). The server keeps counts for the dashboard in memory and forgets them on restart. You can export the history from Settings.'],
  ['How do I star a service?', 'Click the star on a service card. Starred services are listed under Settings, Favourite services.'],
  ['How do I change the language?', 'Use the language menu in the top bar (English, Tamil, Hindi, Telugu, Malayalam). The whole page is translated.'],
  ['How do I change the look?', 'Settings has theme, density, text size, the top bar behaviour and the animated background.'],
  ['I forgot my password or lost my phone.', 'On the sign-in page choose Forgot password and use the emailed code. If two-step verification is on, a saved recovery code works once in place of the authenticator code.'],
];

const STATUS = [
  ['pending', 'Pending', 'Waiting for a free slot.'],
  ['running', 'Running', 'n8n is working on it.'],
  ['waiting', 'Waiting', 'It needs an answer from you.'],
  ['completed', 'Finished', 'Done. The result is shown.'],
  ['failed', 'Failed', 'Stopped. The message says why.'],
];

export default function Help({ app }) {
  const toast = useToast();
  const { systems } = useSystems();
  const [q, setQ] = useState('');
  const t = q.trim().toLowerCase();
  const faq = useMemo(() => FAQ.filter(([a, b]) => !t || (a + ' ' + b).toLowerCase().includes(t)), [t]);
  const depts = byDepartment(systems).filter(([, l]) => l.length > 0);
  const ready = (systems || []).filter((s) => s.ready).length;
  const diag = () => {
    const text = [
      'Portal: ' + (app?.name || 'Citizen Services Portal'),
      'Page: ' + location.href,
      'Time: ' + new Date().toISOString(),
      'Browser: ' + navigator.userAgent,
      'Language: ' + (localStorage.getItem('portal-lang') || 'en'),
      'Theme: ' + loadSettings().theme,
      'Services ready: ' + ready + ' of ' + (systems?.length ?? '?'),
    ].join('\n');
    navigator.clipboard?.writeText(text).then(() => toast.success('Copied', 'Send this to the administrator when you report a problem.'));
  };
  return (
    <div className="page settings acct">
      <header className="page-head">
        <div>
          <h1>Help centre</h1>
          <p className="muted">Quick answers about using this portal.</p>
        </div>
      </header>

      <label className="help-search">
        <Icon name="search" size={18} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the questions, e.g. email, password, status" aria-label="Search help" />
      </label>

      {!t && (
        <>
          <section className="panel">
            <h2>Getting started</h2>
            <ol className="help-steps">
              <li>Pick a department below or in the menu.</li>
              <li>Open a service and fill in its form.</li>
              <li>Press <strong>Run workflow</strong> and watch the live activity log.</li>
              <li>See all your runs under <Link to="/history">Run history</Link> and today's totals on the <Link to="/dashboard">Dashboard</Link>.</li>
            </ol>
          </section>

          {depts.length > 0 && (
            <section className="panel">
              <h2>Go straight to a department</h2>
              <div className="help-depts">
                {depts.map(([d, l]) => (
                  <Link key={d.id} to={'/departments/' + d.id} style={{ '--accent': d.accent }}>
                    <strong>{d.name}</strong>
                    <span>{l.length} services</span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="panel">
            <h2>What the statuses mean</h2>
            <ul className="help-status">
              {STATUS.map(([k, name, text]) => (
                <li key={k}>
                  <span className={'badge badge-' + k}>{name}</span> {text}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <section className="panel">
        <h2>Questions {t && <span className="count">{faq.length}</span>}</h2>
        {faq.length === 0 && <p className="muted">No answer matches “{q}”. Try another word, or copy the details below and send them to the administrator.</p>}
        {faq.map(([a, b]) => (
          <details key={a} className="faq">
            <summary>
              <Icon name="chevron" size={14} /> {a}
            </summary>
            <p className="muted">{b}</p>
          </details>
        ))}
      </section>

      <section className="panel help-contact">
        <div>
          <h2>Still stuck?</h2>
          <p className="muted small">Copy these details and send them to the administrator. They include the page, your browser and how many services are ready.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={diag}>
          <Icon name="copy" size={16} /> Copy support details
        </button>
      </section>
    </div>
  );
}
