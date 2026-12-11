import crypto from 'node:crypto';

const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();

/**
 * Six-digit one-time codes kept in memory. A code lives 10 minutes, allows 5 wrong guesses, can be
 * re-sent once a minute, and a key may be sent at most 5 codes an hour. Restarting the server drops them.
 */
export function createOtpStore({ ttlMs = 10 * 60_000, maxAttempts = 5, resendMs = 60_000, perHour = 5, now = () => Date.now() } = {}) {
  const items = new Map();
  const sends = new Map();

  const sweep = () => {
    const t = now();
    for (const [k, v] of items) if (v.expires < t) items.delete(k);
    if (sends.size > 2000) sends.clear();
  };

  return {
    /** Returns { code } or { error: 'wait' | 'limit' }. `payload` is kept until the code is verified. */
    issue(key, payload = null) {
      sweep();
      const t = now();
      const cur = items.get(key);
      if (cur && t - cur.sentAt < resendMs) return { error: 'wait', waitSec: Math.ceil((resendMs - (t - cur.sentAt)) / 1000) };
      const recent = (sends.get(key) ?? []).filter((x) => t - x < 3_600_000);
      if (recent.length >= perHour) return { error: 'limit' };
      recent.push(t);
      sends.set(key, recent);
      const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
      items.set(key, { hash: sha(`${key}:${code}`), payload, expires: t + ttlMs, sentAt: t, attempts: 0 });
      return { code };
    },

    /** { ok: true, payload } or { ok: false, reason: 'none' | 'expired' | 'locked' | 'wrong', left } */
    check(key, code) {
      const it = items.get(key);
      if (!it) return { ok: false, reason: 'none' };
      if (it.expires < now()) {
        items.delete(key);
        return { ok: false, reason: 'expired' };
      }
      if (it.attempts >= maxAttempts) return { ok: false, reason: 'locked', left: 0 };
      const given = sha(`${key}:${String(code ?? '').trim()}`);
      if (crypto.timingSafeEqual(given, it.hash)) return { ok: true, payload: it.payload };
      it.attempts += 1;
      if (it.attempts >= maxAttempts) {
        items.delete(key);
        return { ok: false, reason: 'locked', left: 0 };
      }
      return { ok: false, reason: 'wrong', left: maxAttempts - it.attempts };
    },

    consume: (key) => items.delete(key),
  };
}
