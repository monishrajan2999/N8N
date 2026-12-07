import { useEffect, useState } from 'react';
import { api } from './api.js';
import { loadHistory, subscribeHistory } from './history.js';

const POLL_MS = 15_000;

/** Run history kept for this browser tab. */
export function useHistory() {
  const [history, setHistory] = useState(loadHistory);
  useEffect(() => subscribeHistory(() => setHistory(loadHistory())), []);
  return history;
}

/** Polls a loader; returns { data, error, loading }. Keeps the last good data if a later poll fails. */
function usePolled(load, ms = POLL_MS) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  useEffect(() => {
    let alive = true;
    const run = () =>
      load()
        .then((data) => alive && setState({ data, error: null, loading: false }))
        .catch((err) => alive && setState((s) => ({ ...s, error: err.message || 'Request failed', loading: false })));
    run();
    const t = setInterval(run, ms);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [load, ms]);
  return state;
}

/** Live counters from the server, with load/error state. */
export function useStatsState() {
  return usePolled(api.stats);
}

/** Live counters only (null until loaded). Failing quietly keeps the cards usable. */
export function useStats() {
  return useStatsState().data;
}

/** This user's recent executions from the server (in memory there; they expire). */
export function useExecutions() {
  return usePolled(api.executions);
}
