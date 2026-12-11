import fs from 'node:fs';
import path from 'node:path';

const pad = (n) => String(n).padStart(2, '0');
/** Local calendar day as YYYY-MM-DD. */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const empty = () => ({ executed: 0, completed: 0, failed: 0, hourly: new Array(24).fill(0), bySystem: {} });

/**
 * Daily run counts kept in backend/data/stats.json, so the dashboard shows trends and survives restarts.
 * Counts only, never inputs or outputs. Keeps 45 days. Pass no directory to keep it in memory (tests).
 */
export function createHistory(dir) {
  const file = dir ? path.join(dir, 'stats.json') : null;
  let days = {};
  if (file) {
    try {
      days = JSON.parse(fs.readFileSync(file, 'utf8')).days ?? {};
    } catch {
      days = {};
    }
  }
  let timer = null;
  const persist = () => {
    timer = null;
    if (!file) return;
    try {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const keep = Object.keys(days).sort().slice(-45);
      days = Object.fromEntries(keep.map((k) => [k, days[k]]));
      fs.writeFileSync(`${file}.tmp`, JSON.stringify({ days }));
      fs.renameSync(`${file}.tmp`, file);
    } catch {
      /* statistics are optional */
    }
  };

  return {
    get: (key) => days[key] ?? null,
    save(key, snap) {
      days[key] = snap;
      if (!timer) {
        timer = setTimeout(persist, 1500);
        timer.unref?.();
      }
    },
    /** The last `n` days, oldest first, zero-filled where nothing ran. */
    range(n) {
      const out = [];
      for (let i = n - 1; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = dayKey(d);
        out.push({ date: key, ...(days[key] ?? empty()) });
      }
      return out;
    },
  };
}
