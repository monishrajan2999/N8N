import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { StatusBadge } from '../components/Status.jsx';
import { formatDuration, formatTime } from '../format.js';
import { clearHistory, loadHistory, subscribeHistory } from '../history.js';
import { toggleFavorite, useFavorites } from '../favorites.js';
import { groupSystems, useSystems } from '../systemsContext.jsx';

function useHistory() {
  const [history, setHistory] = useState(loadHistory);
  useEffect(() => subscribeHistory(() => setHistory(loadHistory())), []);
  return history;
}

/** Stat tile: label, value in the text colour, optional icon. */
function Stat({ label, value, icon, tone, note }) {
  return (
    <div className="stat">
      <div className="stat-head">
        <span className={`stat-icon ${tone ?? ''}`}>
          <Icon name={icon} size={16} />
        </span>
        <span className="stat-label">{label}</span>
      </div>
      <div className="stat-value">{value}</div>
      {note && <div className="stat-note">{note}</div>}
    </div>
  );
}

export function ServiceCard({ system }) {
  const starred = useFavorites().includes(system.id);
  return (
    <Link to={`/systems/${system.id}`} className="service" style={{ '--accent': system.accent }}>
      <div className="service-top">
        <span className="service-icon">
          <Icon name={system.icon} size={22} />
        </span>
        <button
          type="button"
          className={`star ${starred ? 'on' : ''}`}
          aria-pressed={starred}
          aria-label={starred ? 'Remove from favourites' : 'Add to favourites'}
          title={starred ? 'Remove from favourites' : 'Add to favourites'}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(system.id);
          }}
        >
          {starred ? '★' : '☆'}
        </button>
        <span className={`pill ${system.ready ? 'pill-ok' : 'pill-warn'}`}>
          <Icon name={system.ready ? 'check' : 'alert'} size={13} />
          {system.ready ? 'Ready' : 'Setup needed'}
        </span>
      </div>
      <h3>{system.name}</h3>
      <p className="service-desc">{system.about?.summary || system.description || 'No description.'}</p>
      <div className="service-foot">
        <span className="service-meta">
          <Icon name="form" size={14} />
          {system.inputs.length} field{system.inputs.length === 1 ? '' : 's'}
          {system.multiStep && (
            <>
              <span className="dot-sep" />
              <Icon name="steps" size={14} />
              Several steps
            </>
          )}
        </span>
      </div>
    </Link>
  );
}

export default function Dashboard({ app }) {
  const edu = app?.theme === 'education';
  const { systems, error } = useSystems();
  const history = useHistory();
  const ready = systems?.filter((s) => s.ready).length ?? 0;
  const completed = history.filter((h) => h.status === 'completed').length;
  const failed = history.filter((h) => h.status === 'failed').length;
  const workflows = groupSystems(systems).length;

  return (
    <div className="page">
      {edu ? (
        <section className="hero">
          <p className="eyebrow">{app.group || 'Education & Healthcare'}</p>
          <h1>{app.name}</h1>
          <p className="hero-sub">{app.tagline || 'Education and healthcare workflows in one place.'}</p>
          <ol className="hero-steps">
            <li>Pick a task</li>
            <li>Fill in the form</li>
            <li>Review the result</li>
          </ol>
        </section>
      ) : (
        <header className="page-head">
          <div>
            <h1>Overview</h1>
            <p className="muted">Choose a service, fill in the form and run its n8n workflow. Results appear here.</p>
          </div>
        </header>
      )}

      {error && (
        <div className="alert alert-error">
          <Icon name="x" /> {error}
        </div>
      )}

      <section className="stats" aria-label="Summary">
        <Stat label="Services ready" icon="layers" value={systems ? `${ready} / ${systems.length}` : '–'} note={`${workflows} n8n workflows`} />
        <Stat label="Runs this session" icon="history" value={history.length} note="Kept in this browser tab" />
        <Stat label="Completed" icon="check" tone="ok" value={completed} />
        <Stat label="Failed" icon="x" tone={failed ? 'err' : ''} value={failed} />
      </section>

      {!systems && !error && (
        <div className="services">
          {[0, 1, 2].map((i) => (
            <div key={i} className="service skeleton" aria-hidden="true" />
          ))}
        </div>
      )}

      {systems?.length === 0 && (
        <div className="panel empty-state">
          <h2>No services configured</h2>
          <p className="muted">
            Put the n8n workflow exports in <code>workflows/</code>, run <code>npm run analyze</code> and restart the backend.
          </p>
        </div>
      )}

      {groupSystems(systems).map(([group, list]) => (
        <section key={group} className="service-group">
          <h2 className="section-title">
            <Icon name={edu ? 'book' : 'workflow'} size={16} />
            {edu && app.group ? 'Tasks' : group}
            <span className="count">{list.length}</span>
          </h2>
          <div className="services">
            {list.map((s) => (
              <ServiceCard key={s.id} system={s} />
            ))}
          </div>
        </section>
      ))}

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
