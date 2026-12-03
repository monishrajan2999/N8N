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
