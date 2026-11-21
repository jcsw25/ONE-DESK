'use strict';

// A real, bounded readiness probe. Connectivity, model installation, and a
// successful inference are separate capabilities; never infer one from another.
const DEFAULT_MODEL = process.env.OLLAMA_MODEL || require('./modelConfig.json').model;
const BASE = 'http://127.0.0.1:11434';

function modelNames(payload) {
  if (!payload || !Array.isArray(payload.models)) throw new Error('Invalid Ollama model list');
  return payload.models.map(item => item && (item.name || item.model)).filter(name => typeof name === 'string');
}
function isInstalled(installed, wanted) {
  return installed.some(name => name === wanted || (wanted.indexOf(':') < 0 && name === wanted + ':latest'));
}
function errorMessage(error) {
  if (error && error.name === 'TimeoutError') return 'Ollama did not respond before the timeout';
  return 'Ollama is unreachable or returned an invalid response';
}
async function probe({ request = globalThis.fetch, model = DEFAULT_MODEL, baseUrl = BASE, timeoutMs = 8000, inference = true } = {}) {
  if (typeof request !== 'function') throw new TypeError('A fetch-compatible request function is required');
  // Deliberately restricted to the Ollama loopback server; no arbitrary targets.
  if (baseUrl !== BASE) throw new Error('Probe endpoint must be local Ollama loopback');
  const result = {
    checkedAt: new Date().toISOString(),
    endpoint: BASE,
    model,
    reachable: false,
    modelInstalled: false,
    inferenceResponding: false,
    status: 'offline',
    detail: 'Not checked'
  };
  try {
    const tags = await request(BASE + '/api/tags', { method: 'GET', signal: AbortSignal.timeout(timeoutMs) });
    if (!tags.ok) throw new Error('Ollama model listing failed (HTTP ' + tags.status + ')');
    const models = modelNames(await tags.json());
    result.reachable = true;
    result.modelInstalled = isInstalled(models, model);
    if (!result.modelInstalled) {
      result.status = 'model_missing';
      result.detail = 'Configured model is not installed. Check ollama list and use ollama pull ' + model;
      return result;
    }
    if (!inference) {
      result.status = 'not_tested';
      result.detail = 'Ollama and model exist; inference was not tested';
      return result;
    }
    const response = await request(BASE + '/api/chat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(timeoutMs),
      body: JSON.stringify({ model, stream: false, messages: [{ role: 'user', content: 'Reply with the single word READY.' }], options: { temperature: 0, num_predict: 16 } })
    });
    if (!response.ok) {
      result.status = 'inference_failed';
      result.detail = 'Ollama rejected the inference probe (HTTP ' + response.status + ')';
      return result;
    }
    const data = await response.json();
    if (typeof data?.message?.content !== 'string' || !data.message.content.trim()) {
      result.status = 'inference_failed';
      result.detail = 'Model returned no usable assistant message';
      return result;
    }
    result.inferenceResponding = true;
    result.status = 'ready';
    result.detail = 'A test inference returned a nonempty assistant message. Investment reasoning and agent workflows are NOT tested.';
    return result;
  } catch (error) {
    result.status = result.reachable ? 'inference_failed' : 'offline';
    result.detail = result.reachable ? 'Model inference could not complete: ' + errorMessage(error) : errorMessage(error);
    return result;
  }
}
module.exports = { probe, isInstalled, modelNames, BASE, DEFAULT_MODEL };
