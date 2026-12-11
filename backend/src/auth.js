import crypto from 'node:crypto';
import { createProfiles } from './profiles.js';
import { verifyTotp } from './totp.js';

/**
 * Stateless authentication without a database:
 *  - Users and scrypt password hashes come from the APP_USERS env variable.
 *  - A login issues an HMAC-signed, expiring session cookie (no server-side session store).
 *  - Scripts can use the X-API-Key header with a key from APP_API_KEYS.
 */

export const SESSION_COOKIE = 'n8nhub_session';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt.${salt.toString('hex')}.${hash.toString('hex')}`;
}

export function verifyPassword(password, stored) {
  const parts = String(stored || '').split('.');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const salt = Buffer.from(parts[1], 'hex');
  const expected = Buffer.from(parts[2], 'hex');
  if (!salt.length || !expected.length) return false;
  const actual = crypto.scryptSync(String(password), salt, expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function sign(payload, secret) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const mac = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${mac}`;
}

function verifyToken(token, secret) {
  const [body, mac] = String(token).split('.');
  if (!body || !mac) return null;
  const expected = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  if (!safeEqual(mac, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (typeof payload.exp !== 'number' || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

const MAX_FAILS = 5;
const LOCK_MS = 5 * 60_000;

export function createAuth(config, profiles = createProfiles(null)) {
  const { auth } = config;
  // Used so that unknown usernames take as long to reject as wrong passwords.
  const dummyHash = hashPassword(crypto.randomBytes(12).toString('hex'));
  // Failed sign-ins per username, in memory. Five misses lock that name for five minutes.
  const fails = new Map();

  const storedHash = (user) => profiles.passwordHash(user) ?? auth.users.get(user);
  const lockLeft = (user) => {
    const f = fails.get(user);
    return f?.until && f.until > Date.now() ? f.until - Date.now() : 0;
  };
  function recordFail(user) {
    if (fails.size > 1000) fails.clear();
    const f = fails.get(user) ?? { count: 0, until: 0 };
    f.count += 1;
    if (f.count >= MAX_FAILS) {
      f.until = Date.now() + LOCK_MS;
      f.count = 0;
    }
    fails.set(user, f);
  }

  function identify(req) {
    if (!auth.enabled) return { user: 'anonymous', via: 'none' };

    const key = req.get('x-api-key');
    if (key && auth.apiKeys.some((k) => safeEqual(k, key))) {
      return { user: 'api-key', via: 'api-key' };
    }

    const token = req.cookies?.[SESSION_COOKIE];
    if (token) {
      const payload = verifyToken(token, auth.sessionSecret);
      if (payload && (auth.users.has(payload.u) || profiles.isRegistered(payload.u)) && (payload.v ?? 0) === profiles.sessionVersion(payload.u)) {
        return { user: payload.u, via: 'session' };
      }
    }
    return null;
  }

  function cookieOptions() {
    return {
      httpOnly: true,
      sameSite: 'strict',
      secure: auth.cookieSecure,
      path: '/',
    };
  }

  function issue(res, username) {
    const token = sign({ u: username, v: profiles.sessionVersion(username), exp: Date.now() + auth.sessionTtlMs }, auth.sessionSecret);
    res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: auth.sessionTtlMs });
  }

  return {
    identify,
    issue,
    clearFails: (user) => fails.delete(user),
    checkPassword: (user, password) => {
      const stored = storedHash(user);
      return verifyPassword(String(password ?? ''), stored ?? dummyHash) && stored !== undefined;
    },

    requireAuth(req, res, next) {
      const identity = identify(req);
      if (!identity) return res.status(401).json({ error: 'Authentication required.' });
      req.identity = identity;
      next();
    },

    login(req, res) {
      if (!auth.enabled) return res.json({ authenticated: true, user: 'anonymous' });
      const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
      if (!username || !password || username.length > 100 || password.length > 1000) {
        return res.status(400).json({ error: 'Username and password are required.' });
      }
      const wait = lockLeft(username);
      if (wait) {
        const mins = Math.ceil(wait / 60_000);
        return res.status(429).json({ error: `Too many failed attempts. Try again in ${mins} minute${mins === 1 ? '' : 's'}.` });
      }
      const stored = storedHash(username);
      const ok = verifyPassword(password, stored ?? dummyHash) && stored !== undefined;
      if (!ok) {
        recordFail(username);
        return res.status(401).json({ error: 'Invalid username or password.' });
      }

      // Two-step verification: password was right, now the authenticator code (or a recovery code).
      const t = profiles.totp(username);
      if (t?.enabled) {
        if (!code) return res.status(401).json({ error: 'Enter the 6-digit code from your authenticator app.', otpRequired: true });
        const counter = verifyTotp(t.secret, code);
        const fresh = counter !== null && counter > (t.lastCounter ?? 0);
        if (fresh) profiles.markTotpUsed(username, counter);
        if (!fresh && !profiles.useRecoveryCode(username, code)) {
          recordFail(username);
          return res.status(401).json({ error: 'That code is not valid. Try the next code or use a recovery code.', otpRequired: true });
        }
      }

      fails.delete(username);
      issue(res, username);
      res.json({ authenticated: true, user: username });
    },

    logout(req, res) {
      res.clearCookie(SESSION_COOKIE, cookieOptions());
      res.json({ authenticated: false });
    },
  };
}
