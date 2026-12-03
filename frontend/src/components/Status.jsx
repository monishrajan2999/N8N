import { useEffect, useState } from 'react';
import { formatDuration, formatTime } from '../format.js';

const LABELS = { pending: 'Pending', running: 'Running', waiting: 'Waiting for input', completed: 'Completed', failed: 'Failed' };

export function StatusBadge({ status }) {
  return (
    <span className={`badge badge-${status}`}>
      {(status === 'pending' || status === 'running') && <span className="spinner spinner-xs" aria-hidden="true" />}
      {LABELS[status] ?? status}
    </span>
  );
}

function useNow(active) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

/** Pending → Running → Completed / Failed, with live elapsed time. */
export function StatusTimeline({ execution }) {
  const { status } = execution;
  const live = status === 'pending' || status === 'running' || status === 'waiting';
  const now = useNow(live);
  const middle = status === 'waiting' ? 'waiting' : 'running';
  const order = ['pending', middle, status === 'failed' ? 'failed' : 'completed'];
  const reached = order.indexOf(status);
  const elapsed = execution.durationMs ?? now - Date.parse(execution.startedAt || execution.createdAt);

  return (
    <div className="timeline-wrap">
      <ol className="timeline" aria-label="Execution status">
        {order.map((step, i) => {
          const state = i < reached ? 'done' : i === reached ? (live ? 'active' : step) : 'todo';
          return (
            <li key={step} className={`timeline-step step-${state}`} aria-current={i === reached ? 'step' : undefined}>
              <span className="timeline-dot" aria-hidden="true">
                {state === 'done' || state === 'completed' ? '✓' : state === 'failed' ? '!' : i + 1}
              </span>
              <span>{LABELS[step]}</span>
            </li>
          );
        })}
      </ol>
      <dl className="meta-row">
        <div>
          <dt>Started</dt>
          <dd>{formatTime(execution.createdAt)}</dd>
        </div>
        <div>
          <dt>{live ? 'Elapsed' : 'Duration'}</dt>
          <dd>{formatDuration(elapsed)}</dd>
        </div>
        {execution.output?.httpStatus && (
          <div>
            <dt>n8n HTTP</dt>
            <dd>{execution.output.httpStatus}</dd>
          </div>
        )}
        {execution.id && (
          <div>
            <dt>Run ID</dt>
            <dd className="mono" title={execution.id}>
              {execution.id.slice(0, 8)}
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}
