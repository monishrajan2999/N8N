import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { loadConfig } from '../backend/src/config.js';
import { createApp } from '../backend/src/server.js';
import { hashPassword } from '../backend/src/auth.js';

const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
let hub, base, cookie = '';

test('profile picture: upload, fetch, reject fakes, remove', async (t) => {
  const { config } = loadConfig({ NODE_ENV: 'test', AUTH_ENABLED: 'true', SESSION_SECRET: 'x'.repeat(48), APP_USERS: `admin:${hashPassword('adminpass1')}`, DATA_DIR: '' });
  hub = http.createServer(createApp({ config, systems: new Map(), logger: { error() {}, log() {} } }));
  await new Promise((r) => hub.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${hub.address().port}`;
  t.after(() => { hub.close(); hub.closeAllConnections(); });
  const call = async (path, method = 'GET', json) => {
    const res = await fetch(base + path, { method, headers: { 'x-requested-with': 't', cookie, ...(json ? { 'content-type': 'application/json' } : {}) }, body: json ? JSON.stringify(json) : undefined });
    const sc = res.headers.get('set-cookie');
    if (sc) cookie = sc.split(';')[0];
    return res;
  };
  assert.equal((await call('/api/auth/login', 'POST', { username: 'admin', password: 'adminpass1' })).status, 200);
  assert.equal((await call('/api/account/avatar')).status, 404);
  assert.equal((await call('/api/account/avatar', 'PUT', { image: 'data:text/html;base64,PGI+' })).status, 400);
  assert.equal((await call('/api/account/avatar', 'PUT', { image: 'data:image/png;base64,AAAA' })).status, 400, 'bytes are not a PNG');
  const ok = await call('/api/account/avatar', 'PUT', { image: `data:image/png;base64,${PNG}` });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).account.hasAvatar, true);
  const got = await call('/api/account/avatar');
  assert.equal(got.headers.get('content-type'), 'image/png');
  assert.equal(Buffer.from(await got.arrayBuffer()).toString('base64'), PNG);
  assert.equal((await call('/api/account/avatar', 'DELETE')).status, 200);
  assert.equal((await call('/api/account/avatar')).status, 404);
});
