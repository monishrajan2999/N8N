import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { followWaiting } from '../backend/src/n8nForm.js';

// An execution paused on a non-form node (e.g. Gmail "send and wait for approval")
// reports "waiting". The hub must report it as paused instead of timing out.
test('followWaiting reports an approval pause instead of timing out', async () => {
  const server = http.createServer((req, res) => {
    if (req.url.includes('/n8n-execution-status')) return res.end('waiting');
    res.statusCode = 404;
    res.end();
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  try {
    const state = await followWaiting({
      waitingUrl: `http://127.0.0.1:${port}/form-waiting/42?signature=x`,
      auth: { type: 'none' },
      timeoutMs: 10_000,
      pausedText: 'Approval email sent.',
      pollMs: 20,
      pauseGraceMs: 100,
    });
    assert.equal(state.kind, 'done');
    assert.equal(state.output.data.paused, true);
    assert.equal(state.output.data.message, 'Approval email sent.');
  } finally {
    server.closeAllConnections();
    server.close();
  }
});
