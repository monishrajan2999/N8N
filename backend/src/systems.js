import fs from 'node:fs';
import path from 'node:path';

/**
 * A "system" is one existing n8n workflow exposed in the hub. Each one is a JSON
 * file in backend/systems/<id>.json, normally generated from the workflow export
 * by `npm run analyze`. Secrets (webhook URL, credentials) are NOT in that file:
 * they are read from environment variables named <envPrefix>_*.
 */

export const INPUT_TYPES = new Set([
  'text', 'textarea', 'password', 'email', 'url', 'number', 'integer', 'boolean',
  'select', 'multiselect', 'date', 'datetime', 'json', 'file', 'hidden',
]);
const METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD']);
const AUTH_TYPES = new Set(['none', 'header', 'basic', 'bearer']);
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ID_RE = /^[a-z0-9][a-z0-9-]{0,62}$/;

export function defaultEnvPrefix(id) {
  return `N8N_${id.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`;
}

const DOMAINS = ['Healthcare', 'Education', 'Manufacturing'];

/** Domain from the definition, else guessed from the workflow name. */
function pickDomain(raw) {
  const named = DOMAINS.find((d) => d.toLowerCase() === String(raw.domain || '').toLowerCase());
  if (named) return named;
  if (/manufactur|production|inventory|defect/i.test(`${raw.group || ''} ${raw.name || ''}`)) return 'Manufacturing';
  return /educat|student|school/i.test(`${raw.group || ''} ${raw.name || ''}`) ? 'Education' : 'Healthcare';
}

function fail(file, message) {
  throw new Error(`${file}: ${message}`);
}

function normalizeInput(raw, file, index) {
  if (!raw || typeof raw !== 'object') fail(file, `inputs[${index}] must be an object`);
  const name = typeof raw.name === 'string' ? raw.name : '';
  if (!name || name.length > 100 || FORBIDDEN_KEYS.has(name)) fail(file, `inputs[${index}].name is invalid`);
  const type = raw.type || 'text';
  if (!INPUT_TYPES.has(type)) fail(file, `inputs[${index}] (${name}) has unknown type "${type}"`);

  const input = {
    name,
    label: typeof raw.label === 'string' && raw.label ? raw.label : name,
    type,
    required: raw.required === true,
  };
  for (const key of ['placeholder', 'help', 'accept', 'pattern']) {
    if (typeof raw[key] === 'string' && raw[key]) input[key] = raw[key];
  }
  for (const key of ['min', 'max', 'minLength', 'maxLength', 'rows']) {
    if (typeof raw[key] === 'number' && Number.isFinite(raw[key])) input[key] = raw[key];
  }
  if (raw.multiple === true) input.multiple = true;
  if (raw.asArray === true) input.asArray = true;
  if (typeof raw.formField === 'string') {
    if (!/^field-\d+$/.test(raw.formField)) fail(file, `inputs[${index}] (${name}) formField must look like field-0`);
    input.formField = raw.formField;
  }
  if (raw.default !== undefined) input.default = raw.default;
  if (input.pattern) {
    try {
      new RegExp(input.pattern);
    } catch {
      fail(file, `inputs[${index}] (${name}) has an invalid pattern`);
    }
  }
  if (type === 'select' || type === 'multiselect') {
    if (!Array.isArray(raw.options) || raw.options.length === 0) {
      fail(file, `inputs[${index}] (${name}) needs a non-empty "options" array`);
    }
    input.options = raw.options.map((o) =>
      o && typeof o === 'object' ? { label: String(o.label ?? o.value), value: o.value } : { label: String(o), value: o },
    );
  }
  return input;
}

function normalizeAbout(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const list = (v) => (Array.isArray(v) ? v.map(String) : []);
  return { summary: String(raw.summary || ''), steps: list(raw.steps), alsoInWorkflow: list(raw.alsoInWorkflow) };
}

function normalizeDiagram(raw) {
  if (!raw || !Array.isArray(raw.nodes)) return null;
  const nodes = raw.nodes.slice(0, 200).map((n) => ({
    name: String(n.name),
    kind: String(n.kind || 'step'),
    x: Number(n.x) || 0,
    y: Number(n.y) || 0,
    other: n.other === true,
    start: n.start === true,
  }));
  const names = new Set(nodes.map((n) => n.name));
  const edges = (Array.isArray(raw.edges) ? raw.edges : [])
    .filter((e) => names.has(e.from) && names.has(e.to))
    .map((e) => ({ from: e.from, to: e.to, ...(e.label ? { label: String(e.label) } : {}) }));
  return { nodes, edges };
}

