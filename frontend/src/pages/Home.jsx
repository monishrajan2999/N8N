import { Link } from 'react-router-dom';
import DomainArt from '../components/DomainArt.jsx';
import Icon from '../components/Icon.jsx';
import { StatusBadge } from '../components/Status.jsx';
import { DOMAIN_TEXT } from '../components/LandingParts.jsx';
import { formatAgo, formatDuration } from '../format.js';
import { useExecutions, useStatsState } from '../liveData.js';
import { bySystemDomain, groupSystems, useSystems } from '../systemsContext.jsx';

const LIVE = ['pending', 'running', 'waiting'];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

/** 24 hourly bars of today's finished runs (real counts from /api/stats). */
function HourBars({ hourly }) {
  const now = new Date().getHours();
  const max = Math.max(1, ...hourly);
  return (
    <div className="xo-bars" role="img" aria-label="Finished runs per hour today">
      {hourly.map((v, h) => (
        <span key={h} className={`xo-bar ${h === now ? 'now' : ''} ${h > now ? 'future' : ''}`} style={{ '--h': `${Math.max(4, (v / max) * 100)}%` }} title={`${String(h).padStart(2, '0')}:00 · ${v} run${v === 1 ? '' : 's'}`} />
      ))}
    </div>
  );
}

/** Execution overview: the prominent analytics card. */
function ExecutionOverview({ stats, loading }) {
  const total = stats?.total ?? 0;
  const done = (stats?.completed ?? 0) + (stats?.failed ?? 0);
  const rate = done ? Math.round(((stats?.completed ?? 0) / done) * 100) : null;
  return (
    <section className="xo tile" aria-label="Execution overview">
      <div className="xo-head">
        <div>
          <p className="tile-kicker">Execution overview · today</p>
          {loading ? <span className="skel" style={{ width: 120, height: 44, marginTop: 8 }} /> : <b className="xo-total">{total}</b>}
          <p className="xo-sub">finished runs since midnight</p>
        </div>
        <div className="xo-rate">
          <span className="xo-rate-val">{rate == null ? '–' : `${rate}%`}</span>
          <span className="xo-rate-label">success rate</span>
        </div>
      </div>
      {stats ? <HourBars hourly={stats.hourly ?? Array(24).fill(0)} /> : <div className="xo-bars xo-bars-empty" />}
      <div className="xo-axis" aria-hidden="true">
        <span>00:00</span>
        <span>06:00</span>
        <span>12:00</span>
        <span>18:00</span>
        <span>23:00</span>
      </div>
    </section>
  );
}

