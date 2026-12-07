import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { HeroArt } from '../components/DomainArt.jsx';
import Icon from '../components/Icon.jsx';
import { StatusBadge } from '../components/Status.jsx';
import { formatAgo, formatDuration, formatTime } from '../format.js';
import { clearHistory } from '../history.js';
import { useHistory, useStats } from '../liveData.js';
import { DOMAINS, bySystemDomain, groupSystems, useSystems } from '../systemsContext.jsx';

const SORTS = [
  { id: 'asc', label: 'Name (A–Z)' },
  { id: 'desc', label: 'Name (Z–A)' },
];

const STATUS_RANK = { running: 0, failed: 1, success: 2, active: 3, scheduled: 4, draft: 5 };

/** One status per workflow: Draft, Running, Failed, Success (latest run) or Active (never run). */
function workflowStatus(system, stat) {
  if (system.trigger === 'schedule') return { key: 'scheduled', label: 'Scheduled' };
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

/** One workflow card: icon, title, short description, counts, status and an arrow. */
function WfCard({ index, to, icon, title, desc, meta, status }) {
  return (
    <Link to={to} className="wf-card">
      <div className="wf-card-top">
        <span className="wf-num">{String(index + 1).padStart(2, '0')}</span>
        <StatusChip status={status} />
      </div>
      <h3>
        <span className="wf-icon">
          <Icon name={icon} size={18} />
        </span>
        {title}
      </h3>
      <p className="wf-desc">{desc}</p>
      <div className="wf-card-foot">
        <span className="wf-meta-line">{meta}</span>
        <Icon name="arrowRight" size={16} className="wf-card-arrow" />
      </div>
    </Link>
  );
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** One card per n8n workflow. Several forms open a list of them; a single form opens directly. */
function GroupCard({ row, domain, index }) {
  const { name, systems, status, runs } = row;
  const first = systems[0];
  const single = systems.length === 1;
  const to = single ? `/systems/${first.id}` : `/workflows?domain=${encodeURIComponent(domain)}&group=${encodeURIComponent(name)}`;
  const desc = single ? first.about?.summary || first.description || 'No description.' : systems.map((x) => x.name).join(', ');
  return <WfCard index={index} to={to} icon={first.icon} title={single ? first.name : name} desc={desc} meta={single && first.trigger === 'schedule' ? first.schedule || 'Runs automatically' : `${plural(systems.length, 'form')} · ${plural(runs, 'run')}`} status={status} />;
}

/** One card per form inside an opened workflow. */
function FormCard({ system, stat, status, index }) {
  const runs = (stat?.completed ?? 0) + (stat?.failed ?? 0);
  const desc = system.about?.summary || system.description || 'No description.';
  return <WfCard index={index} to={`/systems/${system.id}`} icon={system.icon} title={system.name} desc={desc} meta={system.trigger === 'schedule' ? system.schedule || 'Runs automatically' : `${plural(system.inputs.length, 'field')} · ${plural(runs, 'run')}`} status={status} />;
}

export default function Dashboard() {
  const { systems, error } = useSystems();
  const stats = useStats();
  const history = useHistory();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('asc');

  const domains = bySystemDomain(systems);
  const requested = params.get('domain');
  const active = DOMAINS.includes(requested) ? requested : DOMAINS.find((d) => domains[d].length) || DOMAINS[0];
  const inDomain = domains[active];
  const perSystem = stats?.systems ?? {};

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = groupSystems(inDomain).map(([name, systemsIn]) => {
      const statuses = systemsIn.map((x) => workflowStatus(x, perSystem[x.id]));
      const stats = systemsIn.map((x) => perSystem[x.id]);
      return {
        name,
        systems: systemsIn,
        status: statuses.reduce((x, y) => (STATUS_RANK[y.key] < STATUS_RANK[x.key] ? y : x)),
        runs: stats.reduce((n, t) => n + (t?.completed ?? 0) + (t?.failed ?? 0), 0),
        lastAt: stats.reduce((m, t) => Math.max(m, Date.parse(t?.lastAt) || 0), 0),
        text: `${name} ${systemsIn.map((x) => `${x.name} ${x.description ?? ''} ${x.about?.summary ?? ''}`).join(' ')}`.toLowerCase(),
      };
    });
    const dir = sort === 'desc' ? -1 : 1;
    return list.filter((r) => !q || r.text.includes(q)).sort((x, y) => dir * x.name.localeCompare(y.name));
  }, [inDomain, query, sort, perSystem]);

  const openName = params.get('group');
  const open = openName ? groupSystems(inDomain).find(([name]) => name === openName) : null;
  const openRows = (open?.[1] ?? []).map((x) => ({ system: x, stat: perSystem[x.id], status: workflowStatus(x, perSystem[x.id]) }));

  const workflowCount = groupSystems(inDomain).length;
  const total = workflowCount;
  const ready = groupSystems(inDomain).filter(([, l]) => l.some((x) => x.ready)).length;
  const sum = (key) => inDomain.reduce((n, s) => n + (perSystem[s.id]?.[key] ?? 0), 0);
  const filtering = query.trim() !== '';
  const createUrl = stats?.n8nUrl ? `${stats.n8nUrl}/workflow/new` : null;

  const pickDomain = (d) => {
    setParams({ domain: d }, { replace: true });
  };
  const reset = () => setQuery('');

  return (
    <div className="page">
      <header className="hero wsp-head">
        <div className="hero-text">
          {open && (
            <Link to={`/workflows?domain=${encodeURIComponent(active)}`} className="back-link">
              <Icon name="arrowLeft" size={14} /> All {active.toLowerCase()} workflows
            </Link>
          )}
          <span className="domain-flag" key={active}>
            <span className="domain-flag-dot" aria-hidden="true" />
            {active} domain
          </span>
          <h1>{open ? open[0] : 'Workflows'}</h1>
          <p className="muted">{open ? 'Pick a form to open it.' : 'Pick a workflow to open its form.'}</p>
          {createUrl ? (
            <a className="btn btn-primary hero-cta" href={createUrl} target="_blank" rel="noreferrer">
              <Icon name="plus" size={16} /> Create workflow
            </a>
          ) : (
            <button className="btn btn-primary hero-cta" disabled title="Set N8N_BASE_URL on the server to enable this">
              <Icon name="plus" size={16} /> Create workflow
            </button>
          )}
        </div>
        <HeroArt domain={active} />
      </header>

      {error && (
        <div className="alert alert-error">
          <Icon name="x" /> {error}
        </div>
      )}

      <section className="stat-cards wsp-strip" aria-label={`${active} summary`}>
        <StatCard icon="layers" label="Total workflows" value={systems ? total : '–'} />
        <StatCard icon="pulse" label="Active workflows" value={systems ? ready : '–'} note={systems && total - ready > 0 ? `${total - ready} need setup` : null} tone="teal" />
        <StatCard icon="check" label="Successful executions" value={stats ? sum('completed') : '–'} note="Since server start" tone="ok" />
        <StatCard icon="x" label="Failed executions" value={stats ? sum('failed') : '–'} note="Since server start" tone="err" />
      </section>

      <div className="domain-tabs wsp-seg" role="tablist" aria-label="Domain">
        {DOMAINS.map((d) => (
          <button key={d} role="tab" data-domain={d} aria-selected={d === active} className={`domain-tab ${d === active ? 'on' : ''}`} onClick={() => pickDomain(d)}>
            {d}
            <span className="count">{systems ? groupSystems(domains[d]).length : '–'}</span>
          </button>
        ))}
      </div>

      {!open && (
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
      )}

      {!systems && !error && (
        <div className="wf-grid" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="wf-card skeleton" aria-hidden="true" />
          ))}
        </div>
      )}

      {systems && !open && rows.length === 0 && (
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

      {systems && !open && rows.length > 0 && (
        <div className="wf-grid" key={active}>
          {rows.map((r, i) => (
            <GroupCard key={r.name} index={i} row={r} domain={active} />
          ))}
        </div>
      )}

      {open && (
        <div className="wf-grid" key={`${active}-${open[0]}`}>
          {openRows.map((r, i) => (
            <FormCard key={r.system.id} index={i} {...r} />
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
