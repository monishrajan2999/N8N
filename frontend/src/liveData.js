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

/** Live counters from the server (polled). Failing quietly keeps the cards usable. */
export function useStats() {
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
