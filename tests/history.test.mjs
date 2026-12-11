import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHistory, dayKey } from '../backend/src/statsHistory.js';
import { ExecutionStore } from '../backend/src/executions.js';

test('history returns 7 zero-filled days, newest last', () => {
  const r = createHistory(null).range(7);
  assert.equal(r.length, 7);
  assert.equal(r.at(-1).date, dayKey());
  assert.equal(r[0].executed, 0);
});

test('today counts survive a restart', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hist-'));
  const opts = { maxStored: 10, ttlMs: 60_000, maxConcurrent: 2 };
  const a = new ExecutionStore({ ...opts, history: createHistory(dir) });
  a.create({ systemId: 's1', systemName: 'S1', user: 'u', inputKeys: [] });
  a.create({ systemId: 's1', systemName: 'S1', user: 'u', inputKeys: [] });
  await new Promise((r) => setTimeout(r, 1700)); // history writes after a short delay
  const b = new ExecutionStore({ ...opts, history: createHistory(dir) });
  assert.equal(b.todayStats().executed, 2);
  assert.equal(b.historyRange(7).at(-1).executed, 2);
  fs.rmSync(dir, { recursive: true, force: true });
});
