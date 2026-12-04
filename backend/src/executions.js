import crypto from 'node:crypto';

/**
 * In-memory execution tracking. Nothing is persisted: records expire after a TTL,
 * are capped in number, and are lost on restart. This is deliberate (no database).
 *
 * Status flow: pending (waiting for a free slot) -> running (n8n called)
 *              -> completed | failed
 * Multi-page n8n forms add: running -> waiting (next page needs the user) -> running ...
 */
export class ExecutionStore {
  constructor({ maxStored, ttlMs, maxConcurrent, maxQueued }) {
    this.items = new Map();
    // Server-only data per execution (e.g. n8n's signed form-waiting URL). Never sent to clients.
    this.internal = new Map();
    this.maxStored = maxStored;
    this.ttlMs = ttlMs;
    this.maxConcurrent = maxConcurrent;
    this.maxQueued = maxQueued ?? maxConcurrent * 5;
    this.running = 0;
    this.queue = [];
    // Daily counters (in memory, last 7 days). They outlive the record TTL but not a restart.
    this.days = new Map();
    // Per-workflow totals since the server started: counts and the latest finished run.
    this.totals = new Map();
  }

  create({ systemId, systemName, user, inputKeys }) {
    this.prune();
    const exec = {
      id: crypto.randomUUID(),
      systemId,
      systemName,
      user,
      status: 'pending',
      inputKeys,
      createdAt: new Date().toISOString(),
      startedAt: null,
      finishedAt: null,
      durationMs: null,
      output: null,
      error: null,
      notices: [],
      step: null,
      stepNumber: 0,
    };
    this.items.set(exec.id, exec);
    return exec;
  }

  canAccept() {
    return this.running < this.maxConcurrent || this.queue.length < this.maxQueued;
  }

  /** Resolves when a slot is free; the execution stays "pending" until then. */
  acquire() {
    if (this.running < this.maxConcurrent) {
      this.running++;
      return Promise.resolve();
    }
    return new Promise((resolve) => this.queue.push(resolve));
  }

  release() {
    const next = this.queue.shift();
    if (next) next();
    else this.running--;
  }

  markRunning(exec) {
    exec.status = 'running';
    exec.step = null;
    exec.startedAt ||= new Date().toISOString();
  }

  markWaiting(exec, step) {
    exec.status = 'waiting';
    exec.stepNumber += 1;
    exec.step = step;
    exec.waitingSince = new Date().toISOString();
  }

  complete(exec, output, notices = []) {
    exec.status = 'completed';
    exec.output = output;
    exec.notices.push(...notices);
    this.#finish(exec);
  }

  fail(exec, error) {
    exec.status = 'failed';
    exec.error = error;
    this.#finish(exec);
  }

  #finish(exec) {
    exec.step = null;
    this.internal.delete(exec.id);
    exec.finishedAt = new Date().toISOString();
    exec.durationMs = Date.parse(exec.finishedAt) - Date.parse(exec.startedAt || exec.createdAt);
    this.#tally(exec);
  }

  static dayKey(date = new Date()) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  }

  #tally(exec) {
    const when = new Date(exec.finishedAt);
    const key = ExecutionStore.dayKey(when);
    let day = this.days.get(key);
    if (!day) {
      day = { completed: 0, failed: 0, hourly: Array(24).fill(0), bySystem: {} };
      this.days.set(key, day);
      for (const old of [...this.days.keys()].sort().slice(0, -7)) this.days.delete(old);
    }
    const ok = exec.status === 'completed';
    const t = this.totals.get(exec.systemId) ?? { completed: 0, failed: 0, lastAt: null, lastStatus: null };
    t[ok ? 'completed' : 'failed'] += 1;
    t.lastAt = exec.finishedAt;
    t.lastStatus = exec.status;
    this.totals.set(exec.systemId, t);
    day[ok ? 'completed' : 'failed'] += 1;
    day.hourly[when.getHours()] += 1;
    const sys = (day.bySystem[exec.systemId] ||= { name: exec.systemName, completed: 0, failed: 0 });
    sys[ok ? 'completed' : 'failed'] += 1;
  }

  /** Counts for today plus runs still in progress right now. */
  todayStats() {
    this.prune();
    const day = this.days.get(ExecutionStore.dayKey()) ?? { completed: 0, failed: 0, hourly: Array(24).fill(0), bySystem: {} };
    const active = [...this.items.values()].filter((e) => ['pending', 'running', 'waiting'].includes(e.status)).length;
    const systems = {};
    for (const [id, t] of this.totals) systems[id] = { ...t, active: 0 };
    for (const e of this.items.values()) {
      if (!['pending', 'running', 'waiting'].includes(e.status)) continue;
      const row = (systems[e.systemId] ||= { completed: 0, failed: 0, lastAt: null, lastStatus: null, active: 0 });
      row.active += 1;
    }
    return { date: ExecutionStore.dayKey(), total: day.completed + day.failed, ...day, active, systems };
  }

  get(id) {
    this.prune();
    return this.items.get(id) ?? null;
  }

  list(user) {
    this.prune();
    return [...this.items.values()]
      .filter((e) => e.user === user)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(summary);
  }

  prune() {
    const cutoff = Date.now() - this.ttlMs;
    for (const [id, e] of this.items) {
      const last = e.finishedAt || e.waitingSince;
      if (last && Date.parse(last) < cutoff) {
        this.items.delete(id);
        this.internal.delete(id);
      }
    }
    if (this.items.size > this.maxStored) {
      const finished = [...this.items.values()]
        .filter((e) => e.finishedAt)
        .sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
      for (const e of finished) {
        if (this.items.size <= this.maxStored) break;
        this.items.delete(e.id);
      }
    }
  }
}

export function summary(e) {
  return {
    id: e.id,
    systemId: e.systemId,
    systemName: e.systemName,
    status: e.status,
    createdAt: e.createdAt,
    startedAt: e.startedAt,
    finishedAt: e.finishedAt,
    durationMs: e.durationMs,
    outputKind: e.output?.kind ?? null,
    error: e.error ? { message: e.error.message, code: e.error.code } : null,
  };
}

export function toPublic(e) {
  const { user, ...rest } = e;
  return structuredClone(rest);
}
