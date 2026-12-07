import { Link } from 'react-router-dom';
import DomainArt from '../components/DomainArt.jsx';
import Icon from '../components/Icon.jsx';
import { StatusBadge } from '../components/Status.jsx';
import { DOMAIN_TEXT } from '../components/LandingParts.jsx';
import { formatAgo } from '../format.js';
import { useHistory, useStats } from '../liveData.js';
import { bySystemDomain, useSystems } from '../systemsContext.jsx';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/** Home after sign-in: greeting, today's numbers, quick actions, recent runs, domains. */
export default function Home({ user }) {
  const { systems, error } = useSystems();
  const stats = useStats();
  const history = useHistory();
  const domains = bySystemDomain(systems);

  // Quick actions: the most-run runnable workflow from each domain (ties keep list order).
  const runs = (s) => (stats?.systems?.[s.id]?.completed ?? 0) + (stats?.systems?.[s.id]?.failed ?? 0);
  const perDomain = DOMAIN_TEXT.map((d) =>
    (domains[d.name] ?? [])
      .filter((s) => s.trigger !== 'schedule' && !s.hidden)
      .sort((a, b) => runs(b) - runs(a))
      .slice(0, 1),
  );
  const quick = perDomain.flat();
  const failures = history.filter((h) => h.status === 'failed').slice(0, 3);

  const tiles = [
    { label: 'Runs today', value: stats?.total, tone: '' },
    { label: 'Completed', value: stats?.completed, tone: 'ok' },
    { label: 'Failed', value: stats?.failed, tone: 'err' },
    { label: 'Running now', value: stats?.active, tone: '' },
  ];

  return (
    <div className="home-landing hv">
      <section className="hv-top">
        <div>
          <p className="lp-eyebrow">Workflow Hub</p>
          <h1>
            {greeting()}, {user || 'there'}
          </h1>
          <p className="hv-sub">Start a workflow, check today's runs, or jump into a domain.</p>
        </div>
        <Link to="/workflows" className="lp-btn">
          All workflows <span className="lp-btn-dot" aria-hidden="true" />
        </Link>
      </section>

      {error && (
        <div className="alert alert-error">
          <Icon name="x" /> {error}
        </div>
      )}

      <section className="hv-tiles" aria-label="Today">
        {tiles.map((t) => (
          <div key={t.label} className={`hv-tile ${t.tone}`}>
            <span>{t.label}</span>
            <b>{t.value ?? '–'}</b>
          </div>
        ))}
      </section>

      <section className="hv-block">
        <div className="hv-head">
          <h2>Quick actions</h2>
          <span className="muted small">Most used from each domain</span>
        </div>
        <div className="hv-quick">
          {quick.length === 0 && <p className="muted">No workflows yet.</p>}
          {quick.map((s) => (
            <Link key={s.id} to={`/systems/${s.id}`} className="hv-qa">
              <span className="hv-qa-dom">{s.domain}</span>
              <b>{s.name}</b>
              <span className="hv-qa-go">
                Run <Icon name="arrowRight" size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="hv-block hv-two">
        <div>
          <div className="hv-head">
            <h2>Recent runs</h2>
            <Link to="/workflows" className="hm-link">
              See all <Icon name="arrowRight" size={14} />
            </Link>
          </div>
          {history.length === 0 ? (
            <p className="hv-empty">No runs yet in this tab. Pick a quick action to start.</p>
          ) : (
            <ul className="hv-runs">
              {history.slice(0, 5).map((h) => (
                <li key={h.id}>
                  <Link to={`/systems/${h.systemId}?run=${h.id}`}>
                    <b>{h.systemName}</b>
                    <span className="muted small">{formatAgo(h.createdAt)}</span>
                    <StatusBadge status={h.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <div className="hv-head">
            <h2>Needs attention</h2>
          </div>
          {failures.length === 0 ? (
            <p className="hv-empty hv-ok">
              <Icon name="check" size={16} /> No failed runs. All good.
            </p>
          ) : (
            <ul className="hv-runs hv-fail">
              {failures.map((h) => (
                <li key={h.id}>
                  <Link to={`/systems/${h.systemId}?run=${h.id}`}>
                    <b>{h.systemName}</b>
                    <span className="muted small">{formatAgo(h.createdAt)}</span>
                    <span className="hm-link">Review</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="hv-block">
        <div className="hv-head">
          <h2>Domains</h2>
        </div>
        <div className="hv-domains">
          {DOMAIN_TEXT.map((d) => {
            const list = domains[d.name] ?? [];
            const today = list.reduce((n, s) => {
              const t = stats?.bySystem?.[s.id];
              return n + (t ? t.completed + t.failed : 0);
            }, 0);
            return (
              <Link key={d.name} to={`/workflows?domain=${d.name}`} className="hv-domain">
                <div className="hv-domain-art">
                  <DomainArt domain={d.name} />
                </div>
                <h3>{d.name}</h3>
                <p>{d.text}</p>
                <div className="hv-domain-foot">
                  <span>
                    {systems ? list.length : '–'} workflow{list.length === 1 ? '' : 's'}
                  </span>
                  <span>{stats ? `${today} run${today === 1 ? '' : 's'} today` : ''}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
