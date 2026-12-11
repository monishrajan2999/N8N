import crypto from 'node:crypto';
import { dayKey } from './statsHistory.js';

/**
 * In-memory execution tracking. Nothing is persisted: records expire after a TTL,
 * are capped in number, and are lost on restart. This is deliberate (no database).
 *
 * Status flow: pending (waiting for a free slot) -> running (n8n called)
 *              -> completed | failed
 * Multi-page n8n forms add: running -> waiting (next page needs the user) -> running ...
 */
export class ExecutionStore {
  constructor({ maxStored, ttlMs, maxConcurrent, maxQueued, history = null }) {
    this.history = history;
    this.items = new Map();
    // Server-only data per execution (e.g. n8n's signed form-waiting URL). Never sent to clients.
    this.internal = new Map();
    this.maxStored = maxStored;
    this.ttlMs = ttlMs;
    this.maxConcurrent = maxConcurrent;
    this.maxQueued = maxQueued ?? maxConcurrent * 5;
    this.running = 0;
    this.queue = [];
    // Daily counters live apart from the (pruned) execution records, so "today" stays correct for the whole day.
    this.day = this.#newDay();
    this.events = [];
    // A restart in the middle of the day keeps that day's counts.
    const saved = history?.get(this.day.key);
    if (saved) Object.assign(this.day, { executed: saved.executed, completed: saved.completed, failed: saved.failed, hourly: [...saved.hourly], bySystem: structuredClone(saved.bySystem) });
  }

  #newDay() {
    const d = new Date();
    return { key: dayKey(d), date: d.toDateString(), hourly: new Array(24).fill(0), bySystem: {}, executed: 0, completed: 0, failed: 0 };
  }

  #today() {
    if (this.day.date !== new Date().toDateString()) this.day = this.#newDay();
    return this.day;
  }

  #sys(day, exec) {
    return (day.bySystem[exec.systemId] ||= { name: exec.systemName, executed: 0, completed: 0, failed: 0 });
  }

  #save(day) {
    this.history?.save(day.key, { executed: day.executed, completed: day.completed, failed: day.failed, hourly: [...day.hourly], bySystem: day.bySystem });
  }

  historyRange(n = 7) {
    this.#today();
    return this.history ? this.history.range(n) : [];
  }

  #event(exec, status) {
    this.events.unshift({ id: exec.id, systemId: exec.systemId, systemName: exec.systemName, status, at: new Date().toISOString() });
    if (this.events.length > 40) this.events.length = 40;
  }

  /** Today's totals across all users. Counts only: no inputs or outputs. */
  todayStats() {
    const day = this.#today();
    const live = { running: 0, bySystem: {} };
    for (const e of this.items.values()) {
      if (e.status === 'pending' || e.status === 'running' || e.status === 'waiting') {
        live.running++;
        live.bySystem[e.systemId] = (live.bySystem[e.systemId] || 0) + 1;
      }
    }
    const bySystem = {};
    for (const [id, v] of Object.entries(day.bySystem)) bySystem[id] = { ...v, running: live.bySystem[id] || 0 };
    for (const [id, n] of Object.entries(live.bySystem)) if (!bySystem[id]) bySystem[id] = { name: id, executed: 0, completed: 0, failed: 0, running: n };
    return {
      date: new Date().toISOString().slice(0, 10),
      executed: day.executed,
      completed: day.completed,
      failed: day.failed,
      running: live.running,
      hourly: [...day.hourly],
      bySystem,
      recent: this.events.slice(0, 20),
    };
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
    const day = this.#today();
    day.executed++;
    day.hourly[new Date().getHours()]++;
    this.#sys(day, exec).executed++;
    this.#save(day);
    this.#event(exec, 'started');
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
    const day = this.#today();
    const bucket = exec.status === 'failed' ? 'failed' : 'completed';
    day[bucket]++;
    this.#sys(day, exec)[bucket]++;
    this.#save(day);
    this.#event(exec, bucket);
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
