import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import { createAuth, hashPassword } from './auth.js';
import { createProfiles } from './profiles.js';
import { createMailer } from './mailer.js';
import { createHistory } from './statsHistory.js';
import { createRecovery } from './recovery.js';
import { newSecret, otpauthUrl, verifyTotp } from './totp.js';
import { publicSystem, resolveRuntime } from './systems.js';
import { validateInputs } from './validate.js';
import { callWebhook, WorkflowError } from './n8nClient.js';
import { ExecutionStore, toPublic } from './executions.js';
import { followWaiting, submitPage } from './n8nForm.js';

const N8N_STARTED_MESSAGE = 'Workflow was started';

export function createApp({ config, systems, logger = console, mailer = createMailer(config.env, logger) }) {
  const app = express();
  const profiles = createProfiles(config.dataDir);
  const auth = createAuth(config, profiles);
  const recovery = createRecovery({ config, auth, profiles, mailer, logger });
  const store = new ExecutionStore({ ...config.executions, maxConcurrent: config.limits.maxConcurrent, history: createHistory(config.dataDir) });
  const runtimeFor = (sys) => resolveRuntime(sys, config.env);
  const inScope = (s) => !s.hidden && (!config.appGroup || s.group === config.appGroup);
  const visible = () => [...systems.values()].filter(inScope);
  const findSystem = (id) => {
    const sys = systems.get(id);
    return sys && inScope(sys) ? sys : null;
  };

  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);

  app.use(
    helmet({
      strictTransportSecurity: false,
      crossOriginOpenerPolicy: false,
      originAgentCluster: false,
      contentSecurityPolicy: {
        directives: {
          'img-src': ["'self'", 'data:', 'blob:'],
          'media-src': ["'self'", 'data:', 'blob:'],
          // Without this, phones on plain http (LAN or hotspot) upgrade every asset request to https and show a blank page.
          'upgrade-insecure-requests': null,
        },
      },
    }),
  );

  // Only needed when the UI is served from another origin (CORS_ORIGINS).
  if (config.corsOrigins.length) {
    app.use('/api', (req, res, next) => {
      const origin = req.get('origin');
      if (origin && config.corsOrigins.includes(origin)) {
        res.set({
          'Access-Control-Allow-Origin': origin,
          'Access-Control-Allow-Credentials': 'true',
          'Access-Control-Allow-Headers': 'Content-Type, X-Requested-With, X-API-Key',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          Vary: 'Origin',
        });
      }
      if (req.method === 'OPTIONS') return res.sendStatus(204);
      next();
    });
  }

  app.use(cookieParser());
  app.use('/api', express.json({ limit: '2mb' }));

  // CSRF guard: state-changing requests must carry a custom header, which
  // browsers will not attach cross-site without a CORS preflight.
  app.use('/api', (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
    if (req.get('x-requested-with') || req.get('x-api-key')) return next();
    res.status(403).json({ error: 'Missing X-Requested-With header.' });
  });

  const loginLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false });
  const runLimiter = rateLimit({
    windowMs: 60_000,
    limit: config.limits.runsPerMinute,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    // Runs after requireAuth, so the limit is per signed-in user.
    keyGenerator: (req) => `user:${req.identity?.user ?? req.ip}`,
    message: { error: 'Too many workflow runs. Please wait a minute and try again.' },
  });
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: config.limits.maxUploadBytes, files: 20, fields: 200, fieldSize: 2 * 1024 * 1024 },
  }).any();
  const maybeMultipart = (req, res, next) => (req.is('multipart/form-data') ? upload(req, res, next) : next());

  // ---------------------------------------------------------------- public
  app.get('/api/health', (req, res) => res.json({ ok: true, systems: systems.size }));

  app.get('/api/auth/me', (req, res) => {
    const identity = auth.identify(req);
    res.json({
      app: { name: config.appName, theme: config.appTheme, group: config.appGroup, tagline: config.appTagline, news: config.appNews },
      authEnabled: config.auth.enabled,
      authenticated: Boolean(identity),
      user: identity?.user ?? null,
      profile: identity?.via === 'session' ? profiles.get(identity.user) : null,
    });
  });
  // Language menu: translates interface text. Public so the sign-in page can use it; cached and rate-limited.
  const translateLimiter = rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false });
  const translateCache = new Map();
  app.post('/api/translate', translateLimiter, async (req, res) => {
    const lang = String(req.body?.lang || '');
    const texts = Array.isArray(req.body?.texts) ? req.body.texts.slice(0, 80).map((x) => String(x).slice(0, 600)) : [];
    if (!/^[a-z]{2}(-[A-Za-z]+)?$/.test(lang) || !texts.length) return res.status(400).json({ error: 'Bad request.' });
    const out = new Array(texts.length);
    const todo = [];
    texts.forEach((x, i) => {
      const hit = translateCache.get(lang + '|' + x);
      if (hit !== undefined) out[i] = hit;
      else todo.push(i);
    });
    try {
      for (let s = 0; s < todo.length; s += 20) {
        const part = todo.slice(s, s + 20);
        const body = new URLSearchParams();
        part.forEach((i) => body.append('q', texts[i]));
        const r = await fetch(`https://translate.googleapis.com/translate_a/t?client=gtx&sl=en&tl=${lang}&dt=t`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body,
          signal: AbortSignal.timeout(8000),
        });
        if (!r.ok) throw new Error('translate ' + r.status);
        const j = await r.json();
        part.forEach((i, k) => {
          const v = part.length === 1 ? (Array.isArray(j) ? (Array.isArray(j[0]) ? j[0][0] : j[0]) : j) : Array.isArray(j[k]) ? j[k][0] : j[k];
          out[i] = typeof v === 'string' && v ? v : texts[i];
          if (translateCache.size > 20000) translateCache.clear();
          translateCache.set(lang + '|' + texts[i], out[i]);
        });
      }
      res.json({ texts: out });
    } catch {
      res.status(502).json({ error: 'Translation is unavailable right now.' });
    }
  });
  app.post('/api/auth/login', loginLimiter, auth.login);
  app.post('/api/auth/logout', auth.logout);

  // Sign-up and forgot-password, each confirmed with a code sent by email.
  const otpLimiter = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many attempts. Please wait a few minutes.' } });
  if (config.auth.enabled) {
    app.post('/api/auth/register/start', otpLimiter, (req, res, next) => recovery.registerStart(req, res).catch(next));
    app.post('/api/auth/register/verify', otpLimiter, recovery.registerVerify);
    app.post('/api/auth/forgot/start', otpLimiter, (req, res, next) => recovery.forgotStart(req, res).catch(next));
    app.post('/api/auth/forgot/verify', otpLimiter, recovery.forgotVerify);
    app.post('/api/auth/forgot/reset', otpLimiter, recovery.forgotReset);
  }

  // ------------------------------------------------------- authenticated
  app.use('/api', auth.requireAuth);

  app.get('/api/systems', (req, res) => {
    res.json({ systems: visible().map((s) => publicSystem(s, runtimeFor(s))) });
  });

  app.get('/api/systems/:id', (req, res) => {
    const sys = findSystem(req.params.id);
    if (!sys) return res.status(404).json({ error: 'Unknown system.' });
    res.json({ system: publicSystem(sys, runtimeFor(sys)) });
  });

  const timeoutFor = (sys, runtime) => runtime.timeoutMs || sys.request.timeoutMs || config.limits.defaultTimeoutMs;

  /** Applies the result of an n8n form page submission to the execution. */
  async function advanceForm(exec, sys, runtime, state) {
    const timeoutMs = timeoutFor(sys, runtime);
    if (state.kind === 'waiting') {
      store.internal.set(exec.id, { ...store.internal.get(exec.id), waitingUrl: state.waitingUrl, runtime });
      state = await followWaiting({ waitingUrl: state.waitingUrl, auth: runtime.auth, timeoutMs, submittedText: sys.form.submittedText, pausedText: sys.pausedText });
    }
    if (state.kind === 'step') {
      const { page } = state;
      Object.assign(store.internal.get(exec.id), { fields: page.fields, pageToken: page.authToken });
      store.markWaiting(exec, {
        title: page.title,
        description: page.description,
        blocks: page.blocks,
        buttonLabel: page.buttonLabel,
        inputs: page.fields.filter((f) => f.type !== 'hidden'),
      });
      return;
    }
    store.complete(exec, state.output, state.notices ?? []);
  }

  function failWith(exec, sys, err) {
    if (err instanceof WorkflowError) {
      store.fail(exec, { message: err.message, code: err.code, httpStatus: err.httpStatus });
    } else {
      logger.error(`[${sys.id}] unexpected error`, err);
      store.fail(exec, { message: 'Unexpected server error while running the workflow.', code: 'INTERNAL' });
    }
  }

  async function execute(exec, sys, runtime, validated) {
    await store.acquire();
    try {
      store.markRunning(exec);
      if (sys.form) {
        const state = await submitPage({
          url: runtime.url,
          defs: sys.inputs,
          values: validated.values,
          files: validated.files,
          auth: runtime.auth,
          timeoutMs: timeoutFor(sys, runtime),
          submittedText: sys.form.submittedText,
        });
        await advanceForm(exec, sys, runtime, state);
        return;
      }
      const output = await callWebhook({
        system: sys,
        runtime,
        values: validated.values,
        files: validated.files,
        limits: config.limits,
      });
      const notices = [];
      if (output.kind === 'json' && output.data?.message === N8N_STARTED_MESSAGE && Object.keys(output.data).length === 1) {
        notices.push(
          'n8n confirmed the workflow started but returned no result. Its Webhook node responds immediately; set "Respond" to "When Last Node Finishes" or use a "Respond to Webhook" node to get output here.',
        );
      }
      store.complete(exec, output, notices);
    } catch (err) {
      failWith(exec, sys, err);
    } finally {
      store.release();
    }
  }

  async function continueForm(exec, sys, validated) {
    const internal = store.internal.get(exec.id);
    await store.acquire();
    try {
      store.markRunning(exec);
      const state = await submitPage({
        url: internal.waitingUrl,
        defs: internal.fields,
        values: validated.values,
        files: validated.files,
        auth: internal.runtime.auth,
        timeoutMs: timeoutFor(sys, internal.runtime),
        submittedText: sys.form.submittedText,
        pageToken: internal.pageToken,
      });
      // n8n's own page always checks the waiting URL after posting a follow-up page.
      const next = state.kind === 'done' ? { kind: 'waiting', waitingUrl: internal.waitingUrl } : state;
      await advanceForm(exec, sys, internal.runtime, next);
    } catch (err) {
      failWith(exec, sys, err);
    } finally {
      store.release();
    }
  }

  function readInputs(req, res) {
    if (req.is('multipart/form-data')) {
      const rawFiles = {};
      for (const f of req.files || []) (rawFiles[f.fieldname] ||= []).push(f);
      return { rawValues: { ...req.body }, rawFiles };
    }
    const inputs = req.body?.inputs ?? {};
    if (typeof inputs !== 'object' || inputs === null || Array.isArray(inputs)) {
      res.status(400).json({ error: 'Body must be {"inputs": { ... }}.' });
      return null;
    }
    return { rawValues: inputs, rawFiles: {} };
  }

  /**
   * POST /api/workflows/:id/run   (covers system-a, system-b, system-c and any future system)
   * Body: application/json {"inputs": {...}}  or  multipart/form-data with fields + files.
   * ?mode=async returns 202 immediately; poll GET /api/executions/:executionId.
   * Default (sync) waits and returns the finished execution.
   */
  app.post('/api/workflows/:id/run', runLimiter, maybeMultipart, async (req, res) => {
    const sys = findSystem(req.params.id);
    if (!sys) return res.status(404).json({ error: 'Unknown system.' });

    const runtime = runtimeFor(sys);
    if (!runtime.ready) return res.status(409).json({ error: 'This system is not ready to run.', issues: runtime.issues });

    const read = readInputs(req, res);
    if (!read) return;
    const { rawValues, rawFiles } = read;

    const validated = validateInputs(sys.inputs, rawValues, rawFiles);
    if (!validated.ok) return res.status(400).json({ error: 'Some inputs are invalid.', fieldErrors: validated.errors });

    if (!store.canAccept()) {
      return res.status(429).json({ error: 'The server is busy running other workflows. Try again shortly.' });
    }

    const exec = store.create({
      systemId: sys.id,
      systemName: sys.name,
      user: req.identity.user,
      inputKeys: [...Object.keys(validated.values), ...Object.keys(validated.files)],
    });
    const job = execute(exec, sys, runtime, validated);

    if (req.query.mode === 'async') return res.status(202).json({ execution: toPublic(exec) });

    await job;
    res.status(exec.status === 'failed' ? 502 : 200).json({ execution: toPublic(exec) });
  });

  /** Next page of a multi-page n8n form: the inputs answer exec.step. */
  app.post('/api/executions/:id/continue', runLimiter, maybeMultipart, async (req, res) => {
    const exec = store.get(req.params.id);
    if (!exec || exec.user !== req.identity.user) return res.status(404).json({ error: 'Execution not found or expired.' });
    const internal = store.internal.get(exec.id);
    const sys = systems.get(exec.systemId);
    if (exec.status !== 'waiting' || !internal?.fields || !sys?.form) {
      return res.status(409).json({ error: 'This execution is not waiting for input.' });
    }
    const read = readInputs(req, res);
    if (!read) return;
    const validated = validateInputs(internal.fields, read.rawValues, read.rawFiles);
    if (!validated.ok) return res.status(400).json({ error: 'Some inputs are invalid.', fieldErrors: validated.errors });

    exec.status = 'running';
    exec.step = null;
    const job = continueForm(exec, sys, validated);
    if (req.query.mode === 'async') return res.status(202).json({ execution: toPublic(exec) });
    await job;
    res.status(exec.status === 'failed' ? 502 : 200).json({ execution: toPublic(exec) });
  });

  // ---------------------------------------------------------- account
  // Only for real signed-in users, not API keys or the sign-in-off anonymous mode.
  const needUser = (req, res, next) => {
    if (req.identity.via !== 'session') return res.status(400).json({ error: 'Account settings need a signed-in user. Turn sign-in on first.' });
    next();
  };
  const clean = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const accountView = (user) => ({ ...profiles.get(user), sessionHours: Math.round(config.auth.sessionTtlMs / 3_600_000) });

  app.get('/api/account', needUser, (req, res) => res.json({ account: accountView(req.identity.user) }));

  app.put('/api/account', needUser, (req, res) => {
    const email = clean(req.body?.email, 200);
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    profiles.update(req.identity.user, { displayName: clean(req.body?.displayName, 80), email, jobTitle: clean(req.body?.jobTitle, 80) });
    res.json({ account: accountView(req.identity.user) });
  });

  // Profile picture. The browser crops and shrinks it first; the server still checks type, size and the file's first bytes.
  const IMAGE_MAGIC = { 'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff, 'image/png': (b) => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])), 'image/webp': (b) => b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP' };
  app.put('/api/account/avatar', needUser, (req, res) => {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(typeof req.body?.image === 'string' ? req.body.image : '');
    if (!m) return res.status(400).json({ error: 'Choose a JPEG, PNG or WebP picture.' });
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 400_000) return res.status(413).json({ error: 'That picture is too large. Pick a smaller one.' });
    if (!IMAGE_MAGIC[m[1]](buf)) return res.status(400).json({ error: 'That file is not a valid picture.' });
    profiles.setAvatar(req.identity.user, buf, m[1]);
    res.json({ account: accountView(req.identity.user) });
  });
  app.delete('/api/account/avatar', needUser, (req, res) => {
    profiles.removeAvatar(req.identity.user);
    res.json({ account: accountView(req.identity.user) });
  });
  app.get('/api/account/avatar', needUser, (req, res) => {
    const a = profiles.getAvatar(req.identity.user);
    if (!a) return res.status(404).json({ error: 'No profile picture.' });
    res.set({ 'Content-Type': a.mime, 'Cache-Control': 'private, no-cache', 'X-Content-Type-Options': 'nosniff' }).send(a.buf);
  });

  app.post('/api/account/password', needUser, (req, res) => {
    const user = req.identity.user;
    const current = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    const next = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    if (!auth.checkPassword(user, current)) return res.status(400).json({ error: 'Your current password is not correct.' });
    if (next.length < 8 || next.length > 200) return res.status(400).json({ error: 'The new password must be 8 to 200 characters.' });
    if (next === current) return res.status(400).json({ error: 'The new password must be different from the current one.' });
    profiles.setPasswordHash(user, hashPassword(next));
    profiles.bumpSessionVersion(user); // every other device is signed out
    auth.issue(res, user); // this one stays signed in
    res.json({ ok: true, account: accountView(user) });
  });

  app.post('/api/account/2fa/setup', needUser, async (req, res) => {
    const user = req.identity.user;
    if (profiles.totp(user)?.enabled) return res.status(409).json({ error: 'Two-step verification is already on.' });
    const secret = newSecret();
    profiles.setPendingTotp(user, secret);
    const url = otpauthUrl({ secret, account: user, issuer: config.appName });
    let qr = null;
    try {
      const QR = (await import('qrcode')).default;
      qr = await QR.toDataURL(url, { margin: 1, width: 220 });
    } catch {
      /* the secret can still be typed in by hand */
    }
    res.json({ secret, otpauthUrl: url, qr });
  });

  app.post('/api/account/2fa/enable', needUser, (req, res) => {
    const user = req.identity.user;
    const t = profiles.totp(user);
    if (!t || t.enabled) return res.status(409).json({ error: 'Start setup first.' });
    const counter = verifyTotp(t.secret, req.body?.code);
    if (counter === null) return res.status(400).json({ error: 'That code is not correct. Check the code in your app and try again.' });
    res.json({ recoveryCodes: profiles.enableTotp(user, counter), account: accountView(user) });
  });

  app.post('/api/account/2fa/disable', needUser, (req, res) => {
    const user = req.identity.user;
    if (!auth.checkPassword(user, typeof req.body?.password === 'string' ? req.body.password : '')) {
      return res.status(400).json({ error: 'Your password is not correct.' });
    }
    profiles.disableTotp(user);
    res.json({ account: accountView(user) });
  });

  app.post('/api/account/signout-all', needUser, (req, res) => {
    profiles.bumpSessionVersion(req.identity.user);
    auth.logout(req, res);
  });

  app.get('/api/stats', (req, res) => {
    res.json({ today: store.todayStats(), history: store.historyRange(7), serverTime: new Date().toISOString() });
  });

  app.get('/api/executions', (req, res) => {
    res.json({ executions: store.list(req.identity.user) });
  });

  app.get('/api/executions/:id', (req, res) => {
    const exec = store.get(req.params.id);
    if (!exec || exec.user !== req.identity.user) {
      return res.status(404).json({ error: 'Execution not found. Execution records are kept in memory only and expire.' });
    }
    res.json({ execution: toPublic(exec) });
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

  // ------------------------------------------------------- frontend
  const indexHtml = path.join(config.frontendDist, 'index.html');
  if (config.serveFrontend && fs.existsSync(indexHtml)) {
    app.use(express.static(config.frontendDist, { index: false, maxAge: '1h' }));
    app.use((req, res, next) => {
      if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
      res.sendFile(indexHtml);
    });
  }

  // ------------------------------------------------------- errors
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
      const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      return res.status(status).json({ error: `Upload rejected: ${err.message}.` });
    }
    if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'Request body is too large.' });
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON.' });
    logger.error(err);
    res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}
