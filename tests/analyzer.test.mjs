import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { analyzeWorkflow, buildSystemConfig, readPath } from '../tools/analyze-workflow.mjs';
import { normalizeSystem } from '../backend/src/systems.js';

const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/webhook-workflow.json', import.meta.url), 'utf8'));

test('readPath handles dot, bracket, optional chaining and stops at method calls', () => {
  assert.deepEqual(readPath('.body.email', 0), ['body', 'email']);
  assert.deepEqual(readPath('["body"]["first name"]', 0), ['body', 'first name']);
  assert.deepEqual(readPath('?.body?.x.toLowerCase()', 0), ['body', 'x']);
  assert.deepEqual(readPath('.body.items.length', 0), ['body', 'items']);
});

test('webhook workflow: trigger, inputs and response come from the export', () => {
  const a = analyzeWorkflow(fixture);
  assert.equal(a.trigger.type, 'webhook');
  assert.equal(a.trigger.method, 'POST');
  assert.equal(a.trigger.productionPath, '/webhook/lead-enrich');
  assert.equal(a.trigger.authentication, 'headerAuth');
  assert.equal(a.response.mode, 'responseNode');
  assert.deepEqual(a.blocking, []);

  const byName = Object.fromEntries(a.inputs.map((i) => [i.name, i]));
  assert.deepEqual(Object.keys(byName).sort(), ['company', 'email', 'employees', 'notes']);
  assert.equal(byName.email.type, 'text');
  assert.equal(byName.employees.type, 'number');
  assert.equal(byName.company.type, 'json');
  assert.ok(byName.notes._refs.includes('Score'), 'explicit $("Webhook") reference found');
  // `$json.body` inside Score is NOT the webhook item (Prepare changed the shape), so no whole-body warning.
  assert.ok(!a.warnings.some((w) => w.includes('whole request body')));
});

test('generated system config is valid for the backend and keeps hand edits', () => {
  const a = analyzeWorkflow(fixture);
  const first = buildSystemConfig({ id: 'system-a', analysis: a, existing: null, order: 0, sourceFile: 'x.json' });
  assert.doesNotThrow(() => normalizeSystem(first, 'system-a.json'));
  assert.equal(first.needsAnalysis, false);
  assert.equal(first.name, 'Lead Enrichment');

  const edited = structuredClone(first);
  edited.name = 'Leads';
  edited.inputs.find((i) => i.name === 'email').required = true;
  edited.inputs.find((i) => i.name === 'email').type = 'email';
  const second = buildSystemConfig({ id: 'system-a', analysis: a, existing: edited, order: 0, sourceFile: 'x.json' });
  assert.equal(second.name, 'Leads');
  const email = second.inputs.find((i) => i.name === 'email');
  assert.equal(email.type, 'email');
  assert.equal(email.required, true);
});

test('workflow without HTTP trigger is blocked, not guessed', () => {
  const a = analyzeWorkflow({
    name: 'Nightly',
    nodes: [{ name: 'Schedule', type: 'n8n-nodes-base.scheduleTrigger', parameters: {} }],
    connections: {},
  });
  assert.equal(a.trigger, null);
  assert.equal(a.blocking.length, 1);
  const cfg = buildSystemConfig({ id: 'system-x', analysis: a, existing: null, order: 0, sourceFile: 'x.json' });
  assert.equal(cfg.needsAnalysis, true);
});

test('chat trigger maps to chatInput + sessionId', () => {
  const a = analyzeWorkflow({
    name: 'Bot',
    nodes: [{ name: 'Chat', type: '@n8n/n8n-nodes-langchain.chatTrigger', webhookId: 'w1', parameters: { public: true } }],
    connections: {},
  });
  assert.equal(a.trigger.productionPath, '/webhook/w1/chat');
  assert.deepEqual(a.inputs.map((i) => i.name), ['chatInput']);
  assert.equal(a.sessionIdField, 'sessionId');
  assert.deepEqual(a.blocking, []);
});
