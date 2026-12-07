import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

const SystemsContext = createContext({ systems: null, error: null, reload: () => {} });

/** Loads the list of services once for the sidebar, dashboard and breadcrumbs. */
export function SystemsProvider({ children }) {
  const [systems, setSystems] = useState(null);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    try {
      setSystems(await api.systems());
      setError(null);
    } catch (err) {
      if (err.status !== 401) setError(err.message);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return <SystemsContext.Provider value={{ systems, error, reload }}>{children}</SystemsContext.Provider>;
}

export const useSystems = () => useContext(SystemsContext);

/** Systems from the same n8n workflow, in server order: [[group, systems[]], ...] */
export function groupSystems(systems) {
  const groups = new Map();
  for (const s of systems || []) {
    const key = s.group || 'Other';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(s);
  }
  return [...groups.entries()];
}

export const DOMAINS = ['Healthcare', 'Education', 'Manufacturing'];

/** Systems split by domain: { Healthcare: [...], Education: [...] } */
export function bySystemDomain(systems) {
  const out = Object.fromEntries(DOMAINS.map((d) => [d, []]));
  for (const s of systems || []) (out[s.domain] ?? out[DOMAINS[0]]).push(s);
  return out;
}
