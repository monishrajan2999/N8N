import crypto from 'node:crypto';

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

export function createAuth(config, profiles = null) {
  const { auth } = config;
  // Used so that unknown usernames take as long to reject as wrong passwords.
  const dummyHash = hashPassword(crypto.randomBytes(12).toString('hex'));

  function identify(req) {
    if (!auth.enabled) return { user: 'anonymous', via: 'none' };

    const key = req.get('x-api-key');
    if (key && auth.apiKeys.some((k) => safeEqual(k, key))) {
      return { user: 'api-key', via: 'api-key' };
    }

    const token = req.cookies?.[SESSION_COOKIE];
    if (token) {
      const payload = verifyToken(token, auth.sessionSecret);
      if (payload && auth.users.has(payload.u)) return { user: payload.u, via: 'session' };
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

  return {
    identify,

    /** Checks a password against the current hash (changed password first, else APP_USERS). */
    checkPassword(username, password) {
      const stored = profiles?.passwordHash(username) ?? auth.users.get(username);
      return stored !== undefined && verifyPassword(String(password), stored);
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
      if (!username || !password || username.length > 100 || password.length > 1000) {
        return res.status(400).json({ error: 'Username and password are required.' });
      }
      const known = auth.users.has(username);
      const stored = known ? (profiles?.passwordHash(username) ?? auth.users.get(username)) : undefined;
      const ok = verifyPassword(password, stored ?? dummyHash) && stored !== undefined;
      if (!ok) return res.status(401).json({ error: 'Invalid username or password.' });

      const token = sign({ u: username, exp: Date.now() + auth.sessionTtlMs }, auth.sessionSecret);
      res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: auth.sessionTtlMs });
      res.json({ authenticated: true, user: username });
    },

    logout(req, res) {
      res.clearCookie(SESSION_COOKIE, cookieOptions());
      res.json({ authenticated: false });
    },
  };
}
