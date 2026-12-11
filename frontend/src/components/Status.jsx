import { useEffect, useRef, useState } from 'react';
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

const clock = (t) => new Date(t).toLocaleTimeString([], { hour12: false });

/** Live run log: one timestamped line for each thing the workflow does, newest at the bottom. */
export function RunLog({ execution, name }) {
  const [lines, setLines] = useState([]);
  const box = useRef(null);
  const { id, status, stepNumber, step, error, durationMs, notices } = execution;
  const add = (text, kind = 'info') => setLines((l) => [...l, { t: Date.now(), text, kind }]);

  useEffect(() => {
    setLines([{ t: Date.parse(execution.createdAt) || Date.now(), text: `Request accepted for ${name || 'the workflow'}`, kind: 'info' }]);
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (status === 'pending') add('Queued, waiting for a free slot');
    else if (status === 'running') add(stepNumber > 0 ? 'Your confirmation was sent to n8n, workflow continuing' : 'Sent to n8n, workflow started');
    else if (status === 'waiting') add(`n8n is waiting for you${step?.title ? `: ${step.title}` : ''}`, 'wait');
    else if (status === 'completed') {
      (notices || []).forEach((n) => add(n, 'warn'));
      add(`Workflow finished${durationMs != null ? ` in ${formatDuration(durationMs)}` : ''}`, 'ok');
    } else if (status === 'failed') add(`Workflow failed${error?.message ? `: ${error.message}` : ''}`, 'err');
  }, [id, status, stepNumber]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (status !== 'running' && status !== 'pending') return undefined;
    const t = setInterval(() => add(`Still running, waiting for n8n… ${formatDuration(Date.now() - (Date.parse(execution.createdAt) || Date.now()))}`, 'dim'), 4000);
    return () => clearInterval(t);
  }, [id, status, stepNumber]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [lines]);

  const live = status === 'pending' || status === 'running';
  return (
    <div className="runlog" role="log" aria-live="polite" aria-label="Workflow activity">
      <div className="runlog-head">
        <span className={`runlog-dot${live ? ' live' : ''}`} /> Workflow activity {live && <em>live</em>}
      </div>
      <ol ref={box}>
        {lines.map((l, i) => (
          <li key={i} className={l.kind}>
            <time>{clock(l.t)}</time>
            <span>{l.text}</span>
          </li>
        ))}
        {live && <li className="cursor"><time>{clock(Date.now())}</time><span>▌</span></li>}
      </ol>
    </div>
  );
}