function Indicator({ icon, label, value, tone, part, of, loading }) {
  const pct = of ? Math.round((part / of) * 100) : 0;
  return (
    <div className={`ind tile ind-${tone}`}>
      <span className="ind-ico">
        <Icon name={icon} size={16} />
      </span>
      <div className="ind-main">
        <span className="ind-label">{label}</span>
        {loading ? <span className="skel" style={{ width: 40, height: 22 }} /> : <b>{value ?? '–'}</b>}
      </div>
      <div className="ind-meter" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Workflow canvas: Form → n8n → Result, lit by the latest real execution. */
function WorkflowCanvas({ latest, systems }) {
  const status = latest?.status;
  const stage = !latest ? 'idle' : LIVE.includes(status) ? 'running' : status === 'failed' ? 'failed' : 'done';
  const sys = latest ? systems?.find((s) => s.id === latest.systemId) : null;
  const label = { idle: 'Waiting for the first run', running: 'Running in n8n', failed: 'Last run failed', done: 'Last run completed' }[stage];

  return (
    <section className={`cv tile cv-${stage}`} aria-label="Workflow canvas">
      <div className="cv-bar">
        <span className="cv-title">
          <Icon name="workflow" size={15} /> Workflow canvas
        </span>
        <span className={`cv-state cv-state-${stage}`}>
          <i aria-hidden="true" /> {label}
        </span>
      </div>
      <div className="cv-stage">
        <div className="cv-node cv-n1">
          <span className="cv-port" aria-hidden="true" />
          <span className="cv-ico">
            <Icon name="clipboard" size={18} />
          </span>
          <div>
            <small>Trigger</small>
            <b>{latest ? latest.systemName : 'Form submitted'}</b>
            <em>{sys?.domain ?? 'Any domain'}</em>
          </div>
        </div>
        <svg className="cv-wire cv-w1" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 20 C 40 20, 60 20, 100 20" />
        </svg>
        <div className="cv-node cv-n2">
          <span className="cv-ico">
            <Icon name="workflow" size={18} />
          </span>
          <div>
            <small>n8n</small>
            <b>Workflow executes</b>
            <em>{latest?.durationMs != null ? formatDuration(latest.durationMs) : stage === 'running' ? 'in progress…' : 'webhook / form'}</em>
          </div>
        </div>
        <svg className="cv-wire cv-w2" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 20 C 40 20, 60 20, 100 20" />
        </svg>
        <div className="cv-node cv-n3">
          <span className="cv-ico">
            <Icon name={stage === 'failed' ? 'x' : 'check'} size={18} />
          </span>
          <div>
            <small>Result</small>
            <b>{stage === 'failed' ? 'Error returned' : stage === 'done' ? 'Response received' : 'Awaiting result'}</b>
            <em>{latest ? formatAgo(latest.finishedAt || latest.createdAt) : 'shown in the hub'}</em>
          </div>
        </div>
      </div>
      {latest && (
        <Link to={`/systems/${latest.systemId}?run=${latest.id}`} className="cv-open">
          Open this run <Icon name="arrowRight" size={14} />
        </Link>
      )}
    </section>
  );
}

/** Activity feed: the latest runs as a compact timeline. */
function Activity({ runs }) {
  const { data, loading, error } = runs;
  return (
    <section className="af tile" aria-label="Recent activity">
      <div className="tile-head">
        <p className="tile-kicker">Recent activity</p>
        <Link to="/history" className="ov-link">
          View all <Icon name="arrowRight" size={14} />
        </Link>
      </div>
      {loading && !data && (
        <ul className="af-list" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <li key={i}>
              <span className="skel" style={{ width: '70%' }} />
            </li>
          ))}
        </ul>
      )}
      {error && !data && <p className="af-empty af-err">Could not load executions: {error}</p>}
      {data && data.length === 0 && <p className="af-empty">No executions yet. Run a workflow and it shows up here.</p>}
      {data && data.length > 0 && (
        <ul className="af-list">
          {data.slice(0, 6).map((r) => (
            <li key={r.id}>
              <Link to={`/systems/${r.systemId}?run=${r.id}`}>
                <span className={`af-dot af-${r.status}`} aria-hidden="true" />
                <span className="af-text">
                  <b>{r.systemName}</b>
                  <small>{formatAgo(r.createdAt)}</small>
                </span>
                <StatusBadge status={r.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const DOMAIN_TONE = { Healthcare: 'hc', Education: 'ed', Manufacturing: 'mf' };

/** Overview: compact header, analytics, workflow canvas + activity, domain workspaces. */
export default function Home({ user }) {
  const { systems, error: systemsError } = useSystems();
  const statsState = useStatsState();
  const stats = statsState.data;
  const runs = useExecutions();
  const domains = bySystemDomain(systems);
  const createUrl = stats?.n8nUrl ? `${stats.n8nUrl}/workflow/new` : null;
  const loading = statsState.loading && !stats;
  const finished = (stats?.completed ?? 0) + (stats?.failed ?? 0);
  const today = new Date().toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="ws-page">
      <header className="ws-head">
        <div>
          <p className="ws-date">{today}</p>
          <h1>
            {greeting()}, <span>{user || 'Admin'}</span>
          </h1>
        </div>
        <div className="ws-head-actions">
          <Link to="/workflows" className="ws-btn-ghost">
            <Icon name="layers" size={16} /> Browse workflows
          </Link>
          {createUrl ? (
            <a href={createUrl} target="_blank" rel="noreferrer" className="ws-btn">
              <Icon name="plus" size={16} /> Create workflow
            </a>
          ) : (
            <button type="button" className="ws-btn" disabled title="Set N8N_BASE_URL on the server to enable this">
              <Icon name="plus" size={16} /> Create workflow
            </button>
          )}
        </div>
      </header>

      {systemsError && (
        <div className="alert alert-error">
          <Icon name="x" /> {systemsError}
        </div>
      )}

      <div className="ws-grid">
        <ExecutionOverview stats={stats} loading={loading} />
        <div className="ws-inds">
          <Indicator icon="check" label="Successful" value={stats?.completed} tone="ok" part={stats?.completed ?? 0} of={finished} loading={loading} />
          <Indicator icon="x" label="Failed" value={stats?.failed} tone="err" part={stats?.failed ?? 0} of={finished} loading={loading} />
          <Indicator icon="clock" label="Running now" value={stats?.active} tone="run" part={stats?.active ? 1 : 0} of={1} loading={loading} />
        </div>
        <WorkflowCanvas latest={runs.data?.[0]} systems={systems} />
        <Activity runs={runs} />
      </div>

      <section className="dw-wrap" aria-label="Domain workspaces">
        <div className="dw-intro">
          <p className="tile-kicker">Domain workspaces</p>
          <h2>Where your automations live</h2>
        </div>
        <div className="dw-grid">
          {DOMAIN_TEXT.map((d, i) => {
            const list = domains[d.name] ?? [];
            const groups = systems ? groupSystems(list) : [];
            const ready = list.filter((s) => s.ready).length;
            const runsToday = list.reduce((n, s) => {
              const t = stats?.bySystem?.[s.id];
              return n + (t ? t.completed + t.failed : 0);
            }, 0);
            return (
              <article key={d.name} className={`dw dw-${DOMAIN_TONE[d.name]} ${i === 0 ? 'dw-lead' : ''}`}>
                <div className="dw-art" aria-hidden="true">
                  <DomainArt domain={d.name} />
                </div>
                <div className="dw-body">
                  <span className="dw-index">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{d.name}</h3>
                  <p>{d.text}</p>
                  <dl className="dw-stats">
                    <div>
                      <dt>Workflows</dt>
                      <dd>{systems ? list.length : '–'}</dd>
                    </div>
                    <div>
                      <dt>Ready</dt>
                      <dd>{systems ? ready : '–'}</dd>
                    </div>
                    <div>
                      <dt>Runs today</dt>
                      <dd>{stats ? runsToday : '–'}</dd>
                    </div>
                  </dl>
                  {i === 0 && groups.length > 0 && (
                    <ul className="dw-chips">
                      {groups.slice(0, 5).map(([g]) => (
                        <li key={g}>
                          <Link to={`/workflows?domain=${d.name}&group=${encodeURIComponent(g)}`}>{g}</Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link to={`/workflows?domain=${d.name}`} className="dw-open">
                    Open workspace <Icon name="arrowRight" size={15} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
