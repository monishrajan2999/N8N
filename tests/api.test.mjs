// End-to-end test of the backend proxy. A local HTTP server stands in for n8n
// so the test can check exactly what the hub sends and how it handles replies.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { loadConfig } from '../backend/src/config.js';
import { normalizeSystem } from '../backend/src/systems.js';
import { createApp } from '../backend/src/server.js';
import { hashPassword } from '../backend/src/auth.js';
import { validateInputs } from '../backend/src/validate.js';

let n8n;
let hub;
let base;
const received = [];

function listen(server) {
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
}

before(async () => {
  n8n = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      received.push({ method: req.method, url: req.url, headers: req.headers, body });
      if (req.headers['x-hub-key'] !== 'secret-value') {
        res.writeHead(403, { 'content-type': 'application/json' });
        return res.end('{"message":"Authorization data is wrong!"}');
      }
      if (req.url === '/webhook/upload') {
        res.writeHead(200, { 'content-type': 'application/pdf', 'content-disposition': 'attachment; filename="report.pdf"' });
        return res.end(Buffer.from(`${req.headers['content-type']}\n${body}`));
      }
      if (req.url === '/webhook/echo') {
        res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        return res.end(JSON.stringify({ youSent: JSON.parse(body) }));
      }
      if (req.url === '/webhook/boom') {
        res.writeHead(500, { 'content-type': 'application/json' });
        return res.end('{"message":"Error in workflow"}');
      }
      res.writeHead(404, { 'content-type': 'application/json' });
      res.end('{"code":404,"message":"The requested webhook \\"POST missing\\" is not registered."}');
    });
  });
  const n8nPort = await listen(n8n);

  const env = {
    NODE_ENV: 'test',
    AUTH_ENABLED: 'true',
    SESSION_SECRET: 'x'.repeat(40),
    APP_USERS: `tester:${hashPassword('correct horse')}`,
    SERVE_FRONTEND: 'false',
    N8N_ECHO_WEBHOOK_URL: `http://127.0.0.1:${n8nPort}/webhook/echo`,
    N8N_ECHO_AUTH_TYPE: 'header',
    N8N_ECHO_AUTH_HEADER_NAME: 'X-Hub-Key',
    N8N_ECHO_AUTH_HEADER_VALUE: 'secret-value',
    N8N_UPLOAD_WEBHOOK_URL: `http://127.0.0.1:${n8nPort}/webhook/upload`,
    N8N_UPLOAD_AUTH_TYPE: 'header',
    N8N_UPLOAD_AUTH_HEADER_NAME: 'X-Hub-Key',
    N8N_UPLOAD_AUTH_HEADER_VALUE: 'secret-value',
    N8N_BOOM_WEBHOOK_URL: `http://127.0.0.1:${n8nPort}/webhook/boom`,
    N8N_BOOM_AUTH_TYPE: 'header',
    N8N_BOOM_AUTH_HEADER_NAME: 'X-Hub-Key',
    N8N_BOOM_AUTH_HEADER_VALUE: 'secret-value',
    N8N_MISSING_WEBHOOK_URL: `http://127.0.0.1:${n8nPort}/webhook/missing-secret-path`,
    N8N_MISSING_AUTH_TYPE: 'header',
    N8N_MISSING_AUTH_HEADER_NAME: 'X-Hub-Key',
    N8N_MISSING_AUTH_HEADER_VALUE: 'secret-value',
  };
  const { config, problems } = loadConfig(env);
  assert.deepEqual(problems, []);
  const inputs = [
    { name: 'email', type: 'email', required: true },
    { name: 'count', type: 'integer', min: 1 },
  ];
  const systems = new Map(
    [
      { id: 'echo', name: 'Echo', inputs },
      { id: 'boom', name: 'Boom', inputs },
      { id: 'upload', name: 'Upload', inputs: [{ name: 'doc', type: 'file', required: true, accept: '.txt' }, { name: 'tags', type: 'json' }] },
      { id: 'missing', name: 'Missing', inputs },
      { id: 'draft', name: 'Draft', needsAnalysis: true },
    ].map((s) => [s.id, normalizeSystem(s, `${s.id}.json`)]),
  );
  hub = http.createServer(createApp({ config, systems, logger: { error() {} } }));
  base = `http://127.0.0.1:${await listen(hub)}`;
});

after(() => {
  n8n.close();
  hub.close();
  hub.closeAllConnections();
  n8n.closeAllConnections();
});

let cookie = '';
async function call(path, { method = 'GET', json, headers = {} } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(json ? { 'content-type': 'application/json' } : {}),
      'x-requested-with': 'test',
      ...(cookie ? { cookie } : {}),
      ...headers,
    },
    body: json ? JSON.stringify(json) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  return { status: res.status, body: await res.json() };
}

test('rejects unauthenticated access and bad logins', async () => {
  assert.equal((await call('/api/systems')).status, 401);
  assert.equal((await call('/api/auth/login', { method: 'POST', json: { username: 'tester', password: 'nope' } })).status, 401);
});

test('blocks POST without the CSRF header', async () => {
  const res = await call('/api/auth/login', { method: 'POST', json: {}, headers: { 'x-requested-with': '' } });
  assert.equal(res.status, 403);
});

