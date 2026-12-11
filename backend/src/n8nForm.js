import { WorkflowError } from './n8nClient.js';
import { htmlBlocks } from './htmlBlocks.js';

/**
 * Talks to n8n Form Trigger workflows the same way n8n's own form page does,
 * so the workflows run unchanged:
 *   1. POST multipart/form-data to /form/<path>, one entry per field: field-0, field-1, ...
 *      (checkbox groups are sent as a JSON array, like the n8n page does)
 *   2. Multi-page forms answer {"formWaitingUrl": ".../form-waiting/<id>?signature=..."}.
 *      Poll <formWaitingUrl>/n8n-execution-status until it says "form-waiting" (next page
 *      ready), "success", or an error state.
 *   3. GET the waiting URL to read the next page. A page with inputs becomes the next
 *      step in the hub; a page without inputs is the form's completion message.
 *   4. The next page's answers are POSTed to the waiting URL; repeat from 2.
 */

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", '#x27': "'", '#x2F': '/' };

export function decodeEntities(s) {
  return String(s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e) => {
    if (ENTITIES[e] !== undefined) return ENTITIES[e];
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return m;
  });
}

export function htmlToText(html) {
  return decodeEntities(
    String(html)
      .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h\d|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, ''),
  )
    .split('\n')
    .map((l) => l.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function attr(tag, name) {
  const m = new RegExp(`\\b${name}\\s*=\\s*(?:'([^']*)'|"([^"]*)"|([^\\s>]+))`, 'i').exec(tag);
  return m ? decodeEntities(m[1] ?? m[2] ?? m[3] ?? '') : null;
}

const hasClass = (tag, cls) => new RegExp(`(^|\\s)${cls}(\\s|$)`).test(attr(tag, 'class') || '');

/** Parses an n8n form page into a step definition, or a completion message. */
export function parseFormPage(html) {
  const formStart = html.search(/<form\b[^>]*id=['"]n8n-form['"]/i);
  const formEnd = formStart >= 0 ? html.indexOf('</form>', formStart) : -1;
  const formHtml = formStart >= 0 ? html.slice(formStart, formEnd > 0 ? formEnd : undefined) : '';
  const headerHtml = formHtml || html;
  const title = htmlToText(/<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(headerHtml)?.[1] ?? '');
  const description = htmlToText(/<div class=['"]form-header['"]>[\s\S]*?<\/h1>([\s\S]*?)<\/div>/i.exec(headerHtml)?.[1] ?? '');

  const fields = [];
  if (formHtml) {
    const tagRe = /<(input|select|textarea|div)\b[^>]*\bid\s*=\s*['"](field-\d+)['"][^>]*>/gi;
    let m;
    while ((m = tagRe.exec(formHtml))) {
      const [tag, el, id] = m;
      const rest = formHtml.slice(m.index + tag.length);
      const before = formHtml.slice(0, m.index);
      const labelFor = new RegExp(`<label[^>]*\\bfor=['"]${id}['"][^>]*>([\\s\\S]*?)</label>`, 'i').exec(formHtml);
      const lastLabel = [...before.matchAll(/<label\b[^>]*>([\s\S]*?)<\/label>/gi)].pop();
      const label = htmlToText((labelFor ?? lastLabel)?.[1] ?? id) || id;
      const required = hasClass(tag, 'form-required');
      const field = { name: id, formField: id, label, required };
      const lower = el.toLowerCase();

      if (lower === 'input') {
        const type = (attr(tag, 'type') || 'text').toLowerCase();
        if (type === 'checkbox' || type === 'radio') continue; // options of a group, handled with the group
        const placeholder = attr(tag, 'placeholder');
        if (placeholder) field.placeholder = placeholder;
        if (type === 'hidden') {
          Object.assign(field, { type: 'hidden', default: attr(tag, 'value') ?? '' });
        } else if (type === 'file') {
          Object.assign(field, { type: 'file' });
          if (attr(tag, 'accept')) field.accept = attr(tag, 'accept');
          if (/\bmultiple\b/i.test(tag)) field.multiple = true;
        } else {
          const map = { email: 'email', number: 'number', date: 'date', password: 'password', url: 'url', 'datetime-local': 'datetime' };
          field.type = map[type] ?? 'text';
          const value = attr(tag, 'value');
          if (value) field.default = value;
        }
      } else if (lower === 'textarea') {
        field.type = 'textarea';
        const placeholder = attr(tag, 'placeholder');
        if (placeholder) field.placeholder = placeholder;
      } else if (lower === 'select') {
        const body = rest.slice(0, rest.search(/<\/select>/i));
        field.type = /\bmultiple\b/i.test(tag) ? 'multiselect' : 'select';
        field.options = [...body.matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/gi)]
          .map(([, attrs, text]) => ({ value: attr(`<o ${attrs}>`, 'value') ?? htmlToText(text), label: htmlToText(text) }))
          .filter((o) => o.value !== '');
        if (!field.options.length) continue;
      } else {
        // <div class='multiselect' id='field-N'> with checkbox (or radio-style) options
        if (!hasClass(tag, 'multiselect')) continue;
        const end = rest.search(new RegExp(`error-${id}\\b`));
        const body = end >= 0 ? rest.slice(0, end) : rest;
        const options = [...body.matchAll(/<input\b[^>]*>/gi)]
          .filter(([t]) => /type\s*=\s*['"]?(checkbox|radio)/i.test(t))
          .map(([t]) => attr(t, 'value'))
          .filter((v) => v !== null)
          .map((v) => ({ value: v, label: v }));
        if (!options.length) continue;
        field.options = options;
        const single = attr(tag, 'data-radio-select') !== null || attr(tag, 'data-exact-select') === '1' || attr(tag, 'data-max-select') === '1';
        field.type = single ? 'select' : 'multiselect';
        field.asArray = true; // n8n reads checkbox groups as a JSON array
      }
      fields.push(field);
    }
  }

  // n8n embeds a per-page token that its page script sends back as x-auth-token.
  const authToken = /const\s+authToken\s*=\s*'([^']*)'/.exec(html)?.[1] || null;
  const buttonHtml = /<button\b[^>]*id=['"]submit-btn['"][^>]*>([\s\S]*?)<\/button>/i.exec(formHtml)?.[1] ?? '';
  const visible = fields.filter((f) => f.type !== 'hidden');
  return {
    title,
    description,
    buttonLabel: htmlToText(buttonHtml.replace(/<svg[\s\S]*?<\/svg>/gi, '')) || null,
    fields,
    blocks: htmlBlocks(formHtml),
    authToken,
    isStep: visible.length > 0,
    completion: visible.length > 0 ? null : { title: title || htmlToText(/<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html)?.[1] ?? ''), text: completionText(html) },
  };
}

function completionText(html) {
  const card = /<div class=['"]card['"][^>]*>([\s\S]*?)<\/section>/i.exec(html)?.[1] ?? html;
  const body = card.replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, '').replace(/<div class=['"]card['"] id=['"]submitted-form['"][\s\S]*$/i, '');
  return htmlToText(body);
}

// ---------------------------------------------------------------- HTTP

function authHeaders(auth) {
  if (auth?.type === 'basic') {
    return { Authorization: `Basic ${Buffer.from(`${auth.user}:${auth.password ?? ''}`).toString('base64')}` };
  }
  if (auth?.type === 'header') return { [auth.headerName]: auth.headerValue };
  if (auth?.type === 'bearer') return { Authorization: `Bearer ${auth.token}` };
  return {};
}

async function request(url, init, timeoutMs, what) {
  try {
    const res = await fetch(url, { redirect: 'manual', ...init, signal: AbortSignal.timeout(timeoutMs) });
    const text = await res.text();
    return { status: res.status, text, location: res.headers.get('location'), contentType: res.headers.get('content-type') || '' };
  } catch (err) {
    if (err?.name === 'TimeoutError') throw new WorkflowError(`n8n did not answer within ${Math.round(timeoutMs / 1000)} s (${what}).`, { code: 'TIMEOUT' });
    throw new WorkflowError(`Could not reach n8n (${err?.cause?.code || 'network error'}).`, { code: 'UNREACHABLE' });
  }
}

function encodeValue(def, value) {
  if (value === undefined || value === null) return def.type === 'multiselect' || def.asArray ? '[]' : '';
  if (def.asArray || def.type === 'multiselect') return JSON.stringify(Array.isArray(value) ? value.map(String) : [String(value)]);
  return typeof value === 'string' ? value : String(value);
}

/** Builds the multipart body n8n's form page would send for these field definitions. */
export function buildFormData(defs, values, files = {}) {
  const form = new FormData();
  for (const def of defs) {
    const key = def.formField || def.name;
    if (def.type === 'file') {
      for (const f of files[def.name] || []) {
        form.append(key, new Blob([f.buffer], { type: f.mimetype || 'application/octet-stream' }), f.originalname || key);
      }
      continue;
    }
    const value = def.type === 'hidden' ? (values[def.name] ?? def.default ?? '') : values[def.name];
    form.append(key, encodeValue(def, value));
  }
  return form;
}

function httpError(res) {
  if (res.status === 404) {
    return new WorkflowError('The n8n form was not found (404). Check that the workflow is active and the form path is right.', {
      code: 'N8N_HTTP_404',
      httpStatus: 404,
    });
  }
  if (res.status === 401 || res.status === 403) {
    return new WorkflowError(`n8n refused the form submission (${res.status}). Check the form's authentication settings.`, {
      code: `N8N_HTTP_${res.status}`,
      httpStatus: res.status,
    });
  }
  if (res.status === 413) return new WorkflowError('n8n rejected the upload as too large (413).', { code: 'N8N_HTTP_413', httpStatus: 413 });
  return new WorkflowError(`n8n returned HTTP ${res.status} for the form submission.`, { code: `N8N_HTTP_${res.status}`, httpStatus: res.status });
}

/**
 * Submits one page. Returns the next state:
 *   { kind: 'waiting', waitingUrl }     multi-page form: poll for the next page
 *   { kind: 'done', output }            finished; output is a message
 */
export async function submitPage({ url, defs, values, files, auth, timeoutMs, submittedText, pageToken }) {
  const headers = { 'User-Agent': 'workflow-hub/1.0', ...authHeaders(auth) };
  if (pageToken) headers['x-auth-token'] = pageToken;
  const res = await request(
    url,
    { method: 'POST', headers, body: buildFormData(defs, values, files) },
    timeoutMs,
    'form submission',
  );
  if (res.status >= 300 && res.status < 400 && res.location) {
    return { kind: 'done', output: message('Submitted', submittedText || 'Your response has been recorded.', { link: res.location }) };
  }
  if (res.status < 200 || res.status >= 300) throw httpError(res);

  let json = null;
  try {
    json = JSON.parse(res.text);
  } catch {
    /* not JSON */
  }
  if (json?.formWaitingUrl) return { kind: 'waiting', waitingUrl: json.formWaitingUrl };
  if (json?.redirectURL) return { kind: 'done', output: message('Submitted', submittedText || 'Your response has been recorded.', { link: json.redirectURL }) };
  if (json?.formSubmittedText) return { kind: 'done', output: message('Form submitted', json.formSubmittedText) };
  if (res.text && /<html|<h1/i.test(res.text)) {
    const page = parseFormPage(res.text);
    if (page.completion && (page.completion.title || page.completion.text)) {
      return { kind: 'done', output: message(page.completion.title || 'Form submitted', page.completion.text || submittedText || '') };
    }
  }
  return { kind: 'done', output: message('Form submitted', submittedText || 'Your response has been recorded.') };
}

export function message(title, text, extra = {}) {
  const body = { title, message: text, ...extra };
  const json = JSON.stringify(body);
  return { kind: 'message', contentType: 'text/plain', data: body, size: Buffer.byteLength(json) };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Does what n8n's completion page does in a browser: post back to the waiting URL so the
 * paused execution continues, then wait until n8n reports the run finished.
 * Returns notices for the user (empty when everything after the page succeeded).
 */
async function acknowledgeCompletion({ waitingUrl, statusUrl, headers, deadline, pageToken }) {
  // Same request as n8n's form-trigger-completion page script: POST to the page URL
  // (signature kept), x-auth-token from the page, and the body fetch() sends for `{}`.
  const ackHeaders = { ...headers, 'Content-Type': 'text/plain;charset=UTF-8' };
  if (pageToken) ackHeaders['x-auth-token'] = pageToken;
  const ack = await request(waitingUrl, { method: 'POST', headers: ackHeaders, body: '[object Object]' }, 30_000, 'completion acknowledgement');
  if (ack.status < 200 || ack.status >= 400) {
    return [`n8n showed its confirmation page but did not accept the hand-back (HTTP ${ack.status}). Steps after that page (such as emails) may not have run; check the execution in n8n.`];
  }
  let delay = 1000;
  const until = Math.min(deadline, Date.now() + 90_000);
  while (Date.now() < until) {
    const res = await request(statusUrl, { headers }, 30_000, 'status check');
    const status = res.text.trim();
    if (status === 'success') return [];
    if (status === 'null') return [];
    if (['canceled', 'crashed', 'error'].includes(status)) {
      return [`The confirmation was shown, but a step after it failed in n8n (${status}). Emails or other follow-up actions may not have been sent; check the execution in n8n.`];
    }
    await sleep(delay);
    delay = Math.min(Math.round(delay * 1.3), 5000);
  }
  return ['The confirmation was shown, but n8n had not finished the remaining steps (such as emails) when the hub stopped checking. Check the execution in n8n.'];
}

/**
 * Waits on a multi-page form execution. Returns
 *   { kind: 'step', page }   the next page needs the user's input
 *   { kind: 'done', output, notices }
 */
export const DEFAULT_PAUSED_TEXT =
  'The workflow is now paused in n8n, waiting for someone to respond (for example an approval email with Approve / Disapprove buttons). ' +
  'It continues in n8n by itself once they respond; nothing more is needed here.';

export async function followWaiting({ waitingUrl, auth, timeoutMs, submittedText, pausedText, pollMs = 1000, pauseGraceMs = 20_000 }) {
  const statusUrl = new URL(waitingUrl);
  statusUrl.pathname += '/n8n-execution-status';
  const headers = { 'User-Agent': 'workflow-hub/1.0', ...authHeaders(auth) };
  const deadline = Date.now() + timeoutMs;
  let delay = pollMs;
  let pausedSince = null;

  while (Date.now() < deadline) {
    const res = await request(statusUrl, { headers }, Math.min(30_000, timeoutMs), 'status check');
    const status = res.text.trim();

    // "waiting" (not "form-waiting"): paused on a non-form node, e.g. Gmail "send and wait
    // for approval" or a long Wait. That can last days, so report it instead of timing out.
    if (status === 'waiting') {
      pausedSince ??= Date.now();
      if (Date.now() - pausedSince >= pauseGraceMs) {
        return { kind: 'done', output: message('Waiting for approval', pausedText || DEFAULT_PAUSED_TEXT, { paused: true }) };
      }
    } else {
      pausedSince = null;
    }

    if (status === 'form-waiting' || status === 'success') {
      const page = await request(waitingUrl, { headers }, Math.min(30_000, timeoutMs), 'next page');
      if (page.status >= 200 && page.status < 300 && page.text) {
        const parsed = parseFormPage(page.text);
        if (parsed.isStep && status === 'form-waiting') return { kind: 'step', page: parsed };
        const hasCompletion = parsed.completion && (parsed.completion.title || parsed.completion.text) && !/Form Submitted|Your response has been recorded/i.test(parsed.completion.title || '');
        if (hasCompletion) {
          const output = message(parsed.completion.title || 'Done', parsed.completion.text);
          if (status !== 'form-waiting') return { kind: 'done', output };
          // The execution is paused on a completion ("form ending") page. In a browser, that
          // page's script reports back to n8n, which then runs the nodes after it (e.g. emails).
          const notices = await acknowledgeCompletion({ waitingUrl, statusUrl, headers, deadline, pageToken: parsed.authToken });
          return { kind: 'done', output, notices };
        }
      }
      if (status === 'success') return { kind: 'done', output: message('Form submitted', submittedText || 'The workflow finished.') };
    } else if (status === 'null') {
      return {
        kind: 'done',
        output: message('Form submitted', submittedText || 'Your response has been recorded.'),
        notices: ['n8n accepted the form but could not report the final status. Enable "Save successful production executions" in the workflow settings to see it.'],
      };
    } else if (['canceled', 'crashed', 'error'].includes(status)) {
      throw new WorkflowError(`The workflow stopped in n8n (${status}).`, { code: `N8N_${status.toUpperCase()}` });
    } else if (res.status === 404) {
      throw new WorkflowError('n8n no longer knows this form session (404). It may have expired; start again.', { code: 'N8N_HTTP_404', httpStatus: 404 });
    }
    await sleep(delay);
    delay = Math.min(Math.round(delay * 1.3), 5000);
  }
  throw new WorkflowError(`The workflow did not reach its next page within ${Math.round(timeoutMs / 1000)} s.`, { code: 'TIMEOUT' });
}