export function normalizeSystem(raw, file) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail(file, 'must contain a JSON object');
  const id = raw.id;
  if (typeof id !== 'string' || !ID_RE.test(id)) fail(file, '"id" must be lowercase letters, digits and dashes');
  if (path.basename(file) !== `${id}.json`) fail(file, `file name must be ${id}.json`);

  const method = String(raw.request?.method || 'POST').toUpperCase();
  if (!METHODS.has(method)) fail(file, `unsupported request.method "${method}"`);

  const inputs = Array.isArray(raw.inputs) ? raw.inputs.map((inp, i) => normalizeInput(inp, file, i)) : [];
  const seen = new Set();
  for (const inp of inputs) {
    if (seen.has(inp.name)) fail(file, `duplicate input name "${inp.name}"`);
    seen.add(inp.name);
  }

  const staticBody = raw.request?.staticBody;
  if (staticBody !== undefined && (typeof staticBody !== 'object' || staticBody === null || Array.isArray(staticBody))) {
    fail(file, 'request.staticBody must be an object');
  }

  let form = null;
  if (raw.trigger === 'form') {
    const p = raw.form?.path;
    if (typeof p !== 'string' || !/^[\w\-./]+$/.test(p)) fail(file, 'form.path is required for form systems');
    form = {
      path: p,
      submittedText: typeof raw.form.submittedText === 'string' ? raw.form.submittedText : '',
      multiStep: raw.form.multiStep === true,
      buttonLabel: typeof raw.form.buttonLabel === 'string' ? raw.form.buttonLabel : null,
    };
    if (inputs.some((i) => !i.formField)) fail(file, 'every input of a form system needs "formField"');
  }

  return {
    id,
    name: String(raw.name || id),
    group: typeof raw.group === 'string' ? raw.group : null,
    domain: pickDomain(raw),
    icon: typeof raw.icon === 'string' && /^[a-zA-Z]{1,20}$/.test(raw.icon) ? raw.icon : 'workflow',
    hidden: raw.hidden === true,
    form,
    baseUrlEnv: typeof raw.baseUrlEnv === 'string' && /^[A-Z][A-Z0-9_]*$/.test(raw.baseUrlEnv) ? raw.baseUrlEnv : 'N8N_BASE_URL',
    pausedText: typeof raw.pausedText === 'string' ? raw.pausedText : null,
    description: String(raw.description || ''),
    accent: typeof raw.accent === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(raw.accent) ? raw.accent : '#6366f1',
    order: Number.isFinite(raw.order) ? raw.order : 999,
    envPrefix: typeof raw.envPrefix === 'string' && /^[A-Z][A-Z0-9_]*$/.test(raw.envPrefix) ? raw.envPrefix : defaultEnvPrefix(id),
    needsAnalysis: raw.needsAnalysis === true,
    trigger: String(raw.trigger || 'webhook'),
    schedule: typeof raw.schedule === 'string' ? raw.schedule.slice(0, 120) : null,
    request: {
      method,
      staticBody: staticBody || {},
      sessionIdField: typeof raw.request?.sessionIdField === 'string' ? raw.request.sessionIdField : null,
      timeoutMs: Number.isFinite(raw.request?.timeoutMs) ? raw.request.timeoutMs : null,
    },
    response: {
      mode: String(raw.response?.mode || 'unknown'),
      description: String(raw.response?.description || ''),
    },
    inputs,
    notes: Array.isArray(raw.notes) ? raw.notes.map(String) : [],
    about: normalizeAbout(raw.about),
    diagram: normalizeDiagram(raw.diagram),
    blockingIssues: Array.isArray(raw.blockingIssues) ? raw.blockingIssues.map(String) : [],
    source: raw.source && typeof raw.source === 'object' ? raw.source : null,
  };
}

