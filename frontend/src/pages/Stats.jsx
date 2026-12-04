import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import { DOMAINS, useSystems } from '../systemsContext.jsx';

const POLL_MS = 10_000;

function Tile({ label, value, tone }) {
  return (
    <div className={`kpi ${tone ?? ''}`}>
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
    </div>
  );
}

function Hourly({ hourly }) {
  const max = Math.max(1, ...hourly);
  const now = new Date().getHours();
  return (
    <div className="hourly" role="img" aria-label="Runs per hour today">
      {hourly.map((n, h) => (
        <div key={h} className="hourly-col" title={`${String(h).padStart(2, '0')}:00 - ${n} run${n === 1 ? '' : 's'}`}>
          <span className={`hourly-bar ${h === now ? 'now' : ''}`} style={{ height: `${Math.max(n ? 8 : 2, (n / max) * 100)}%` }} />
          <span className="hourly-tick">{h % 6 === 0 ? h : ''}</span>
        </div>
      ))}
    </div>
  );
}

export default function Stats() {
  const { systems } = useSystems();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .stats()
        .then((d) => {
          if (alive) {
            setStats(d);
            setError(null);
          }
        })
        .catch((e) => alive && e.status !== 401 && setError(e.message));
    load();
    const t = setInterval(load, POLL_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const domainOf = Object.fromEntries((systems || []).map((s) => [s.id, s.domain]));
  const rows = Object.entries(stats?.bySystem ?? {})
    .map(([id, v]) => ({ id, ...v, total: v.completed + v.failed, domain: domainOf[id] }))
    .sort((a, b) => b.total - a.total);
  const perDomain = Object.fromEntries(DOMAINS.map((d) => [d, rows.filter((r) => r.domain === d).reduce((n, r) => n + r.total, 0)]));
  const rate = stats?.total ? Math.round((stats.completed / stats.total) * 100) : null;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Dashboard</h1>
          <p className="muted">Workflow runs today. Updates every few seconds.</p>
        </div>
      </header>

      {error && (
        <div className="alert alert-error">
          <Icon name="x" /> {error}
        </div>
      )}

      <section className="kpis" aria-label="Today">
        <Tile label="Executed today" value={stats ? stats.total : '–'} />
        <Tile label="Completed" value={stats ? stats.completed : '–'} tone="ok" />
        <Tile label="Failed" value={stats ? stats.failed : '–'} tone={stats?.failed ? 'err' : ''} />
        <Tile label="Running now" value={stats ? stats.active : '–'} />
      </section>

      <div className="dash-grid">
        <section className="panel">
          <div className="panel-head">
            <h2>Runs by hour</h2>
            <span className="muted small">{rate == null ? 'No runs yet' : `${rate}% succeeded`}</span>
          </div>
          <Hourly hourly={stats?.hourly ?? Array(24).fill(0)} />
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>By domain</h2>
          </div>
          <ul className="domain-split">
            {DOMAINS.map((d) => (
              <li key={d}>
                <Link to={`/workflows?domain=${d}`}>{d}</Link>
                <strong>{stats ? perDomain[d] : '–'}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>By workflow</h2>
        </div>
        {rows.length === 0 ? (
          <p className="muted">No workflow has run today.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Workflow</th>
                  <th>Domain</th>
                  <th className="right">Runs</th>
                  <th className="right">Completed</th>
                  <th className="right">Failed</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="strong">
                      <Link to={`/systems/${r.id}`}>{r.name}</Link>
                    </td>
                    <td>{r.domain}</td>
                    <td className="right">{r.total}</td>
                    <td className="right">{r.completed}</td>
                    <td className="right">{r.failed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="muted small">Counts are kept in server memory and reset when the backend restarts.</p>
    </div>
  );
}
