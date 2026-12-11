import { subscribeHistory } from './history.js';
import { useEffect, useState } from 'react';
import { api } from './api.js';

const POLL_MS = 5_000;

/** Today's workflow counts from the server, refreshed every few seconds. */
export function useStats() {
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .stats()
        .then((d) => {
          if (alive) {
            setStats(d.today);
            setHistory(d.history ?? null);
            setError(null);
          }
        })
        .catch((e) => alive && e.status !== 401 && setError(e.message));
    load();
    const t = setInterval(load, POLL_MS);
    // A run just recorded or finished in this tab: refresh the counters at once.
    const off = subscribeHistory(() => setTimeout(load, 400));
    const vis = () => !document.hidden && load();
    document.addEventListener('visibilitychange', vis);
    return () => {
      alive = false;
      clearInterval(t);
      off();
      document.removeEventListener('visibilitychange', vis);
    };
  }, []);
  return { stats, history, error };
}
