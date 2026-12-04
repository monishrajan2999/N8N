import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import Icon from '../components/Icon.jsx';
import { StatusBadge } from '../components/Status.jsx';
import { formatAgo, formatDuration, formatTime } from '../format.js';
import { clearHistory, loadHistory, subscribeHistory } from '../history.js';
import { DOMAINS, bySystemDomain, useSystems } from '../systemsContext.jsx';

const POLL_MS = 15_000;

const SORTS = [
  { id: 'name', label: 'Name (A–Z)' },
  { id: 'recent', label: 'Recently run' },
  { id: 'runs', label: 'Most executions' },
  { id: 'status', label: 'Status' },
];

const STATUS_RANK = { running: 0, failed: 1, success: 2, active: 3, draft: 4 };

function useHistory() {
  const [history, setHistory] = useState(loadHistory);
  useEffect(() => subscribeHistory(() => setHistory(loadHistory())), []);
  return history;
}

/** Live counters from the server (polled). Failing quietly keeps the cards usable. */
function useStats() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .stats()
        .then((d) => alive && setStats(d))
        .catch(() => {});
    load();
    const t = setInterval(load, POLL_MS);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);
  return stats;
}

/** One status per workflow: Draft, Running, Failed, Success (latest run) or Active (never run). */
function workflowStatus(system, stat) {
  if (!system.ready) return { key: 'draft', label: 'Draft' };
  if (stat?.active > 0) return { key: 'running', label: 'Running' };
  if (stat?.lastStatus === 'failed') return { key: 'failed', label: 'Failed' };
  if (stat?.lastStatus === 'completed') return { key: 'success', label: 'Success' };
  return { key: 'active', label: 'Active' };
}

export function StatusChip({ status }) {
  return (
    <span className={`st st-${status.key}`}>
      <span className="st-dot" aria-hidden="true" />
      {status.label}
    </span>
  );
}

function StatCard({ icon, label, value, note, tone }) {
  return (
    <div className="stat-card">
      <span className={`stat-card-icon ${tone ?? ''}`}>
        <Icon name={icon} size={18} />
      </span>
      <div>
        <div className="stat-card-value">{value}</div>
        <div className="stat-card-label">{label}</div>
        {note && <div className="stat-card-note">{note}</div>}
      </div>
    </div>
  );
}

function WorkflowCard({ system, stat, status }) {
  const runs = (stat?.completed ?? 0) + (stat?.failed ?? 0);
  return (
    <Link to={`/systems/${system.id}`} className="wf-card">
      <div className="wf-card-top">
        <span className="wf-icon">
          <Icon name={system.icon} size={20} />
        </span>
        <StatusChip status={status} />
      </div>
      <h3>{system.name}</h3>
      <p className="wf-desc">{system.about?.summary || system.description || 'No description.'}</p>
      <span className="wf-category">{system.group || system.domain}</span>
      <dl className="wf-meta">
        <div>
          <dt>Last run</dt>
          <dd>{formatAgo(stat?.lastAt)}</dd>
        </div>
        <div>
          <dt>Executions</dt>
          <dd>{runs}</dd>
        </div>
        <div>
          <dt>Fields</dt>
          <dd>{system.inputs.length}</dd>
        </div>
      </dl>
      <span className="wf-action">
        View workflow <Icon name="arrowRight" size={14} />
      </span>
    </Link>
  );
}

