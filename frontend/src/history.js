// Temporary run history kept in the browser tab's sessionStorage.
// It disappears when the tab closes. There is no permanent history by design.

const KEY = 'workflow-hub.history.v1';
const MAX_ENTRIES = 30;
const MAX_OUTPUT_CHARS = 60_000;
const EVENT = 'workflow-hub:history';

export function loadHistory() {
  try {
    const list = JSON.parse(sessionStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function save(list) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // Storage full: drop stored outputs and keep the summaries.
    try {
      sessionStorage.setItem(KEY, JSON.stringify(list.map((e) => ({ ...e, output: null, outputDropped: true }))));
    } catch {
      /* give up silently */
    }
  }
  window.dispatchEvent(new Event(EVENT));
}

export function recordExecution(exec) {
  if (!exec?.id) return;
  let output = exec.output ?? null;
  let outputDropped = false;
  if (output && JSON.stringify(output).length > MAX_OUTPUT_CHARS) {
    output = null;
    outputDropped = true;
  }
  const entry = {
    id: exec.id,
    systemId: exec.systemId,
    systemName: exec.systemName,
    status: exec.status,
    createdAt: exec.createdAt,
    finishedAt: exec.finishedAt,
    durationMs: exec.durationMs,
    error: exec.error ?? null,
    notices: exec.notices ?? [],
    output,
    outputDropped,
  };
  const list = loadHistory().filter((e) => e.id !== exec.id);
  list.unshift(entry);
  save(list.slice(0, MAX_ENTRIES));
}

export function clearHistory(systemId) {
  save(systemId ? loadHistory().filter((e) => e.systemId !== systemId) : []);
}

export function subscribeHistory(fn) {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
}
