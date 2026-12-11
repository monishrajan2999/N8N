import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

export const BACKEND_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Load backend/.env no matter which directory the process was started from.
// Variables already set in the real environment win over the file.
dotenv.config({ path: path.join(BACKEND_ROOT, '.env'), quiet: true });

function bool(value, fallback) {
  if (value === undefined || String(value).trim() === '') return fallback;
  return /^(1|true|yes|on)$/i.test(String(value).trim());
}

function int(value, fallback) {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function list(value) {
  return String(value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** APP_USERS="alice:scrypt.<salt>.<hash>,bob:scrypt.<salt>.<hash>" */
export function parseUsers(raw) {
  const users = new Map();
  for (const entry of list(raw)) {
    const i = entry.indexOf(':');
    if (i <= 0 || i === entry.length - 1) {
      throw new Error('Each APP_USERS entry must look like username:scrypt.<salt>.<hash>');
    }
    users.set(entry.slice(0, i), entry.slice(i + 1));
  }
  return users;
}

export function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV || 'development';
  const problems = [];

  let users = new Map();
  try {
    users = parseUsers(env.APP_USERS);
  } catch (err) {
    problems.push(err.message);
  }

  const config = {
    nodeEnv,
    isProd: nodeEnv === 'production',
    port: int(env.PORT, 4000),
    appName: (env.APP_NAME || 'Workflow Hub').slice(0, 80),
    // Optional: show only systems of this group (e.g. "Education Dept") and brand the UI.
    appGroup: (env.APP_GROUP || '').trim(),
    appTheme: (env.APP_THEME || '').trim().toLowerCase(),
    // Announcements for the home page ticker, separated by |
    appNews: String(env.APP_NEWS || '').split('|').map((s) => s.trim()).filter(Boolean).slice(0, 20),
    appTagline: (env.APP_TAGLINE || '').trim().slice(0, 160),
    trustProxy: int(env.TRUST_PROXY, 0),
    corsOrigins: list(env.CORS_ORIGINS),
    serveFrontend: bool(env.SERVE_FRONTEND, true),
    frontendDist: path.resolve(BACKEND_ROOT, env.FRONTEND_DIST || '../frontend/dist'),
    // Where profiles.json (changed passwords, two-step verification) is kept. Empty value = memory only.
    dataDir: env.DATA_DIR === '' ? null : path.resolve(BACKEND_ROOT, env.DATA_DIR || 'data'),
    systemsDir: path.resolve(BACKEND_ROOT, env.SYSTEMS_DIR || 'systems'),
    auth: {
      enabled: bool(env.AUTH_ENABLED, true),
      users,
      apiKeys: list(env.APP_API_KEYS),
      sessionSecret: env.SESSION_SECRET || '',
      sessionTtlMs: int(env.SESSION_TTL_HOURS, 12) * 3_600_000,
      cookieSecure: bool(env.COOKIE_SECURE, nodeEnv === 'production'),
    },
    limits: {
      defaultTimeoutMs: int(env.N8N_DEFAULT_TIMEOUT_MS, 120_000),
      maxResponseBytes: int(env.MAX_RESPONSE_BYTES, 10 * 1024 * 1024),
      maxUploadBytes: int(env.MAX_UPLOAD_BYTES, 10 * 1024 * 1024),
      maxConcurrent: Math.max(1, int(env.MAX_CONCURRENT_EXECUTIONS, 10)),
      runsPerMinute: Math.max(1, int(env.RUNS_PER_MINUTE, 30)),
    },
    executions: {
      maxStored: Math.max(10, int(env.EXECUTION_HISTORY_LIMIT, 200)),
      ttlMs: Math.max(1, int(env.EXECUTION_TTL_MINUTES, 60)) * 60_000,
    },
    // Per-system settings (webhook URLs, credentials) are read from here by prefix.
    env,
  };

  if (config.auth.enabled) {
    if (config.auth.sessionSecret.length < 32) {
      problems.push('SESSION_SECRET must be at least 32 characters (run: npm run gen-secret).');
    }
    if (config.auth.users.size === 0 && config.auth.apiKeys.length === 0) {
      problems.push('AUTH_ENABLED=true but no APP_USERS or APP_API_KEYS are set.');
    }
    for (const [user, hash] of config.auth.users) {
      if (!/^scrypt\.[0-9a-f]+\.[0-9a-f]+$/.test(hash)) {
        problems.push(`APP_USERS: password hash for "${user}" is not in scrypt.<salt>.<hash> form (run: npm run hash-password).`);
      }
    }
  }

  return { config, problems };
}
