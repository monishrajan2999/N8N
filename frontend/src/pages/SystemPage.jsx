import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import DynamicForm, { initialValues, toPayload, validateClient } from '../components/DynamicForm.jsx';
import OutputViewer from '../components/OutputViewer.jsx';
import { AboutView, DiagramView } from '../components/WorkflowInfo.jsx';
import Icon from '../components/Icon.jsx';
import { StatusBadge, StatusTimeline } from '../components/Status.jsx';
import { useToast } from '../components/Toasts.jsx';
import { formatDuration, formatTime } from '../format.js';
import { clearHistory, loadHistory, recordExecution, subscribeHistory } from '../history.js';

const TERMINAL = new Set(['completed', 'failed']);
// Polling stops on these: the run is finished, or n8n waits for the next form page.
const STOP_POLLING = new Set(['completed', 'failed', 'waiting']);

function pollDelay(startedAt) {
  const age = Date.now() - startedAt;
  if (age < 15_000) return 1000;
  if (age < 120_000) return 2500;
  return 5000;
}

export default function SystemPage() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const toast = useToast();

  const [system, setSystem] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [values, setValues] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [execution, setExecution] = useState(null);
  const [stepValues, setStepValues] = useState({});
  const [stepErrors, setStepErrors] = useState({});
  const [history, setHistory] = useState(() => loadHistory().filter((h) => h.systemId === id));
  const pollAbort = useRef(null);

  const running = execution && !TERMINAL.has(execution.status);
  const busy = execution && (execution.status === 'pending' || execution.status === 'running');
  const waiting = execution?.status === 'waiting' && execution.step;

  // Fresh, empty answers for every new page n8n sends.
  useEffect(() => {
    if (waiting) {
      setStepValues(initialValues(execution.step.inputs));
      setStepErrors({});
    }
  }, [execution?.id, execution?.stepNumber]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => subscribeHistory(() => setHistory(loadHistory().filter((h) => h.systemId === id))), [id]);

  useEffect(() => {
    let alive = true;
    setSystem(null);
    setLoadError(null);
    setExecution(null);
    api
      .system(id)
      .then((s) => {
        if (!alive) return;
        setSystem(s);
        setValues(initialValues(s.inputs));
      })
      .catch((err) => alive && err.status !== 401 && setLoadError(err.status === 404 ? 'This system does not exist.' : err.message));
    return () => {
      alive = false;
      pollAbort.current?.abort();
    };
  }, [id]);

  // Show a run from this session's history when opened via ?run=<id>.
  const runParam = params.get('run');
  useEffect(() => {
    if (!runParam || running) return;
    const entry = loadHistory().find((h) => h.id === runParam);
    if (entry) setExecution(entry);
  }, [runParam]); // eslint-disable-line react-hooks/exhaustive-deps

  const finish = useCallback(
    (exec) => {
      recordExecution(exec);
      if (exec.status === 'completed') toast.success(`${exec.systemName} completed`, `Finished in ${formatDuration(exec.durationMs)}.`);
      else toast.error(`${exec.systemName} failed`, exec.error?.message);
    },
    [toast],
  );

  const poll = useCallback(
    async (execId) => {
      pollAbort.current?.abort();
      const controller = new AbortController();
      pollAbort.current = controller;
      const started = Date.now();
      let networkErrors = 0;
      while (!controller.signal.aborted) {
        await new Promise((r) => setTimeout(r, pollDelay(started)));
        if (controller.signal.aborted) return;
        try {
          const exec = await api.execution(execId, controller.signal);
          networkErrors = 0;
          setExecution(exec);
          if (STOP_POLLING.has(exec.status)) {
            if (TERMINAL.has(exec.status)) finish(exec);
            return;
          }
        } catch (err) {
          if (err.name === 'AbortError') return;
          if (err.status === 404 || err.status === 401 || ++networkErrors >= 5) {
            const failed = {
              id: execId,
              systemId: id,
              systemName: system?.name,
              status: 'failed',
              createdAt: new Date(started).toISOString(),
              finishedAt: new Date().toISOString(),
              durationMs: Date.now() - started,
              error: { message: `Lost track of this run: ${err.message}. It may still be running in n8n.` },
            };
            setExecution(failed);
            finish(failed);
            return;
          }
        }
      }
    },
    [finish, id, system?.name],
  );

  const submit = async () => {
    const errors = validateClient(system.inputs, values);
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      toast.error('Check the form', 'Some fields need attention.');
      return;
    }
    if (runParam) setParams({}, { replace: true });
    setExecution({ status: 'pending', createdAt: new Date().toISOString(), systemName: system.name });
    try {
      const exec = await api.run(system.id, toPayload(system.inputs, values));
      setExecution(exec);
      if (TERMINAL.has(exec.status)) finish(exec);
      else if (exec.status !== 'waiting') poll(exec.id);
    } catch (err) {
      const fe = err.data?.fieldErrors;
      if (fe) setFieldErrors(fe);
      const detail = fe && Object.entries(fe).map(([k, v]) => `${k}: ${v}`).join('; ');
      const message = err.data?.issues?.join(' ') || (detail ? `${err.message} ${detail}` : err.message);
      setExecution({ status: 'failed', createdAt: new Date().toISOString(), durationMs: 0, error: { message } });
      toast.error('Could not start the workflow', message);
    }
  };

  const submitStep = async () => {
    const { inputs } = execution.step;
    const errors = validateClient(inputs, stepValues);
    setStepErrors(errors);
    if (Object.keys(errors).length) return;
    try {
      const exec = await api.continue(execution.id, toPayload(inputs, stepValues));
      setExecution(exec);
      if (TERMINAL.has(exec.status)) finish(exec);
      else if (exec.status !== 'waiting') poll(exec.id);
    } catch (err) {
      const fe = err.data?.fieldErrors;
      if (fe) setStepErrors(fe);
      const detail = fe && Object.entries(fe).map(([k, v]) => `${k}: ${v}`).join('; ');
      toast.error('Could not send this step', detail ? `${err.message} ${detail}` : err.message);
    }
  };

  const reset = () => {
    pollAbort.current?.abort();
    setExecution(null);
    setFieldErrors({});
    setValues(initialValues(system.inputs));
    if (runParam) setParams({}, { replace: true });
  };

  const notReady = useMemo(() => system && !system.ready, [system]);
  const tab = params.get('tab') || 'run';
  const setTab = (t) => setParams(t === 'run' ? {} : { tab: t }, { replace: true });

  if (loadError) {
    return (
      <div className="page">
        <Link to="/" className="back">
          <Icon name="arrowLeft" size={16} /> Overview
        </Link>
        <div className="alert alert-error">
          <Icon name="x" /> {loadError}
        </div>
      </div>
    );
  }
  if (!system) {
    return (
      <div className="center-block">
        <span className="spinner" aria-label="Loading" />
      </div>
    );
  }

  const scheduled = system.trigger === 'schedule';
  const tabs = [
    { id: 'run', label: scheduled ? 'Overview' : 'Run', icon: scheduled ? 'clock' : 'play' },
    system.about && { id: 'about', label: 'How it works', icon: 'book' },
    system.diagram && { id: 'diagram', label: 'Workflow diagram', icon: 'diagram' },
    !scheduled && { id: 'history', label: 'History', icon: 'history', count: history.length },
  ].filter(Boolean);

  return (
    <div className="page" style={{ '--accent': system.accent }}>
      <header className="service-head">
        <span className="service-icon lg">
          <Icon name={system.icon} size={28} />
        </span>
        <div className="service-head-text">
          {system.group && <p className="eyebrow">{system.group}</p>}
          <h1>{system.name}</h1>
          {system.description && <p className="muted">{system.description}</p>}
        </div>
        <span className={`pill ${system.ready ? 'pill-ok' : 'pill-warn'}`}>
          <Icon name={system.ready ? 'check' : 'alert'} size={13} />
          {system.ready ? 'Ready' : 'Setup needed'}
        </span>
      </header>

      <div className="tabs" role="tablist" aria-label="Service sections">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} size={16} />
            {t.label}
            {t.count > 0 && <span className="count">{t.count}</span>}
          </button>
        ))}
      </div>

      {tab === 'run' && scheduled && (
        <section className="panel scheduled-panel">
          <span className="scheduled-icon">
            <Icon name="clock" size={22} />
          </span>
          <div>
            <h2>Runs automatically</h2>
            <p className="muted">{system.schedule || 'On a schedule'} in n8n. There is nothing to fill in here.</p>
            {system.about?.summary && <p>{system.about.summary}</p>}
            <p className="muted small">See the “How it works” tab for the steps.</p>
          </div>
        </section>
      )}

      {tab === 'run' && !scheduled && (
        <>
          {notReady && (
            <div className="alert alert-warn">
              <Icon name="alert" />
              <div>
                <strong>This service cannot run yet.</strong>
                <ul>
                  {system.issues.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
          {system.notes.map((n) => (
            <div key={n} className="alert alert-info">
              <Icon name="info" /> <span>{n}</span>
            </div>
          ))}

          <div className="run-grid">
            <section className="panel">
              <div className="panel-head">
                <h2>Details</h2>
                <span className="muted small">
                  <span className="req">*</span> required
                </span>
              </div>
              <DynamicForm
                inputs={system.inputs}
                values={values}
                errors={fieldErrors}
                disabled={Boolean(running) || notReady}
                busy={Boolean(busy) && !execution?.stepNumber}
                canSubmit={!notReady}
                submitLabel={busy && !execution?.stepNumber ? 'Running…' : system.submitLabel || 'Run workflow'}
                onChange={(name, v) => {
                  setValues((prev) => ({ ...prev, [name]: v }));
                  if (fieldErrors[name]) setFieldErrors(({ [name]: _, ...rest }) => rest);
                }}
                onSubmit={submit}
              />
            </section>

            <section className="panel result-panel" aria-live="polite">
              <div className="panel-head">
                <h2>Result</h2>
                {execution && (TERMINAL.has(execution.status) || waiting) && (
                  <button className="btn btn-ghost btn-sm" onClick={reset}>
                    {waiting ? 'Cancel' : 'New run'}
                  </button>
                )}
              </div>

              {!execution && (
                <div className="result-empty">
                  <span className="result-empty-icon">
                    <Icon name="play" size={22} />
                  </span>
                  <p>Fill in the details and press “{system.submitLabel || 'Run workflow'}”.</p>
                  <p className="muted small">Status and the workflow’s response will appear here.</p>
                </div>
              )}

              {execution && (
                <>
                  <StatusTimeline execution={execution} />
                  {waiting && (
                    <div className="step-card">
                      <p className="step-label">Step {execution.stepNumber + 1}</p>
                      {execution.step.title && <h3>{execution.step.title}</h3>}
                      {execution.step.description && <p className="muted pre-line">{execution.step.description}</p>}
                      <DynamicForm
                        inputs={execution.step.inputs}
                        values={stepValues}
                        errors={stepErrors}
                        onChange={(name, v) => setStepValues((prev) => ({ ...prev, [name]: v }))}
                        onSubmit={submitStep}
                        submitLabel={execution.step.buttonLabel || 'Continue'}
                      />
                    </div>
                  )}
                  {execution.status === 'failed' && execution.error && (
                    <div className="alert alert-error">
                      <Icon name="x" />
                      <span>
                        <strong>Run failed.</strong> {execution.error.message}
                      </span>
                    </div>
                  )}
                  {execution.notices?.map((n) => (
                    <div key={n} className="alert alert-warn">
                      <Icon name="alert" /> <span>{n}</span>
                    </div>
                  ))}
                  {execution.status === 'completed' &&
                    (execution.output ? (
                      <OutputViewer output={execution.output} baseName={`${system.id}-${(execution.id || 'run').slice(0, 8)}`} />
                    ) : execution.outputDropped ? (
                      <p className="muted">The output was too large to keep in this session’s history.</p>
                    ) : null)}
                </>
              )}
            </section>
          </div>
        </>
      )}

      {tab === 'about' && system.about && (
        <section className="panel">
          <AboutView about={system.about} />
        </section>
      )}

      {tab === 'diagram' && system.diagram && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>{system.group || system.name}</h2>
              <p className="muted small">Read-only copy of the n8n canvas. Hover a step for its full name.</p>
            </div>
          </div>
          <DiagramView diagram={system.diagram} />
        </section>
      )}

      {tab === 'history' && (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Runs in this session</h2>
              <p className="muted small">Kept in this browser tab only.</p>
            </div>
            {history.length > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={() => clearHistory(id)}>
                Clear
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="muted">No runs yet in this browser tab.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Started</th>
                    <th>Status</th>
                    <th>Duration</th>
                    <th>Result</th>
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id} className={execution?.id === h.id ? 'row-active' : undefined}>
                      <td>{formatTime(h.createdAt)}</td>
                      <td>
                        <StatusBadge status={h.status} />
                      </td>
                      <td>{formatDuration(h.durationMs)}</td>
                      <td className="muted truncate">{h.error?.message || h.output?.data?.title || '–'}</td>
                      <td className="right">
                        <button className="btn btn-ghost btn-sm" disabled={Boolean(running)} onClick={() => setParams({ run: h.id }, { replace: true })}>
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
