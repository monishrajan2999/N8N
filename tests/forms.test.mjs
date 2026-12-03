// n8n Form Trigger support. A local server reproduces n8n's form protocol
// (as read from n8n's own form page script) so no real workflow runs.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import http from 'node:http';
import { parseFormPage } from '../backend/src/n8nForm.js';
import { loadConfig } from '../backend/src/config.js';
import { loadSystems } from '../backend/src/systems.js';
import { createApp } from '../backend/src/server.js';
import { hashPassword } from '../backend/src/auth.js';

const fixture = (name) => fs.readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');

test('parses the real n8n blood donor form page', () => {
  const page = parseFormPage(fixture('n8n-form-blood-donor.html'));
  assert.equal(page.isStep, true);
  assert.deepEqual(page.fields.map((f) => f.name), ['field-0', 'field-1', 'field-2', 'field-3', 'field-4', 'field-5', 'field-6']);
  const consent = page.fields[6];
  assert.equal(consent.type, 'multiselect');
  assert.equal(consent.asArray, true);
  assert.equal(consent.required, true);
  assert.equal(page.fields[3].type, 'select');
  assert.equal(page.fields[3].options.length, 8);
  assert.equal(page.fields[5].type, 'date');
  assert.equal(page.fields[0].label, 'Full Name');
});

test('parses title, description and button of the appointment page', () => {
  const page = parseFormPage(fixture('n8n-form-book-appointment.html'));
  assert.equal(page.title, 'Book an Appointment');
  assert.match(page.description, /free hourly time slots/);
  assert.equal(page.buttonLabel, 'Find available slots');
  assert.equal(page.fields.find((f) => f.name === 'field-2').required, false);
});

test('generated system definitions match the live form layout', () => {
  const systems = loadSystems(fileURLToPath(new URL('../backend/systems/', import.meta.url)));
  const donor = systems.get('blood-donor-registration');
  const page = parseFormPage(fixture('n8n-form-blood-donor.html'));
  assert.deepEqual(donor.inputs.map((i) => i.formField), page.fields.map((f) => f.name));
  assert.deepEqual(donor.inputs.map((i) => i.required), page.fields.map((f) => f.required));
  assert.equal(systems.get('visitor-pass-and-visiting-hours-decision-link').hidden, true);
});

// ------------------------------------------------------------ protocol

const PAGE2 = `<html><body><form class='card' action='#' method='POST' name='n8n-form' id='n8n-form' novalidate>
<div class='form-header'><h1>Choose your time slot</h1><p style="white-space: pre-line">Asha, these slots are free.</p></div>
<div class='inputs-wrapper'><div class='form-group'>
<label class='form-label form-required' for='field-0'>Time slot</label>
<div class='select-input'><select id='field-0' name='field-0' class='form-required'>
<option value='' disabled selected>Select an option ...</option>
<option value='2026-12-04 10:00'>Fri 4 Dec, 10:00</option>
<option value='2026-12-04 11:00'>Fri 4 Dec, 11:00</option>
</select></div></div>
<input type='hidden' id='field-1' name='field-1' value='token-xyz' /></div>
<button id='submit-btn' type='submit'><span><svg></svg></span> Book appointment </button></form>
<script>const authToken = 'tok-page2';</script></body></html>`;
const DONE = `<html><body><section><div class='card'><div class='form-header'><h1>Appointment booked</h1>
<p>Your appointment is on Fri 4 Dec at 10:00.<br>A confirmation email is on its way.</p></div></div></section>
<script>const authToken = 'tok-done'; fetch(postUrl, { method: 'POST', body: {}, headers })</script></body></html>`;

let n8n;
let hub;
let base;
let cookie = '';
const posts = [];
let stage = 'start';

function readBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString()));
  });
}

function multipartFields(body, contentType) {
  const boundary = /boundary=(.+)$/.exec(contentType)[1];
  const out = {};
  for (const part of body.split(`--${boundary}`)) {
    const m = /name="([^"]+)"\r\n\r\n([\s\S]*)\r\n$/.exec(part);
    if (m) out[m[1]] = m[2];
  }
  return out;
}

