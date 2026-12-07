import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';
import { StatusBadge } from './Status.jsx';
import { formatAgo, formatDuration } from '../format.js';

/** Execution table with loading, error and empty states. `runs` come from GET /api/executions. */
export default function RunsTable({ runs, loading, error, systems, limit }) {
  const domainOf = (id) => systems?.find((s) => s.id === id)?.domain ?? '–';

  if (loading && !runs) {
    return (
      <div className="rt-wrap" aria-busy="true">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="rt-skel">
            <span className="skel" style={{ width: '32%' }} />
            <span className="skel" style={{ width: '14%' }} />
            <span className="skel" style={{ width: '16%' }} />
            <span className="skel" style={{ width: '12%' }} />
          </div>
        ))}
      </div>
    );
  }
  if (error && !runs) {
    return (
      <div className="rt-state rt-error" role="alert">
        <Icon name="alert" size={20} />
        <div>
          <b>Could not load executions</b>
          <p>{error}</p>
        </div>
      </div>
    );
  }
  if (!runs?.length) {
    return (
      <div className="rt-state">
        <Icon name="history" size={20} />
        <div>
          <b>No executions yet</b>
          <p>Run a workflow and it will appear here. Records are kept in server memory only and expire after a while.</p>
        </div>
      </div>
    );
  }

  const rows = limit ? runs.slice(0, limit) : runs;
  return (
    <div className="rt-wrap">
      <table className="rt">
        <thead>
          <tr>
            <th>Workflow name</th>
            <th>Domain</th>
            <th>Execution time</th>
            <th>Status</th>
            <th className="right">
              <span className="sr-only">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="strong">{r.systemName}</td>
              <td>
                <span className="rt-domain" data-domain={domainOf(r.systemId)}>
                  {domainOf(r.systemId)}
                </span>
              </td>
              <td>
                <span title={new Date(r.createdAt).toLocaleString()}>{formatAgo(r.createdAt)}</span>
                {r.durationMs != null && <span className="muted small"> · {formatDuration(r.durationMs)}</span>}
              </td>
              <td>
                <StatusBadge status={r.status} />
              </td>
              <td className="right">
                <Link className="btn btn-ghost btn-sm" to={`/systems/${r.systemId}?run=${r.id}`}>
                  View
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
