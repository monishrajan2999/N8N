import crypto from 'node:crypto';

/**
 * Calls an existing n8n workflow through its production webhook and normalizes
 * the response into { kind: json|text|binary|empty, contentType, data, ... }.
 * The workflow logic itself stays in n8n; this module only forwards input.
 */

export class WorkflowError extends Error {
  constructor(message, { code = 'WORKFLOW_ERROR', httpStatus = null, details } = {}) {
    super(message);
    this.name = 'WorkflowError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.details = details;
  }
}

function applyAuth(headers, auth) {
  switch (auth?.type) {
    case 'header':
      headers[auth.headerName] = auth.headerValue;
      break;
    case 'basic':
      headers.Authorization = `Basic ${Buffer.from(`${auth.user}:${auth.password ?? ''}`).toString('base64')}`;
      break;
    case 'bearer':
      headers.Authorization = `Bearer ${auth.token}`;
      break;
    default:
      break;
  }
}

function asField(value) {
  return typeof value === 'string' ? value : JSON.stringify(value);
}

function fileNameFrom(disposition) {
  if (!disposition) return null;
  const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(disposition);
  if (star) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ''));
    } catch {
      /* fall through */
    }
  }
  const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(disposition);
  return plain ? plain[1].trim() : null;
}

async function readLimited(res, maxBytes) {
  if (!res.body) return Buffer.alloc(0);
  const declared = Number(res.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) {
    await res.body.cancel().catch(() => {});
    throw new WorkflowError(`The workflow response is larger than the ${Math.round(maxBytes / 1048576)} MB limit.`, {
      code: 'RESPONSE_TOO_LARGE',
    });
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of res.body) {
    total += chunk.length;
    if (total > maxBytes) {
      throw new WorkflowError(`The workflow response is larger than the ${Math.round(maxBytes / 1048576)} MB limit.`, {
        code: 'RESPONSE_TOO_LARGE',
      });
    }
    chunks.push(Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}

const TEXT_MIMES = new Set([
  'application/xml', 'application/javascript', 'application/x-www-form-urlencoded', 'application/csv', 'application/x-ndjson',
]);

export function decodeBody(buf, contentType, disposition) {
  const mime = (contentType || '').split(';')[0].trim().toLowerCase();
  if (buf.length === 0) return { kind: 'empty', contentType: mime || null, data: null, size: 0 };

  if (mime === 'application/json' || mime.endsWith('+json')) {
    const text = buf.toString('utf8');
    try {
      return { kind: 'json', contentType: mime, data: JSON.parse(text), size: buf.length };
    } catch {
      return { kind: 'text', contentType: mime, data: text, size: buf.length };
    }
  }
  if (!mime || mime.startsWith('text/') || TEXT_MIMES.has(mime) || mime.endsWith('+xml')) {
    const text = buf.toString('utf8');
    if (!mime) {
      try {
        return { kind: 'json', contentType: 'application/json', data: JSON.parse(text), size: buf.length };
      } catch {
        /* plain text */
      }
    }
    return { kind: 'text', contentType: mime || 'text/plain', data: text, size: buf.length };
  }
  return {
    kind: 'binary',
    contentType: mime,
    data: buf.toString('base64'),
    size: buf.length,
    fileName: fileNameFrom(disposition),
  };
}

function scrub(text, url) {
  let out = String(text ?? '');
  try {
    const u = new URL(url);
    for (const secret of [url, u.href, u.pathname]) {
      if (secret && secret.length > 1) out = out.split(secret).join('[webhook]');
    }
    const lastSegment = u.pathname.split('/').filter(Boolean).pop();
    if (lastSegment && lastSegment.length >= 6) out = out.split(lastSegment).join('[webhook]');
  } catch {
    /* ignore */
  }
  return out.slice(0, 1000);
}

function describeHttpError(status, output, url) {
  const raw =
    output.kind === 'json'
      ? output.data?.message ?? output.data?.error ?? JSON.stringify(output.data)
      : output.kind === 'text'
        ? output.data
        : '';
  const said = raw ? ` n8n said: ${scrub(raw, url)}` : '';
  if (status === 404) {
    return 'The n8n webhook was not found (404). Check that the workflow is active and that the production webhook URL and HTTP method are correct.';
  }
  if (status === 401 || status === 403) {
    return `n8n rejected the request credentials (${status}). Check this system's AUTH settings on the server.`;
  }
  if (status >= 500) return `The workflow failed in n8n (HTTP ${status}).${said}`;
  return `n8n returned HTTP ${status}.${said}`;
}

/**
 * @param {object} p
 * @param {object} p.system   normalized system definition
 * @param {object} p.runtime  resolveRuntime() result (URL + auth)
 * @param {object} p.values   validated input values
 * @param {object} p.files    validated files { field: [multerFile] }
 * @param {object} p.limits   config.limits
 */
export async function callWebhook({ system, runtime, values, files = {}, limits, signal }) {
  const method = system.request.method;
  const url = new URL(runtime.url);
  const headers = {
    'User-Agent': 'workflow-hub/1.0',
    Accept: 'application/json, text/plain;q=0.9, */*;q=0.8',
  };
  applyAuth(headers, runtime.auth);

  const payload = { ...system.request.staticBody, ...values };
  if (system.request.sessionIdField && !payload[system.request.sessionIdField]) {
    payload[system.request.sessionIdField] = crypto.randomUUID();
  }

  let body;
  if (method === 'GET' || method === 'HEAD') {
    for (const [k, v] of Object.entries(payload)) {
      if (Array.isArray(v)) v.forEach((item) => url.searchParams.append(k, asField(item)));
      else url.searchParams.set(k, asField(v));
    }
  } else if (Object.keys(files).length > 0) {
    const form = new FormData();
    for (const [k, v] of Object.entries(payload)) form.append(k, asField(v));
    for (const [field, list] of Object.entries(files)) {
      for (const f of list) {
        form.append(field, new Blob([f.buffer], { type: f.mimetype || 'application/octet-stream' }), f.originalname || field);
      }
    }
    body = form;
  } else {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(payload);
  }

  const timeoutMs = runtime.timeoutMs || system.request.timeoutMs || limits.defaultTimeoutMs;
  const signals = [AbortSignal.timeout(timeoutMs)];
  if (signal) signals.push(signal);

  let res;
  try {
    res = await fetch(url, { method, headers, body, redirect: 'manual', signal: AbortSignal.any(signals) });
  } catch (err) {
    if (err?.name === 'TimeoutError') {
      throw new WorkflowError(
        `n8n did not respond within ${Math.round(timeoutMs / 1000)} s. The workflow may still be running in n8n; check its execution list there.`,
        { code: 'TIMEOUT' },
      );
    }
    if (err?.name === 'AbortError') throw new WorkflowError('The execution was cancelled.', { code: 'ABORTED' });
    const cause = err?.cause?.code || err?.cause?.name || 'network error';
    throw new WorkflowError(`Could not reach n8n (${cause}).`, { code: 'UNREACHABLE' });
  }

  let buf;
  try {
    buf = await readLimited(res, limits.maxResponseBytes);
  } catch (err) {
    if (err instanceof WorkflowError) throw err;
    if (err?.name === 'TimeoutError') {
      throw new WorkflowError(`n8n did not finish sending its response within ${Math.round(timeoutMs / 1000)} s.`, {
        code: 'TIMEOUT',
      });
    }
    throw new WorkflowError('The connection to n8n broke while reading the response.', { code: 'READ_FAILED' });
  }

  const output = decodeBody(buf, res.headers.get('content-type'), res.headers.get('content-disposition'));

  if (res.status >= 300 && res.status < 400) {
    throw new WorkflowError(`n8n answered with a redirect (HTTP ${res.status}). Check the webhook URL.`, {
      code: 'REDIRECT',
      httpStatus: res.status,
    });
  }
  if (!res.ok) {
    throw new WorkflowError(describeHttpError(res.status, output, runtime.url), {
      code: `N8N_HTTP_${res.status}`,
      httpStatus: res.status,
    });
  }

  return { httpStatus: res.status, ...output };
}
