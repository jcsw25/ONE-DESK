'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { probe, isInstalled } = require('../ollamaHealth');
const json = (body, status = 200) => Response.json(body, { status });
test('probe distinguishes unreachable Ollama from installed model', async () => {
  const r = await probe({ request: async () => { throw Error('connection refused'); } });
  assert.equal(r.status, 'offline'); assert.equal(r.reachable, false); assert.equal(r.inferenceResponding, false);
});
test('probe detects missing model without invoking inference', async () => {
  let calls = 0;
  const r = await probe({ model: 'missing:1b', request: async () => { calls++; return json({ models: [{ name: 'llama3.2:3b' }] }); } });
  assert.equal(r.status, 'model_missing'); assert.equal(r.reachable, true); assert.equal(calls, 1);
});
test('probe reports available model without exaggerating when inference disabled', async () => {
  const r = await probe({ model: 'llama3.2:3b', inference: false, request: async () => json({ models: [{ name: 'llama3.2:3b' }] }) });
  assert.equal(r.status, 'not_tested'); assert.equal(r.inferenceResponding, false);
});
test('probe verifies successful nonempty inference result', async () => {
  const urls = [];
  const r = await probe({ model: 'fixture', request: async (url, opts) => {
    urls.push(url);
    if (url.endsWith('/api/tags')) return json({ models: [{ name: 'fixture:latest' }] });
    const input = JSON.parse(opts.body);
    assert.equal(input.stream, false); assert.equal(input.model, 'fixture');
    return json({ message: { role: 'assistant', content: 'READY' } });
  } });
  assert.equal(r.status, 'ready'); assert.equal(r.inferenceResponding, true); assert.equal(urls.length, 2);
});
test('probe rejects empty model output and API failures without claiming ready', async () => {
  let r = await probe({ model: 'fixture', request: async (url) => url.endsWith('tags') ? json({ models: [{ name: 'fixture' }] }) : json({ message: { content: '' } }) });
  assert.equal(r.status, 'inference_failed'); assert.equal(r.inferenceResponding, false);
  r = await probe({ model: 'fixture', request: async (url) => url.endsWith('tags') ? json({ models: [{ name: 'fixture' }] }) : json({}, 503) });
  assert.equal(r.status, 'inference_failed');
});
test('probe rejects arbitrary remote endpoints and validates model list', async () => {
  await assert.rejects(probe({ baseUrl: 'https://example.org' }), /loopback/);
  assert.equal(isInstalled(['my-model:latest'], 'my-model'), true);
  assert.equal(isInstalled(['my-model2:latest'], 'my-model'), false);
  const r = await probe({ request: async () => json({ noModels: true }) });
  assert.equal(r.status, 'offline');
});