export function loadSystems(dir) {
  const systems = new Map();
  if (!fs.existsSync(dir)) return systems;
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
    .sort();
  for (const f of files) {
    const full = path.join(dir, f);
    let raw;
    try {
      raw = JSON.parse(fs.readFileSync(full, 'utf8'));
    } catch (err) {
      throw new Error(`${f}: invalid JSON (${err.message})`);
    }
    const sys = normalizeSystem(raw, f);
    if (systems.has(sys.id)) throw new Error(`${f}: duplicate system id "${sys.id}"`);
    systems.set(sys.id, sys);
  }
  return new Map([...systems.entries()].sort((a, b) => a[1].order - b[1].order || a[0].localeCompare(b[0])));
}

/** Reads the secret, server-only settings for one system from the environment. */
export function resolveRuntime(sys, env) {
  // A scheduled workflow runs by itself inside n8n. The hub only describes it.
  if (sys.trigger === 'schedule') return { url: '', auth: { type: 'none' }, timeoutMs: null, issues: [], ready: true };

  const p = sys.envPrefix;
  const get = (k) => (env[`${p}_${k}`] ?? '').trim();
  const issues = [];

  if (sys.needsAnalysis) {
    issues.push(
      ...(sys.blockingIssues.length
        ? sys.blockingIssues
        : ["Input fields are not known yet. Run the analyzer on this system's n8n workflow export."]),
    );
  }

  let url = get('WEBHOOK_URL');
  if (sys.form) {
    const base = get('FORM_URL') ? '' : (env[sys.baseUrlEnv || 'N8N_BASE_URL'] ?? '').trim().replace(/\/+$/, '');
    url = get('FORM_URL') || (base ? `${base}/form/${sys.form.path}` : '');
  }
  if (!url) {
    issues.push(
      sys.form
        ? `n8n address is not configured on the server (${sys.baseUrlEnv || 'N8N_BASE_URL'}).`
        : `Webhook URL is not configured on the server (${p}_WEBHOOK_URL).`,
    );
  } else {
    try {
      const u = new URL(url);
      if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error();
      if (u.pathname.includes('/webhook-test/') || u.pathname.includes('/form-test/')) {
        issues.push(`${p}_WEBHOOK_URL points to a /webhook-test/ URL. Use the production /webhook/ URL.`);
      }
    } catch {
      issues.push(`${p}_WEBHOOK_URL is not a valid http(s) URL.`);
    }
  }

  const authType = (get('AUTH_TYPE') || 'none').toLowerCase();
  const auth = { type: authType };
  if (!AUTH_TYPES.has(authType)) {
    issues.push(`${p}_AUTH_TYPE must be one of: none, header, basic, bearer.`);
  } else if (authType === 'header') {
    auth.headerName = get('AUTH_HEADER_NAME');
    auth.headerValue = get('AUTH_HEADER_VALUE');
    if (!auth.headerName || !auth.headerValue) issues.push(`Set ${p}_AUTH_HEADER_NAME and ${p}_AUTH_HEADER_VALUE.`);
  } else if (authType === 'basic') {
    auth.user = get('BASIC_USER');
    auth.password = get('BASIC_PASSWORD');
    if (!auth.user) issues.push(`Set ${p}_BASIC_USER and ${p}_BASIC_PASSWORD.`);
  } else if (authType === 'bearer') {
    auth.token = get('BEARER_TOKEN');
    if (!auth.token) issues.push(`Set ${p}_BEARER_TOKEN.`);
  }

  const timeoutOverride = Number.parseInt(get('TIMEOUT_MS'), 10);

  return {
    url,
    auth,
    timeoutMs: Number.isFinite(timeoutOverride) && timeoutOverride > 0 ? timeoutOverride : null,
    issues,
    ready: issues.length === 0,
  };
}

/** What the browser is allowed to see: no URLs, no credentials, no env names beyond setup hints. */
export function publicSystem(sys, runtime) {
  return {
    id: sys.id,
    name: sys.name,
    group: sys.group,
    domain: sys.domain,
    icon: sys.icon,
    description: sys.description,
    multiStep: sys.form?.multiStep ?? false,
    submitLabel: sys.form?.buttonLabel ?? null,
    accent: sys.accent,
    trigger: sys.trigger,
    schedule: sys.schedule,
    inputs: sys.inputs.filter((i) => i.type !== 'hidden'),
    response: sys.response,
    notes: sys.notes,
    about: sys.about,
    diagram: sys.diagram,
    ready: runtime.ready,
    issues: runtime.issues,
    workflowName: sys.source?.workflowName ?? null,
    analyzedAt: sys.source?.analyzedAt ?? null,
  };
}
