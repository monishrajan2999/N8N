// Sign-up and forgot-password with emailed codes. A fake mailer captures the codes.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { loadConfig } from '../backend/src/config.js';
import { createApp } from '../backend/src/server.js';
import { hashPassword } from '../backend/src/auth.js';

let hub;
let base;
const sent = [];
const lastCode = () => /is (\d{6})\./.exec(sent.at(-1).text)[1];

before(async () => {
  const { config } = loadConfig({
    NODE_ENV: 'test',
    AUTH_ENABLED: 'true',
    SESSION_SECRET: 'x'.repeat(48),
    APP_USERS: `admin:${hashPassword('adminpass1')}`,
    DATA_DIR: '',
  });
  const mailer = { configured: true, async send(m) { sent.push(m); } };
  hub = http.createServer(createApp({ config, systems: new Map(), logger: { error() {}, log() {} }, mailer }));
  await new Promise((r) => hub.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${hub.address().port}`;
});
after(() => {
  hub.close();
  hub.closeAllConnections();
});

async function post(path, json, cookie = '') {
  const res = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', 'x-requested-with': 'test', cookie }, body: JSON.stringify(json) });
  return { status: res.status, data: await res.json().catch(() => ({})), cookie: (res.headers.get('set-cookie') || '').split(';')[0] };
}
const form = { username: 'newuser', email: 'New@Example.com', phone: '+91 98765 43210', password: 'Passw0rd!x' };

test('sign-up validates fields before sending any code', async () => {
  const r = await post('/api/auth/register/start', { ...form, username: 'a', email: 'bad', phone: '12', password: 'short' });
  assert.equal(r.status, 400);
  assert.deepEqual(Object.keys(r.data.fieldErrors).sort(), ['email', 'password', 'phone', 'username']);
  assert.equal(sent.length, 0);
  assert.equal((await post('/api/auth/register/start', { ...form, username: 'ADMIN' })).data.fieldErrors.username, 'That username is already taken.');
});

test('sign-up: wrong code rejected, right code creates the account and signs in', async () => {
  assert.equal((await post('/api/auth/register/start', form)).status, 200);
  assert.equal(sent.at(-1).to, 'new@example.com');
  const wrong = await post('/api/auth/register/verify', { email: form.email, code: '000000' });
  assert.equal(wrong.status, 400);
  assert.match(wrong.data.error, /Incorrect code/);
  // not signed in yet: the account does not exist before verification
  assert.equal((await post('/api/auth/login', { username: 'newuser', password: form.password })).status, 401);
  const ok = await post('/api/auth/register/verify', { email: form.email, code: lastCode() });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.user, 'newuser');
  assert.equal((await post('/api/auth/login', { username: 'newuser', password: form.password })).status, 200);
  assert.equal((await post('/api/auth/register/start', form)).data.fieldErrors.username, 'That username is already taken.');
});

test('a code locks after 5 wrong guesses', async () => {
  const f = { ...form, username: 'lockme', email: 'lock@example.com' };
  await post('/api/auth/register/start', f);
  const real = lastCode();
  let last;
  for (let i = 0; i < 5; i++) last = await post('/api/auth/register/verify', { email: f.email, code: real === '111111' ? '222222' : '111111' });
  assert.equal(last.status, 400);
  assert.equal((await post('/api/auth/register/verify', { email: f.email, code: real })).status, 400);
});

test('forgot password: wrong code rejected, right code lets the user set a new password', async () => {
  // admin has no email yet: nothing is sent, the answer looks the same
  const before = sent.length;
  assert.equal((await post('/api/auth/forgot/start', { identifier: 'admin' })).status, 200);
  assert.equal(sent.length, before);
  const g = await post('/api/auth/forgot/start', { identifier: 'newuser' });
  assert.equal(g.status, 200);
  assert.equal(sent.length, before + 1);
  assert.equal((await post('/api/auth/forgot/verify', { identifier: 'newuser', code: '000000' })).status, 400);
  const v = await post('/api/auth/forgot/verify', { identifier: 'new@example.com', code: lastCode() });
  assert.equal(v.status, 200);
  assert.equal((await post('/api/auth/forgot/reset', { resetToken: v.data.resetToken, newPassword: 'short' })).status, 400);
  assert.equal((await post('/api/auth/forgot/reset', { resetToken: v.data.resetToken, newPassword: 'BrandNew#123' })).status, 200);
  assert.equal((await post('/api/auth/forgot/reset', { resetToken: v.data.resetToken, newPassword: 'BrandNew#123' })).status, 400, 'token is single use');
  assert.equal((await post('/api/auth/login', { username: 'newuser', password: form.password })).status, 401);
  assert.equal((await post('/api/auth/login', { username: 'newuser', password: 'BrandNew#123' })).status, 200);
});

test('unknown account gets the same answer and no email', async () => {
  const n = sent.length;
  const r = await post('/api/auth/forgot/start', { identifier: 'nobody@example.com' });
  assert.equal(r.status, 200);
  assert.equal(sent.length, n);
  assert.equal((await post('/api/auth/forgot/verify', { identifier: 'nobody@example.com', code: '123456' })).status, 400);
});
