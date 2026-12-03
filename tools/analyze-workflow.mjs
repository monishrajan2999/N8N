#!/usr/bin/env node
/**
 * n8n workflow analyzer (development phases 1 and 2).
 *
 * Reads an n8n workflow export (.json) and derives, from the export itself:
 *   - the HTTP trigger (Webhook / Chat Trigger / Form Trigger), its path, method and auth
 *   - the input fields the workflow reads from the request (body / query)
 *   - how and what the workflow responds (response mode, Respond to Webhook nodes)
 * It then writes backend/systems/<id>.json (the hub's definition of that system)
 * and workflows/reports/<id>.md (a human-readable analysis to review).
 *
 * It never changes the workflow. Fields are only taken from what the export
 * references or from its pinned sample data; nothing is invented.
 *
 * Usage:
 *   node tools/analyze-workflow.mjs                         analyze every workflows/*.json
 *   node tools/analyze-workflow.mjs --file x.json --id system-a [--webhook-node "Webhook"]
 *   add --dry-run to print the result without writing files
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ACCENTS = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#14b8a6', '#ec4899'];

const T = {
  webhook: 'n8n-nodes-base.webhook',
  form: 'n8n-nodes-base.formTrigger',
  chat: '@n8n/n8n-nodes-langchain.chatTrigger',
  respond: 'n8n-nodes-base.respondToWebhook',
  sticky: 'n8n-nodes-base.stickyNote',
};
// Nodes that pass the webhook item through unchanged, so `$json` after them
// still has the webhook's { body, query, headers, params } shape.
const PASS_THROUGH = new Set([
  'n8n-nodes-base.if', 'n8n-nodes-base.switch', 'n8n-nodes-base.filter',
  'n8n-nodes-base.noOp', 'n8n-nodes-base.wait',
]);
const CODE_PARAM_KEYS = new Set(['jsCode', 'functionCode', 'code', 'pythonCode']);
const STOP_PROPS = new Set(['length']);

// ------------------------------------------------------------------ helpers

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const quoted = (name) => `(?:'${escRe(name)}'|"${escRe(name)}"|\`${escRe(name)}\`)`;

export function slugify(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'workflow';
}

export function humanize(name) {
  return String(name)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_\-.]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^./, (c) => c.toUpperCase());
}

/** Reads a property path such as .body.email or ["body"]["email"] starting at index i. */
export function readPath(str, i) {
  const out = [];
  const ident = /^[A-Za-z_$][\w$]*/;
  while (i < str.length) {
    let rest;
    if (str.startsWith('?.', i)) {
      i += 2;
      if (str[i] === '[') continue;
      rest = str.slice(i);
    } else if (str[i] === '.') {
      i += 1;
      rest = str.slice(i);
    } else if (str[i] === '[') {
      const m = /^\[\s*(['"`])((?:\\.|(?!\1).)*)\1\s*\]/.exec(str.slice(i));
      if (!m) break;
      out.push(m[2]);
      i += m[0].length;
      continue;
    } else {
      break;
    }
    const m = ident.exec(rest);
    if (!m) break;
    const after = str[i + m[0].length];
    if (after === '(' || STOP_PROPS.has(m[0])) break; // method call or .length
    out.push(m[0]);
    i += m[0].length;
  }
  return out;
}

function collectStrings(value, keyPath, out) {
  if (typeof value === 'string') out.push({ key: keyPath[keyPath.length - 1] ?? '', value });
  else if (Array.isArray(value)) value.forEach((v, idx) => collectStrings(v, [...keyPath, String(idx)], out));
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) collectStrings(v, [...keyPath, k], out);
  }
  return out;
}

function expressionStrings(node) {
  return collectStrings(node.parameters || {}, [], []).filter(
    ({ key, value }) => CODE_PARAM_KEYS.has(key) || value.startsWith('=') || value.includes('{{'),
  );
}

function children(connections, name) {
  const outs = connections?.[name]?.main || [];
  return outs.flat().filter(Boolean).map((c) => c.node);
}

function reachable(connections, start) {
  const seen = new Set();
  const stack = [start];
  while (stack.length) {
    const n = stack.pop();
    for (const c of children(connections, n)) {
      if (!seen.has(c)) {
        seen.add(c);
        stack.push(c);
      }
    }
  }
  return seen;
}

/** Nodes whose `$json` is still the webhook item (first hop + through pass-through nodes). */
function implicitScope(connections, nodesByName, start) {
  const scope = new Set();
  const queue = children(connections, start);
  while (queue.length) {
    const name = queue.shift();
    if (scope.has(name)) continue;
    scope.add(name);
    const node = nodesByName.get(name);
    if (node && PASS_THROUGH.has(node.type)) queue.push(...children(connections, name));
  }
  return scope;
}

function sampleType(value) {
  if (typeof value === 'number') return 'number';
  if (typeof value === 'boolean') return 'boolean';
  if (value !== null && typeof value === 'object') return 'json';
  if (typeof value === 'string' && (value.length > 120 || value.includes('\n'))) return 'textarea';
  return 'text';
}

function truncate(s, n = 300) {
  const str = typeof s === 'string' ? s : JSON.stringify(s);
  return str && str.length > n ? `${str.slice(0, n)}…` : str;
}

// ------------------------------------------------------------------ analysis

/** Finds every reference to the trigger's request data in the workflow. */
function findRequestRefs(wf, triggerName) {
  const nodesByName = new Map(wf.nodes.map((n) => [n.name, n]));
  const scope = implicitScope(wf.connections || {}, nodesByName, triggerName);
  const explicit = [
    new RegExp(
      `[$_]\\(\\s*${quoted(triggerName)}\\s*\\)\\??\\.(?:item|first\\(\\s*\\)|last\\(\\s*\\)|all\\(\\s*\\)\\s*\\[\\s*\\d+\\s*\\]|itemMatching\\([^)]*\\)|pairedItem\\([^)]*\\))\\??\\.json`,
      'g',
    ),
    new RegExp(`\\$node\\[\\s*${quoted(triggerName)}\\s*\\]\\.json`, 'g'),
    new RegExp(`\\$items\\(\\s*${quoted(triggerName)}[^)]*\\)\\s*\\[\\s*\\d+\\s*\\]\\.json`, 'g'),
  ];
  const implicit = [
    /(?<![\w$])[$_]json(?=[.[?])/g,
    /(?<![\w$])[$_]input\.(?:item|first\(\s*\)|last\(\s*\)|all\(\s*\)\s*\[\s*\d+\s*\])\.json/g,
    /(?<![\w$])items\s*\[\s*\d+\s*\]\.json/g,
    /(?<![\w$])item\.json/g,
  ];

  const refs = [];
  for (const node of wf.nodes) {
    if (node.disabled || node.name === triggerName) continue;
    const patterns = scope.has(node.name) ? [...explicit, ...implicit] : explicit;
    for (const { value } of expressionStrings(node)) {
      for (const re of patterns) {
        re.lastIndex = 0;
        let m;
        while ((m = re.exec(value))) {
          const p = readPath(value, m.index + m[0].length);
          if (p.length) refs.push({ node: node.name, path: p });
        }
      }
    }
  }
  return refs;
}

function addField(fields, name, location, { node, subpath, sample, hasSample } = {}) {
  const key = `${location}:${name}`;
  if (!fields.has(key)) fields.set(key, { name, location, refs: new Set(), subpaths: new Set(), sample: undefined, hasSample: false });
  const f = fields.get(key);
  if (node) f.refs.add(node);
  if (subpath) f.subpaths.add(subpath);
  if (hasSample) {
    f.sample = sample;
    f.hasSample = true;
  }
}

function analyzeWebhook(wf, node, result) {
  const p = node.parameters || {};
  let method = p.httpMethod ?? 'GET'; // n8n's default for the Webhook node
  if (Array.isArray(method)) method = method.includes('POST') ? 'POST' : method[0];
  const path = p.path || node.webhookId || '';
  result.trigger = {
    type: 'webhook',
    node: node.name,
    method: String(method).toUpperCase(),
    path,
    productionPath: `/webhook/${path}`,
    authentication: p.authentication || 'none',
    credentialName: Object.values(node.credentials || {})[0]?.name ?? null,
  };
  if (path.includes(':')) {
    result.warnings.push(`The webhook path "${path}" has route parameters. Put concrete values into the WEBHOOK_URL.`);
  }
  if (p.options?.rawBody) result.warnings.push('The Webhook node has "Raw Body" enabled. Check how the workflow parses the body.');

  // ---- inputs
  const refs = findRequestRefs(wf, node.name);
  const fields = new Map();
  const headerRefs = new Set();
  let wholeBody = false;
  for (const { node: refNode, path: rp } of refs) {
    const [loc, name, ...sub] = rp;
    if (loc === 'body' || loc === 'query') {
      if (!name) wholeBody = true;
      else addField(fields, name, loc, { node: refNode, subpath: sub.join('.') || undefined });
    } else if (loc === 'headers' && name) headerRefs.add(name);
    else if (loc === 'params' && name) result.warnings.push(`Node "${refNode}" reads route parameter "${name}" from the webhook path.`);
  }

  const pinned = wf.pinData?.[node.name]?.[0];
  const sampleItem = pinned?.json ?? pinned;
  for (const loc of ['body', 'query']) {
    const sample = sampleItem?.[loc];
    if (sample && typeof sample === 'object' && !Array.isArray(sample)) {
      for (const [k, v] of Object.entries(sample)) addField(fields, k, loc, { sample: v, hasSample: true });
    }
  }

  if (wholeBody && fields.size === 0) {
    result.blocking.push(
      'The workflow uses the whole request body without naming its fields, and there is no pinned sample. Add pinned data to the Webhook node or define the inputs by hand in the system file.',
    );
  } else if (wholeBody) {
    result.warnings.push('Some nodes use the whole request body. Check that the listed fields are complete.');
  }
  if (headerRefs.size) {
    result.warnings.push(
      `The workflow reads request headers: ${[...headerRefs].join(', ')}. The hub does not forward browser headers; send them via the system's auth header setting if they are needed.`,
    );
  }

  const bodyMethod = !['GET', 'HEAD'].includes(result.trigger.method);
  for (const f of fields.values()) {
    if (f.location === 'body' && !bodyMethod) {
      result.warnings.push(`Field "${f.name}" is read from the body, but the webhook method is ${result.trigger.method}, which has no body.`);
    }
    if (f.location === 'query' && bodyMethod && [...fields.values()].some((x) => x.location === 'body')) {
      result.warnings.push(`Field "${f.name}" is read from the query string; the hub sends ${result.trigger.method} inputs as a JSON body. Move it in the system file if needed.`);
    }
    let type = f.hasSample ? sampleType(f.sample) : f.subpaths.size ? 'json' : 'text';
    if (f.subpaths.size && type !== 'json') type = 'json';
    result.inputs.push({
      name: f.name,
      label: humanize(f.name),
      type,
      required: false,
      _source: f.location,
      _refs: [...f.refs],
      _subpaths: [...f.subpaths],
      _sample: f.hasSample ? truncate(f.sample, 80) : undefined,
    });
  }

  // Uploaded files: nodes that read a binary property directly after the webhook.
  if (bodyMethod) {
    const scope = implicitScope(wf.connections || {}, new Map(wf.nodes.map((n) => [n.name, n])), node.name);
    const binaryProps = new Set();
    for (const n of wf.nodes) {
      if (!scope.has(n.name) || n.disabled) continue;
      for (const { key, value } of collectStrings(n.parameters || {}, [], [])) {
        if (/^(binaryPropertyName|inputDataFieldName|binaryProperty)$/.test(key) && value && !value.startsWith('=')) {
          binaryProps.add(value);
        }
      }
    }
    if (p.options?.binaryPropertyName) binaryProps.add(p.options.binaryPropertyName);
    for (const prop of binaryProps) {
      if (!result.inputs.some((i) => i.name === prop)) {
        result.inputs.push({ name: prop, label: humanize(prop), type: 'file', required: false, _source: 'binary', _refs: [] });
        result.warnings.push(`Added file input "${prop}" because a node reads binary property "${prop}". Confirm it is an upload.`);
      }
    }
  }

  // ---- response
  const mode = p.responseMode || 'onReceived';
  result.response.mode = mode;
  if (mode === 'onReceived') {
    result.response.description = 'Responds immediately when the webhook is called; the workflow result is not returned.';
    result.notes.push('This workflow responds as soon as it starts, so the hub can confirm the start but cannot show its result.');
  } else if (mode === 'lastNode') {
    const data = p.responseData || 'firstEntryJson';
    const terminals = [...reachable(wf.connections || {}, node.name)].filter(
      (n) => children(wf.connections || {}, n).length === 0,
    );
    result.response.description = `Returns the output of the last node to finish (${data}). Possible last nodes: ${terminals.join(', ') || 'unknown'}.`;
    if (data === 'noData') result.notes.push('The workflow is set to return no data.');
    if (data === 'firstEntryBinary') result.response.description += ` Binary property: ${p.responseBinaryPropertyName || 'data'}.`;
  } else if (mode === 'responseNode') {
    const responders = wf.nodes.filter((n) => n.type === T.respond && !n.disabled);
    result.response.description = responders.length
      ? responders
          .map((r) => {
            const rp = r.parameters || {};
            const what = rp.respondWith || 'firstIncomingItem';
            const bodyText = rp.responseBody ?? rp.responseData;
            return `"${r.name}" responds with ${what}${bodyText ? `: ${truncate(bodyText, 200)}` : ''}${rp.options?.responseCode ? ` (HTTP ${rp.options.responseCode})` : ''}`;
          })
          .join('; ')
      : 'Set to respond via a "Respond to Webhook" node, but none was found.';
    if (!responders.length) result.warnings.push('responseMode is "responseNode" but the workflow has no Respond to Webhook node.');
  } else if (mode === 'streaming') {
    result.response.description = 'Streams its response. The hub shows the full stream once it ends.';
    result.warnings.push('Streaming responses are shown only after the stream completes.');
  }
}

function analyzeChat(wf, node, result) {
  const p = node.parameters || {};
  const path = `${node.webhookId || '<webhookId>'}/chat`;
  result.trigger = {
    type: 'chat',
    node: node.name,
    method: 'POST',
    path,
    productionPath: `/webhook/${path}`,
    authentication: p.authentication || 'none',
    credentialName: Object.values(node.credentials || {})[0]?.name ?? null,
  };
  if (!p.public) result.blocking.push('The Chat Trigger is not public ("Make Chat Publicly Available" is off), so it has no production URL to call.');
  if (p.authentication === 'n8nUserAuth') result.blocking.push('The Chat Trigger uses n8n user auth, which an external app cannot use. Switch it to Basic Auth or None.');
  if (!node.webhookId) result.blocking.push('The export has no webhookId for the Chat Trigger, so its URL cannot be derived.');
  result.inputs.push({ name: 'chatInput', label: 'Message', type: 'textarea', required: true, _source: 'chat', _refs: [] });
  result.staticBody = { action: 'sendMessage' };
  result.sessionIdField = 'sessionId';
  const mode = p.options?.responseMode || 'lastNode';
  result.response.mode = mode;
  result.response.description =
    mode === 'responseNode'
      ? 'Responds via a Respond to Webhook node.'
      : 'Returns the output of the last node (usually { "output": "..." } for an AI agent).';
}

function analyzeForm(wf, node, result) {
  // The hub submits to the production form exactly like n8n's form page does
  // (multipart, keys field-0, field-1, ...), so the workflow runs unchanged.
  const p = node.parameters || {};
  const path = p.options?.path || p.path || node.webhookId || '';
  result.trigger = {
    type: 'form',
    node: node.name,
    method: 'POST',
    path,
    productionPath: `/form/${path}`,
    authentication: p.authentication || 'none',
    credentialName: Object.values(node.credentials || {})[0]?.name ?? null,
  };
  result.title = p.formTitle || node.name;
  if (p.formDescription) result.description = truncate(String(p.formDescription).replace(/\s+/g, ' ').trim(), 240);
  result.form = {
    path,
    submittedText: p.options?.respondWithOptions?.values?.formSubmittedText || '',
    buttonLabel: p.options?.buttonLabel || null,
    multiStep: false,
  };

  if (p.defineForm === 'json') {
    result.blocking.push('The form fields are defined by a JSON expression, so they cannot be read from the export. List the inputs by hand in the system file.');
  }

  const typeMap = { text: 'text', textarea: 'textarea', email: 'email', number: 'number', password: 'password', date: 'date', dropdown: 'select', file: 'file', checkbox: 'multiselect', radio: 'select', hiddenField: 'hidden' };
  (p.formFields?.values || []).forEach((f, index) => {
    const fieldType = f.fieldType || 'text';
    if (fieldType === 'html') return; // display-only, still counts for the field index
    const type = typeMap[fieldType] || 'text';
    const name = f.fieldName || f.fieldLabel || `field_${index}`;
    const input = { name, label: f.fieldLabel || humanize(name), type, required: Boolean(f.requiredField), formField: `field-${index}`, _source: 'form', _refs: [] };
    if (f.placeholder) input.placeholder = f.placeholder;
    if (type === 'hidden') input.default = f.fieldValue ?? '';
    else if (f.defaultValue !== undefined && f.defaultValue !== '') {
      input.default = type === 'number' && Number.isFinite(Number(f.defaultValue)) ? Number(f.defaultValue) : f.defaultValue;
    }
    const opts = f.fieldOptions?.values?.map((o) => o.option).filter(Boolean);
    if (type === 'select' || type === 'multiselect') {
      if (!opts?.length) {
        input.type = 'text';
      } else {
        input.options = opts.map((o) => ({ label: o, value: o }));
        // Checkbox and radio groups (and multi-select dropdowns) post a JSON array.
        if (fieldType === 'checkbox' || fieldType === 'radio' || f.multiselect) input.asArray = true;
        if (fieldType === 'dropdown' && f.multiselect) input.type = 'multiselect';
      }
    }
    if (type === 'file') {
      if (f.acceptFileTypes) input.accept = f.acceptFileTypes;
      if (f.multipleFiles) input.multiple = true;
    }
    result.inputs.push(input);
  });

  const later = [...reachable(wf.connections || {}, node.name)].map((n) => wf.nodes.find((x) => x.name === n)).filter(Boolean);
  const pages = later.filter((n) => n.type === 'n8n-nodes-base.form' && !n.disabled);
  const inputPages = pages.filter((n) => n.parameters?.operation !== 'completion');
  if (pages.length) {
    result.form.multiStep = true;
    if (inputPages.length) {
      result.notes.push(`This form has ${inputPages.length + 1} pages. The hub shows the later pages as steps, with the choices n8n builds for them.`);
    }
  }
  const mode = p.responseMode || 'onReceived';
  result.response.mode = mode;
  result.response.description = pages.length
    ? `Shows n8n form pages after submission: ${pages.map((n) => n.name).join(', ')}.`
    : result.form.submittedText
      ? `Confirms with: "${result.form.submittedText}"`
      : 'Confirms the submission.';
}

const KINDS = {
  formTrigger: 'form', form: 'form', webhook: 'webhook', chatTrigger: 'chat', scheduleTrigger: 'schedule',
  dataTable: 'table', code: 'code', if: 'condition', switch: 'condition', filter: 'condition',
  gmail: 'email', emailSend: 'email', respondToWebhook: 'reply', set: 'set', httpRequest: 'http',
};

/**
 * Picture of the workflow for the dashboard: node names, kinds, canvas positions and links.
 * Deliberately no parameters (no emails, URLs, code or credentials).
 */
export function buildDiagram(wf, triggerName) {
  const nodes = wf.nodes.filter((n) => n.type !== T.sticky && !n.disabled);
  const names = new Set(nodes.map((n) => n.name));
  const reach = triggerName ? new Set([triggerName, ...reachable(wf.connections || {}, triggerName)]) : null;
  const edges = [];
  for (const [from, v] of Object.entries(wf.connections || {})) {
    if (!names.has(from)) continue;
    const node = nodes.find((n) => n.name === from);
    const isCondition = /\.(if|filter)$/.test(node.type);
    (v.main || []).forEach((outs, output) => {
      for (const c of outs || []) {
        if (!names.has(c.node)) continue;
        const edge = { from, to: c.node };
        if (isCondition) edge.label = output === 0 ? 'yes' : 'no';
        edges.push(edge);
      }
    });
  }
  return {
    nodes: nodes.map((n) => ({
      name: n.name,
      kind: KINDS[n.type.split('.').pop()] ?? 'step',
      x: Math.round(n.position?.[0] ?? 0),
      y: Math.round(n.position?.[1] ?? 0),
      ...(reach && !reach.has(n.name) ? { other: true } : {}),
      ...(n.name === triggerName ? { start: true } : {}),
    })),
    edges,
  };
}

/** One analysis per enabled HTTP trigger (a workflow can have several forms/webhooks). */
export function analyzeAll(wf) {
  if (!wf || !Array.isArray(wf.nodes)) throw new Error('Not an n8n workflow export (no "nodes" array).');
  const http = wf.nodes.filter((n) => !n.disabled && [T.webhook, T.chat, T.form].includes(n.type));
  if (http.length <= 1) return [analyzeWorkflow(wf)];
  return http.map((n) => analyzeWorkflow(wf, { webhookNode: n.name, quiet: true }));
}

export function analyzeWorkflow(wf, { webhookNode, quiet = false } = {}) {
  if (!wf || !Array.isArray(wf.nodes)) throw new Error('Not an n8n workflow export (no "nodes" array).');
  const result = {
    workflowName: wf.name || null,
    workflowId: wf.id ?? null,
    active: typeof wf.active === 'boolean' ? wf.active : null,
    description: null,
    trigger: null,
    inputs: [],
    staticBody: null,
    sessionIdField: null,
    response: { mode: 'unknown', description: '' },
    notes: [],
    warnings: [],
    blocking: [],
    otherTriggers: [],
  };

  const sticky = wf.nodes.find((n) => n.type === T.sticky && n.parameters?.content);
  if (sticky) {
    result.description = truncate(
      sticky.parameters.content.replace(/[#*_`>]/g, '').replace(/\s+/g, ' ').trim(),
      240,
    );
  }

  const active = wf.nodes.filter((n) => !n.disabled);
  const http = active.filter((n) => [T.webhook, T.chat, T.form].includes(n.type));
  result.otherTriggers = active
    .filter((n) => /trigger$/i.test(n.type) && ![T.chat, T.form].includes(n.type))
    .map((n) => `${n.name} (${n.type})`);

  let trigger = webhookNode ? http.find((n) => n.name === webhookNode) : null;
  if (webhookNode && !trigger) throw new Error(`No enabled Webhook/Chat/Form trigger named "${webhookNode}".`);
  trigger ||= http.find((n) => n.type === T.webhook) || http.find((n) => n.type === T.chat) || http[0];

  if (!trigger) {
    result.blocking.push(
      `The workflow has no HTTP trigger (Webhook, Chat Trigger or Form Trigger), so it cannot be called from the hub.${result.otherTriggers.length ? ` Triggers found: ${result.otherTriggers.join(', ')}.` : ''} Add a Webhook node to it, then analyze again.`,
    );
    return result;
  }
  if (http.length > 1 && !quiet) {
    result.warnings.push(
      `Several HTTP triggers exist (${http.map((n) => n.name).join(', ')}). Using "${trigger.name}". Pick another with --webhook-node.`,
    );
  }

  if (trigger.type === T.webhook) analyzeWebhook(wf, trigger, result);
  else if (trigger.type === T.chat) analyzeChat(wf, trigger, result);
  else analyzeForm(wf, trigger, result);

  result.diagram = buildDiagram(wf, trigger.name);
  const auth = result.trigger.authentication;
  if (auth === 'jwtAuth') result.warnings.push('Webhook uses JWT auth: set AUTH_TYPE=bearer and BEARER_TOKEN to a token the n8n credential accepts.');
  if (result.active === false) {
    result.warnings.push('The export says the workflow is inactive. Production webhooks and forms only work while the workflow is active.');
  }
  if (result.trigger.type !== 'form' && result.inputs.length === 0 && result.blocking.length === 0) {
    result.warnings.push('No input fields were found. The workflow may not need input; if it does, add pinned data to the trigger node or define inputs by hand.');
  }
  return result;
}

// ------------------------------------------------------------------ outputs

const AUTH_ENV = { none: 'none', basicAuth: 'basic', headerAuth: 'header', jwtAuth: 'bearer' };

export function buildSystemConfig({ id, analysis, existing, order, sourceFile }) {
  const placeholder = !existing || existing.needsAnalysis === true;
  const reviewed = new Map((placeholder ? [] : existing.inputs || []).map((i) => [i.name, i]));
  const inputs = analysis.inputs.map((inp) => {
    const clean = Object.fromEntries(Object.entries(inp).filter(([k, v]) => !k.startsWith('_') && v !== undefined));
    // Keep hand edits (labels, types, required, options...) made after an earlier analysis.
    if (!reviewed.has(inp.name)) return clean;
    const merged = { ...clean, ...reviewed.get(inp.name), name: inp.name };
    if (clean.formField) merged.formField = clean.formField; // position always comes from the export
    return merged;
  });

  const name = placeholder ? analysis.title || analysis.workflowName || existing?.name || id : existing.name;
  const config = {
    id,
    name,
    description: placeholder
      ? analysis.description || (analysis.workflowName ? `Runs the n8n workflow "${analysis.workflowName}".` : '')
      : existing.description,
    group: existing?.group ?? analysis.workflowName ?? null,
    accent: existing?.accent || ACCENTS[order % ACCENTS.length],
    order: existing?.order ?? order + 1,
    envPrefix: existing?.envPrefix || `N8N_${id.toUpperCase().replace(/[^A-Z0-9]/g, '_')}`,
    needsAnalysis: analysis.blocking.length > 0,
    trigger: analysis.trigger?.type || 'none',
    request: { method: analysis.trigger?.method || 'POST' },
    response: analysis.response,
    inputs,
    notes: analysis.notes,
    source: {
      file: sourceFile,
      workflowName: analysis.workflowName,
      workflowId: analysis.workflowId,
      active: analysis.active,
      triggerNode: analysis.trigger?.node ?? null,
      productionPath: analysis.trigger?.productionPath ?? null,
      authentication: analysis.trigger?.authentication ?? null,
      analyzedAt: new Date().toISOString(),
    },
  };
  if (existing?.hidden) config.hidden = true;
  if (existing?.icon) config.icon = existing.icon;
  if (existing?.baseUrlEnv) config.baseUrlEnv = existing.baseUrlEnv;
  if (existing?.pausedText) config.pausedText = existing.pausedText;
  if (existing?.about) config.about = existing.about; // hand-written description, kept on re-analysis
  if (analysis.diagram) config.diagram = analysis.diagram;
  if (analysis.form) config.form = analysis.form;
  if (analysis.blocking.length) config.blockingIssues = analysis.blocking;
  if (analysis.staticBody) config.request.staticBody = analysis.staticBody;
  if (analysis.sessionIdField) config.request.sessionIdField = analysis.sessionIdField;
  if (existing?.request?.timeoutMs) config.request.timeoutMs = existing.request.timeoutMs;
  return config;
}

export function renderReport(id, analysis, config) {
  const t = analysis.trigger;
  const lines = [
    `# Workflow analysis: ${id}`,
    '',
    `- Workflow: **${analysis.workflowName ?? '(unnamed)'}**${analysis.workflowId ? ` (id \`${analysis.workflowId}\`)` : ''}`,
    `- Active in export: ${analysis.active === null ? 'unknown' : analysis.active ? 'yes' : '**no**'}`,
    `- Analyzed: ${config.source.analyzedAt}`,
    `- Status in hub: ${config.needsAnalysis ? '**blocked** (see below)' : 'ready once the env variables are set'}`,
    '',
    '## Trigger',
    '',
  ];
  if (t) {
    lines.push(
      `- Node: \`${t.node}\` (${t.type})`,
      `- Method: \`${t.method}\``,
      `- Production URL: \`<your n8n base URL>${t.productionPath}\``,
      `- Authentication: \`${t.authentication}\`${t.credentialName ? ` (credential "${t.credentialName}")` : ''}`,
    );
  } else {
    lines.push('- None callable over HTTP.');
  }
  if (analysis.otherTriggers.length) lines.push(`- Other triggers: ${analysis.otherTriggers.join(', ')}`);

  lines.push('', '## Inputs', '');
  if (analysis.inputs.length) {
    lines.push('| Field | Type | Required | From | Used by | Sample |', '|---|---|---|---|---|---|');
    // For forms, "From" is the n8n form position (field-N) the value is sent as.
    for (const i of analysis.inputs) {
      const sub = i._subpaths?.length ? ` (keys: ${i._subpaths.join(', ')})` : '';
      lines.push(
        `| \`${i.name}\` | ${i.type}${sub} | ${i.required ? 'yes' : 'no'} | ${i.formField ?? i._source} | ${(i._refs || []).join(', ') || '-'} | ${i._sample !== undefined ? `\`${String(i._sample).replace(/\|/g, '\\|')}\`` : '-'} |`,
      );
    }
    lines.push(
      '',
      'Types come from pinned sample data where present, otherwise from how the field is used. "Required" cannot be read from a webhook export: review it, and edit labels, types, `required`, `options` or `help` in',
      `\`backend/systems/${id}.json\`. Re-running the analyzer keeps those edits.`,
    );
  } else {
    lines.push('No input fields found.');
  }

  lines.push('', '## Output', '', `- Response mode: \`${analysis.response.mode}\``, `- ${analysis.response.description || 'n/a'}`);
  const issues = [
    ...analysis.blocking.map((b) => `- **Blocking:** ${b}`),
    ...analysis.warnings.map((w) => `- ${w}`),
    ...analysis.notes.map((n) => `- ${n}`),
  ];
  lines.push('', '## Issues and notes', '', ...(issues.length ? issues : ['- None.']));

  const prefix = config.envPrefix;
  lines.push(
    '',
    '## Server environment (backend/.env)',
    '',
    '```dotenv',
    ...(t?.type === 'form'
      ? ['# Shared by all form systems:', 'N8N_BASE_URL=https://<your-n8n-host>', `# Optional override for this form: ${prefix}_FORM_URL=https://<your-n8n-host>${t.productionPath}`]
      : [`${prefix}_WEBHOOK_URL=https://<your-n8n-host>${t?.productionPath ?? '/webhook/<path>'}`]),
    `${prefix}_AUTH_TYPE=${AUTH_ENV[t?.authentication] ?? 'none'}`,
  );
  if (t?.authentication === 'headerAuth') lines.push(`${prefix}_AUTH_HEADER_NAME=<header name from the n8n credential>`, `${prefix}_AUTH_HEADER_VALUE=<header value>`);
  if (t?.authentication === 'basicAuth') lines.push(`${prefix}_BASIC_USER=<user>`, `${prefix}_BASIC_PASSWORD=<password>`);
  if (t?.authentication === 'jwtAuth') lines.push(`${prefix}_BEARER_TOKEN=<jwt>`);
  lines.push('```', '');
  return lines.join('\n');
}

// ------------------------------------------------------------------ CLI

function parseArgs(argv) {
  const args = { dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') args.dryRun = true;
    else if (['--file', '--id', '--webhook-node', '--workflows-dir', '--systems-dir', '--reports-dir'].includes(a)) {
      args[a.slice(2).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = argv[++i];
    } else if (a === '--help' || a === '-h') args.help = true;
    else throw new Error(`Unknown argument: ${a}`);
  }
  return args;
}

function loadExport(file) {
  const data = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  if (Array.isArray(data)) {
    if (data.length === 1) return data[0];
    throw new Error(`${path.basename(file)} holds ${data.length} workflows (${data.map((w) => w.name).join(', ')}). Export each workflow to its own file.`);
  }
  return data;
}

export function runCli(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help) {
    console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]);
    return 0;
  }
  const workflowsDir = path.resolve(args.workflowsDir || path.join(ROOT, 'workflows'));
  const systemsDir = path.resolve(args.systemsDir || path.join(ROOT, 'backend', 'systems'));
  const reportsDir = path.resolve(args.reportsDir || path.join(workflowsDir, 'reports'));

  let jobs;
  if (args.file) {
    jobs = [{ file: path.resolve(args.file), id: args.id || slugify(path.basename(args.file, '.json')) }];
  } else {
    if (!fs.existsSync(workflowsDir)) throw new Error(`No ${workflowsDir} folder.`);
    jobs = fs
      .readdirSync(workflowsDir)
      .filter((f) => f.toLowerCase().endsWith('.json'))
      .sort()
      .map((f) => ({ file: path.join(workflowsDir, f), id: slugify(path.basename(f, '.json')) }));
    if (!jobs.length) {
      console.log(`No .json exports in ${workflowsDir}. Export each n8n workflow (Workflow menu > Download) and save it there as system-a.json, system-b.json, ...`);
      return 1;
    }
  }

  // Each workflow file can hold several entry points (e.g. two forms): one system each.
  const units = [];
  let failures = 0;
  for (const { file, id } of jobs) {
    try {
      const wf = loadExport(file);
      const analyses = args.webhookNode ? [analyzeWorkflow(wf, { webhookNode: args.webhookNode })] : analyzeAll(wf);
      for (const analysis of analyses) {
        let unitId = id;
        if (analyses.length > 1 || (!args.id && analysis.trigger?.type === 'form')) {
          unitId = analysis.trigger?.type === 'form' ? slugify(analysis.trigger.path) : `${id}-${slugify(analysis.trigger?.node ?? 'trigger')}`;
        }
        units.push({ file, id: unitId, analysis });
      }
    } catch (err) {
      failures++;
      console.error(`[FAILED] ${path.basename(file)}: ${err.message}`);
    }
  }
  const seen = new Set();
  for (const u of units) {
    if (seen.has(u.id)) throw new Error(`Two entry points map to the same system id "${u.id}". Rename one export file.`);
    seen.add(u.id);
  }

  units.forEach(({ file, id, analysis }, index) => {
    try {
      const target = path.join(systemsDir, `${id}.json`);
      const existing = fs.existsSync(target) ? JSON.parse(fs.readFileSync(target, 'utf8')) : null;
      const config = buildSystemConfig({
        id,
        analysis,
        existing,
        order: existing?.order ? existing.order - 1 : index,
        sourceFile: path.relative(ROOT, file).replace(/\\/g, '/'),
      });
      const report = renderReport(id, analysis, config);

      if (args.dryRun) {
        console.log(JSON.stringify(config, null, 2));
        console.log(report);
      } else {
        fs.mkdirSync(systemsDir, { recursive: true });
        fs.mkdirSync(reportsDir, { recursive: true });
        fs.writeFileSync(target, `${JSON.stringify(config, null, 2)}\n`);
        fs.writeFileSync(path.join(reportsDir, `${id}.md`), report);
      }
      const status = config.needsAnalysis ? 'BLOCKED' : 'ok';
      console.log(
        `[${status}] ${id}: "${analysis.title || analysis.workflowName}" (${analysis.workflowName}) - ${analysis.trigger?.type ?? 'no HTTP trigger'} ${analysis.trigger?.productionPath ?? ''}, ${analysis.inputs.length} input(s)${analysis.form?.multiStep ? ', multi-page' : ''}`,
      );
      for (const b of analysis.blocking) console.log(`    blocking: ${b}`);
      for (const w of analysis.warnings) console.log(`    warning:  ${w}`);
    } catch (err) {
      failures++;
      console.error(`[FAILED] ${path.basename(file)}: ${err.message}`);
    }
  });
  if (!args.dryRun) console.log(`\nSystem files: ${systemsDir}\nReports:      ${reportsDir}\nRestart the backend to load changes.`);
  return failures ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    process.exitCode = runCli();
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