test('login, list systems without leaking webhook URLs', async () => {
  const login = await call('/api/auth/login', { method: 'POST', json: { username: 'tester', password: 'correct horse' } });
  assert.equal(login.status, 200);
  const { status, body } = await call('/api/systems');
  assert.equal(status, 200);
  assert.equal(body.systems.length, 5);
  const text = JSON.stringify(body);
  assert.ok(!text.includes('127.0.0.1') && !text.includes('secret-value'), 'no URL or credential in response');
  assert.equal(body.systems.find((s) => s.id === 'draft').ready, false);
});

test('validates input before calling n8n', async () => {
  const before = received.length;
  const res = await call('/api/workflows/echo/run', { method: 'POST', json: { inputs: { email: 'bad', extra: 1 } } });
  assert.equal(res.status, 400);
  assert.equal(res.body.fieldErrors.email, 'Must be a valid email address');
  assert.equal(res.body.fieldErrors.extra, 'Unknown field');
  assert.equal(received.length, before, 'n8n was not called');
});

test('sync run forwards JSON with auth header and returns n8n output', async () => {
  const res = await call('/api/workflows/echo/run', { method: 'POST', json: { inputs: { email: 'a@b.co', count: '3' } } });
  assert.equal(res.status, 200);
  const exec = res.body.execution;
  assert.equal(exec.status, 'completed');
  assert.equal(exec.output.kind, 'json');
  assert.deepEqual(exec.output.data, { youSent: { email: 'a@b.co', count: 3 } });
  const last = received.at(-1);
  assert.equal(last.headers['x-hub-key'], 'secret-value');
  assert.equal(last.headers['content-type'], 'application/json');
});

test('async run returns 202 then completes via polling', async () => {
  const res = await call('/api/workflows/echo/run?mode=async', { method: 'POST', json: { inputs: { email: 'a@b.co' } } });
  assert.equal(res.status, 202);
  assert.ok(['pending', 'running'].includes(res.body.execution.status));
  let exec;
  for (let i = 0; i < 50; i++) {
    exec = (await call(`/api/executions/${res.body.execution.id}`)).body.execution;
    if (exec.status === 'completed' || exec.status === 'failed') break;
    await new Promise((r) => setTimeout(r, 20));
  }
  assert.equal(exec.status, 'completed');
  const list = await call('/api/executions');
  assert.ok(list.body.executions.some((e) => e.id === exec.id));
});

test('workflow errors become failed executions with readable messages', async () => {
  const boom = await call('/api/workflows/boom/run', { method: 'POST', json: { inputs: { email: 'a@b.co' } } });
  assert.equal(boom.status, 502);
  assert.equal(boom.body.execution.status, 'failed');
  assert.match(boom.body.execution.error.message, /failed in n8n.*Error in workflow/);

  const missing = await call('/api/workflows/missing/run', { method: 'POST', json: { inputs: { email: 'a@b.co' } } });
  assert.equal(missing.body.execution.status, 'failed');
  assert.match(missing.body.execution.error.message, /not found \(404\)/);
  assert.ok(!missing.body.execution.error.message.includes('missing-secret-path'));
});

test('systems that are not ready refuse to run', async () => {
  const res = await call('/api/workflows/draft/run', { method: 'POST', json: { inputs: {} } });
  assert.equal(res.status, 409);
  assert.ok(res.body.issues.length >= 2);
});

test('validateInputs coerces multipart strings', () => {
  const defs = [
    { name: 'n', type: 'number' },
    { name: 'b', type: 'boolean' },
    { name: 'j', type: 'json' },
    { name: 's', type: 'multiselect', options: [{ label: 'A', value: 'a' }, { label: 'B', value: 'b' }] },
  ];
  const r = validateInputs(defs, { n: '4.5', b: 'true', j: '{"x":1}', s: '["a","b"]' });
  assert.equal(r.ok, true);
  assert.deepEqual(r.values, { n: 4.5, b: true, j: { x: 1 }, s: ['a', 'b'] });
});

test('multipart upload is forwarded to n8n as multipart; binary reply comes back base64', async () => {
  const form = new FormData();
  form.append('doc', new Blob(['hello file'], { type: 'text/plain' }), 'note.txt');
  form.append('tags', '["x"]');
  const res = await fetch(base + '/api/workflows/upload/run', { method: 'POST', headers: { 'x-requested-with': 't', cookie }, body: form });
  const { execution } = await res.json();
  assert.equal(execution.status, 'completed');
  assert.equal(execution.output.kind, 'binary');
  assert.equal(execution.output.fileName, 'report.pdf');
  const echoed = Buffer.from(execution.output.data, 'base64').toString();
  assert.match(echoed, /^multipart\/form-data; boundary=/);
  assert.match(echoed, /filename="note.txt"/);
  assert.match(echoed, /hello file/);
  assert.match(echoed, /name="tags"\r\n\r\n\["x"\]/);

  const bad = new FormData();
  bad.append('doc', new Blob(['x'], { type: 'image/png' }), 'pic.png');
  const rejected = await fetch(base + '/api/workflows/upload/run', { method: 'POST', headers: { 'x-requested-with': 't', cookie }, body: bad });
  assert.equal(rejected.status, 400);
});