export default function Dashboard() {
  const { systems, error } = useSystems();
  const stats = useStats();
  const history = useHistory();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState(null);
  const [sort, setSort] = useState('name');

  const domains = bySystemDomain(systems);
  const requested = params.get('domain');
  const active = DOMAINS.includes(requested) ? requested : DOMAINS.find((d) => domains[d].length) || DOMAINS[0];
  const inDomain = domains[active];
  const perSystem = stats?.systems ?? {};

  const categories = useMemo(() => [...new Set(inDomain.map((s) => s.group).filter(Boolean))], [inDomain]);

  // One workflow at a time: the picked one, else the first. A search looks across the whole domain.
  const category = categories.includes(picked) ? picked : categories[0];
  const q0 = query.trim();

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = inDomain
      .filter((s) => q || !category || s.group === category)
      .filter((s) => !q || `${s.name} ${s.description ?? ''} ${s.about?.summary ?? ''} ${s.group ?? ''}`.toLowerCase().includes(q))
      .map((s) => ({ system: s, stat: perSystem[s.id], status: workflowStatus(s, perSystem[s.id]) }));
    const runs = (r) => (r.stat?.completed ?? 0) + (r.stat?.failed ?? 0);
    const byName = (a, b) => a.system.name.localeCompare(b.system.name);
    const order = {
      name: byName,
      recent: (a, b) => (Date.parse(b.stat?.lastAt) || 0) - (Date.parse(a.stat?.lastAt) || 0) || byName(a, b),
      runs: (a, b) => runs(b) - runs(a) || byName(a, b),
      status: (a, b) => STATUS_RANK[a.status.key] - STATUS_RANK[b.status.key] || byName(a, b),
    };
    return rows.sort(order[sort]);
  }, [inDomain, category, query, sort, perSystem]);

  const total = inDomain.length;
  const ready = inDomain.filter((s) => s.ready).length;
  const sum = (key) => inDomain.reduce((n, s) => n + (perSystem[s.id]?.[key] ?? 0), 0);
  const filtering = q0 !== '';
  const createUrl = stats?.n8nUrl ? `${stats.n8nUrl}/workflow/new` : null;

  const pickDomain = (d) => {
    setParams({ domain: d }, { replace: true });
    setPicked(null);
  };
  const reset = () => setQuery('');

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <span className="domain-flag">
            <span className="domain-flag-dot" aria-hidden="true" />
            {active} domain
          </span>
          <h1>Workflows</h1>
          <p className="muted">Choose a workflow, fill in its form and run it in n8n.</p>
        </div>
        {createUrl ? (
          <a className="btn btn-primary" href={createUrl} target="_blank" rel="noreferrer">
            <Icon name="plus" size={16} /> Create workflow
          </a>
        ) : (
          <button className="btn btn-primary" disabled title="Set N8N_BASE_URL on the server to enable this">
            <Icon name="plus" size={16} /> Create workflow
          </button>
        )}
      </header>

      {error && (
        <div className="alert alert-error">
          <Icon name="x" /> {error}
        </div>
      )}

      <section className="stat-cards" aria-label={`${active} summary`}>
        <StatCard icon="layers" label="Total workflows" value={systems ? total : '–'} />
        <StatCard icon="pulse" label="Active workflows" value={systems ? ready : '–'} note={systems && total - ready > 0 ? `${total - ready} need setup` : null} tone="teal" />
        <StatCard icon="check" label="Successful executions" value={stats ? sum('completed') : '–'} note="Since server start" tone="ok" />
        <StatCard icon="x" label="Failed executions" value={stats ? sum('failed') : '–'} note="Since server start" tone="err" />
      </section>

      <div className="domain-tabs" role="tablist" aria-label="Domain">
        {DOMAINS.map((d) => (
          <button key={d} role="tab" aria-selected={d === active} className={`domain-tab ${d === active ? 'on' : ''}`} onClick={() => pickDomain(d)}>
            {d}
            <span className="count">{systems ? domains[d].length : '–'}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <label className="search">
          <Icon name="search" size={16} />
          <span className="sr-only">Search workflows</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search workflows" />
        </label>
        <label className="sort">
          <span className="muted small">Sort by</span>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort workflows">
            {SORTS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {categories.length > 1 && (
        <div className="filter-chips" role="group" aria-label="Workflow">
          {categories.map((c) => (
            <button
              key={c}
              className={`filter-chip ${!q0 && category === c ? 'on' : ''}`}
              aria-pressed={!q0 && category === c}
              onClick={() => {
                setPicked(c);
                setQuery('');
              }}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {!systems && !error && (
        <div className="wf-grid" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="wf-card skeleton" aria-hidden="true" />
          ))}
        </div>
      )}

      {systems && visible.length === 0 && (
        <div className="panel empty-state">
          <h2>{filtering ? 'No workflows match' : `No ${active.toLowerCase()} workflows yet`}</h2>
          <p className="muted">
            {filtering ? (
              'Try a different search.'
            ) : (
              <>
                Add an n8n export to <code>workflows/</code>, run <code>npm run analyze</code>, set <code>"domain": "{active}"</code> in its system file and restart the backend.
              </>
            )}
          </p>
          {filtering && (
            <button className="btn btn-ghost btn-sm" onClick={reset}>
              Clear search
            </button>
          )}
        </div>
      )}

      {visible.length > 0 && (
        <div className="wf-grid">
          {visible.map((r) => (
            <WorkflowCard key={r.system.id} {...r} />
          ))}
        </div>
      )}

      {history.length > 0 && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Recent runs</h2>
              <p className="muted small">This browser tab only. Closing the tab clears it.</p>
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => clearHistory()}>
              Clear
            </button>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Service</th>
                  <th>Status</th>
                  <th>Started</th>
                  <th>Duration</th>
                  <th>
                    <span className="sr-only">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {history.slice(0, 10).map((h) => (
                  <tr key={h.id}>
                    <td className="strong">{h.systemName}</td>
                    <td>
                      <StatusBadge status={h.status} />
                    </td>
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
        </section>
      )}
    </div>
  );
}