before(async () => {
  n8n = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const body = await readBody(req);
    if (req.method === 'POST') {
      const multipart = /multipart/.test(req.headers['content-type'] || '');
      posts.push({ path: url.pathname, query: url.search, token: req.headers['x-auth-token'], fields: multipart ? multipartFields(body, req.headers['content-type']) : body });
    }

    if (req.method === 'POST' && url.pathname === '/form/simple') return res.end('');
    if (req.method === 'POST' && url.pathname === '/form/multi') {
      stage = 'page2';
      res.setHeader('content-type', 'application/json');
      return res.end(JSON.stringify({ formWaitingUrl: `${base.replace(/:\d+$/, `:${n8n.address().port}`)}/form-waiting/77?signature=abc` }));
    }
    if (url.pathname === '/form-waiting/77/n8n-execution-status') {
      assert.equal(url.searchParams.get('signature'), 'abc');
      // Like n8n: paused on the completion page until the page posts back, then the rest runs.
      return res.end({ page2: 'form-waiting', done: 'form-waiting', acked: 'success' }[stage] ?? 'running');
    }
    if (req.method === 'GET' && url.pathname === '/form-waiting/77') return res.end(stage === 'done' ? DONE : PAGE2);
    if (req.method === 'POST' && url.pathname === '/form-waiting/77') {
      stage = stage === 'done' ? 'acked' : 'done';
      return res.end('');
    }
    if (req.method === 'GET' && url.pathname === '/form-waiting/77' && stage === 'acked') return res.end(DONE);
    res.statusCode = 404;
    res.end('not found');
  });
  await new Promise((r) => n8n.listen(0, '127.0.0.1', r));
  const n8nBase = `http://127.0.0.1:${n8n.address().port}`;

  const { config } = loadConfig({
    AUTH_ENABLED: 'true',
    SESSION_SECRET: 's'.repeat(40),
    APP_USERS: `u:${hashPassword('pw-pw-pw-pw')}`,
    SERVE_FRONTEND: 'false',
    N8N_BASE_URL: n8nBase,
  });
  const dir = fs.mkdtempSync(`${process.env.TEMP || '/tmp'}/hub-forms-`);
  const write = (cfg) => fs.writeFileSync(`${dir}/${cfg.id}.json`, JSON.stringify(cfg));
  write({
    id: 'simple',
    name: 'Simple',
    trigger: 'form',
    form: { path: 'simple', submittedText: 'Thanks, registered.' },
    inputs: [
      { name: 'full_name', type: 'text', required: true, formField: 'field-0' },
      { name: 'last_donation_date', type: 'date', formField: 'field-1' },
      { name: 'consent', type: 'multiselect', required: true, asArray: true, formField: 'field-2', options: [{ label: 'I agree', value: 'I agree' }] },
      { name: 'units', type: 'number', formField: 'field-3' },
    ],
  });
  write({
    id: 'multi',
    name: 'Multi',
    trigger: 'form',
    form: { path: 'multi', multiStep: true },
    inputs: [{ name: 'department', type: 'select', required: true, formField: 'field-0', options: [{ label: 'Dental', value: 'Dental' }] }],
  });
  hub = http.createServer(createApp({ config, systems: loadSystems(dir), logger: { error() {} } }));
  await new Promise((r) => hub.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${hub.address().port}`;
  const login = await fetch(`${base}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-requested-with': 't' },
    body: JSON.stringify({ username: 'u', password: 'pw-pw-pw-pw' }),
  });
  cookie = login.headers.get('set-cookie').split(';')[0];
});

after(() => {
  hub.close();
  n8n.close();
  hub.closeAllConnections();
  n8n.closeAllConnections();
});

async function post(path, inputs) {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-requested-with': 't', cookie },
    body: JSON.stringify({ inputs }),
  });
  return { status: res.status, body: await res.json() };
}

test('single-page form: posts field-N multipart like the n8n page and completes', async () => {
  const { status, body } = await post('/api/workflows/simple/run', { full_name: 'Asha', consent: ['I agree'], units: '2' });
  assert.equal(status, 200);
  assert.equal(body.execution.status, 'completed');
  assert.deepEqual(body.execution.output.data, { title: 'Form submitted', message: 'Thanks, registered.' });
  const sent = posts.at(-1);
  assert.equal(sent.path, '/form/simple');
  assert.deepEqual(sent.fields, { 'field-0': 'Asha', 'field-1': '', 'field-2': '["I agree"]', 'field-3': '2' });
});

test('form validation uses the export: required consent missing is rejected', async () => {
  const before = posts.length;
  const { status, body } = await post('/api/workflows/simple/run', { full_name: 'Asha' });
  assert.equal(status, 400);
  assert.equal(body.fieldErrors.consent, 'Required');
  assert.equal(posts.length, before);
});

test('multi-page form: waits for input, shows n8n page 2, then completes with its message', async () => {
  stage = 'start';
  const first = await post('/api/workflows/multi/run', { department: 'Dental' });
  assert.equal(first.status, 200);
  const exec = first.body.execution;
  assert.equal(exec.status, 'waiting');
  assert.equal(exec.step.title, 'Choose your time slot');
  assert.equal(exec.step.buttonLabel, 'Book appointment');
  assert.deepEqual(exec.step.inputs.map((i) => i.name), ['field-0'], 'hidden field is not shown');
  assert.equal(exec.step.inputs[0].options.length, 2);
  assert.ok(!JSON.stringify(first.body).includes('signature'), 'signed n8n URL never reaches the browser');

  const bad = await post(`/api/executions/${exec.id}/continue`, { 'field-0': 'not-a-slot' });
  assert.equal(bad.status, 400);

  const second = await post(`/api/executions/${exec.id}/continue`, { 'field-0': '2026-12-04 10:00' });
  assert.equal(second.status, 200);
  assert.equal(second.body.execution.status, 'completed');
  assert.equal(second.body.execution.output.data.title, 'Appointment booked');
  assert.match(second.body.execution.output.data.message, /10:00\.\nA confirmation email/);
  assert.deepEqual(second.body.execution.notices, [], 'steps after the completion page finished');
  assert.equal(stage, 'acked', 'completion page was acknowledged so n8n runs the nodes after it');
  const [page2Post, ack] = posts.slice(-2);
  assert.equal(page2Post.path, '/form-waiting/77');
  assert.equal(page2Post.query, '?signature=abc');
  assert.equal(page2Post.token, 'tok-page2');
  assert.deepEqual(page2Post.fields, { 'field-0': '2026-12-04 10:00', 'field-1': 'token-xyz' }, 'hidden value is sent back');
  assert.equal(ack.query, '?signature=abc');
  assert.equal(ack.token, 'tok-done');

  const again = await post(`/api/executions/${exec.id}/continue`, { 'field-0': '2026-12-04 10:00' });
  assert.equal(again.status, 409);
});
