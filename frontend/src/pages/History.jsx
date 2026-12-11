import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/Status.jsx';
import { formatDuration, formatTime } from '../format.js';
import { clearHistory, loadHistory, subscribeHistory } from '../history.js';

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export default function History() {
  const [rows, setRows] = useState(loadHistory);
  const [filter, setFilter] = useState('all');
  const todayKey = ymd(new Date());
  const [date, setDate] = useState(todayKey); // '' = every date
  useEffect(() => subscribeHistory(() => setRows(loadHistory())), []);
  const byDate = date ? rows.filter((r) => ymd(new Date(r.createdAt)) === date) : rows;
  const shown = filter === 'all' ? byDate : byDate.filter((r) => r.status === filter);
  const step = (n) => { const d = new Date((date || todayKey) + 'T00:00:00'); d.setDate(d.getDate() + n); const k = ymd(d); if (k <= todayKey) setDate(k); };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Run history</h1>
          <p className="muted">Pick a date to see what was run that day. Saved in this browser only; results are never stored on the server.</p>
        </div>
        <button className="btn btn-ghost" disabled={rows.length === 0} onClick={() => clearHistory()}>
          Clear history
        </button>
      </header>
      <div className="hist-date">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => step(-1)} aria-label="Previous day">‹</button>
        <input type="date" value={date} max={todayKey} onChange={(e) => setDate(e.target.value)} aria-label="Run date" />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => step(1)} disabled={!date || date >= todayKey} aria-label="Next day">›</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDate(todayKey)} disabled={date === todayKey}>Today</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDate('')} disabled={!date}>All dates</button>
        <span className="muted small">{shown.length} run{shown.length === 1 ? '' : 's'}</span>
      </div>
      <div className="segmented" role="radiogroup" aria-label="Filter by status" style={{ marginBottom: 16 }}>
        {[['all', 'All'], ['completed', 'Finished'], ['failed', 'Failed'], ['waiting', 'Waiting']].map(([v, t]) => (
          <button key={v} type="button" role="radio" aria-checked={filter === v} className={filter === v ? 'on' : ''} onClick={() => setFilter(v)}>
            {t}
          </button>
        ))}
      </div>
      <section className="panel">
        {shown.length === 0 ? (
          <p className="muted">{rows.length === 0 ? 'No runs yet. Open a department and run a service.' : date ? 'No runs on this date.' : 'No runs with this status.'}</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Status</th>
                  {!date && <th>Date</th>}
                  <th>Started</th>
                  <th>Duration</th>
                  <th>
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((h) => (
                  <tr key={h.id}>
                    <td className="strong">{h.systemName}</td>
                    <td>
                      <StatusBadge status={h.status} />
                    </td>
                    {!date && <td>{new Date(h.createdAt).toLocaleDateString()}</td>}
                    <td>{formatTime(h.createdAt)}</td>
                    <td>{formatDuration(h.durationMs)}</td>
                    <td className="right">
                      <Link className="btn btn-ghost btn-sm" to={`/systems/${h.systemId}?run=${h.id}`}>
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
