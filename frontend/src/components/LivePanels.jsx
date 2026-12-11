import { Link } from 'react-router-dom';
import { departmentOf } from '../departments.js';
import { formatTime } from '../format.js';
import Icon from './Icon.jsx';

export function Kpis({ stats }) {
  const v = (n) => (stats ? n : '–');
  return (
    <section className="kpis" aria-label="Today's workflow activity">
      <div className="kpi kpi-main">
        <span className="kpi-label">Executed today</span>
        <span className="kpi-value">{v(stats?.executed)}</span>
      </div>
      <div className="kpi ok">
        <span className="kpi-label">Finished</span>
        <span className="kpi-value">{v(stats?.completed)}</span>
      </div>
      <div className="kpi warn">
        <span className="kpi-label">Processing now</span>
        <span className="kpi-value">{v(stats?.running)}</span>
      </div>
      <div className={`kpi ${stats?.failed ? 'err' : ''}`}>
        <span className="kpi-label">Failed</span>
        <span className="kpi-value">{v(stats?.failed)}</span>
      </div>
    </section>
  );
}

export function Hourly({ hourly }) {
  const data = hourly ?? new Array(24).fill(0);
  const max = Math.max(1, ...data);
  const now = new Date().getHours();
  const total = data.reduce((a, b) => a + b, 0);
  return (
    <div className="panel">
      <div className="panel-head">
        <h2>Runs by hour</h2>
        <span className="muted small">{total ? `${total} today` : 'No runs yet'}</span>
      </div>
      <div className="hourly" role="img" aria-label="Runs per hour today">
        {data.map((n, h) => (
          <div key={h} className="hourly-col" title={`${String(h).padStart(2, '0')}:00 - ${n} run${n === 1 ? '' : 's'}`}>
            <span className={`hourly-bar ${h === now ? 'now' : ''}`} style={{ height: `${Math.max(n ? 8 : 2, (n / max) * 100)}%` }} />
            <span className="hourly-tick">{h % 6 === 0 ? h : ''}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Totals per department, from per-workflow counts. */
export function domainTotals(stats, systems) {
  const byId = Object.fromEntries((systems || []).map((s) => [s.id, s]));
  const out = {};
  for (const [id, v] of Object.entries(stats?.bySystem ?? {})) {
    const d = byId[id] ? departmentOf(byId[id]) : null;
    const key = d?.id ?? 'other';
    out[key] ||= { dept: d, executed: 0, completed: 0, failed: 0, running: 0 };
    out[key].executed += v.executed;
    out[key].completed += v.completed;
    out[key].failed += v.failed;
    out[key].running += v.running;
  }
  return out;
}

export function ByDomain({ stats, systems, departments }) {
  const totals = domainTotals(stats, systems);
  const max = Math.max(1, ...Object.values(totals).map((t) => t.executed));
  return (
    <div className="panel">
      <div className="panel-head">
        <h2>By domain</h2>
      </div>
      <ul className="bars">
        {departments.map((d) => {
          const t = totals[d.id] ?? { executed: 0, completed: 0, failed: 0, running: 0 };
          return (
            <li key={d.id} style={{ '--accent': d.accent }}>
              <Link to={`/departments/${d.id}`} className="bars-label">
                {d.name}
              </Link>
              <span className="bars-track">
                <span className="bars-fill" style={{ width: `${(t.executed / max) * 100}%` }} />
              </span>
              <span className="bars-num" title={`${t.completed} finished, ${t.running} processing, ${t.failed} failed`}>
                {t.executed}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function ByWorkflow({ stats, systems }) {
  const rows = Object.entries(stats?.bySystem ?? {})
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.executed - a.executed);
  const nameOf = Object.fromEntries((systems || []).map((s) => [s.id, s.name]));
  return (
    <div className="panel">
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
                <th>Executed</th>
                <th>Finished</th>
                <th>Processing</th>
                <th>Failed</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="strong">
                    <Link to={`/systems/${r.id}`}>{nameOf[r.id] ?? r.name}</Link>
                  </td>
                  <td>{r.executed}</td>
                  <td>{r.completed}</td>
                  <td>{r.running}</td>
                  <td>{r.failed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const LABEL = { started: 'started', completed: 'finished', failed: 'failed' };

export function Recent({ stats }) {
  const rows = stats?.recent ?? [];
  return (
    <div className="panel">
      <div className="panel-head">
        <h2>Live activity</h2>
        <span className="live-dot" title="Refreshes every 10 seconds">
          Live
        </span>
      </div>
      {rows.length === 0 ? (
        <p className="muted">Nothing has run since the server started.</p>
      ) : (
        <ul className="feed">
          {rows.slice(0, 10).map((e, i) => (
            <li key={`${e.id}-${e.status}-${i}`} className={`feed-${e.status}`}>
              <Icon name={e.status === 'failed' ? 'x' : e.status === 'completed' ? 'check' : 'play'} size={14} />
              <span>
                <strong>{e.systemName}</strong> {LABEL[e.status] ?? e.status}
              </span>
              <span className="muted small">{formatTime(e.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
