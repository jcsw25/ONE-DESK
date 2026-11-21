'use strict';
const { probe } = require('../ollamaHealth');
(async () => {
  const result = await probe({ timeoutMs: 30000 });
  process.stdout.write('\nLUNA DESK — AGENT MODEL READINESS\n');
  process.stdout.write('Model:       ' + result.model + '\n');
  process.stdout.write('Endpoint:    ' + result.endpoint + '\n');
  process.stdout.write('Connection:  ' + (result.reachable ? 'REACHABLE' : 'OFFLINE') + '\n');
  process.stdout.write('Installed:   ' + (result.modelInstalled ? 'YES' : 'NO') + '\n');
  process.stdout.write('Inference:   ' + (result.inferenceResponding ? 'RESPONDING' : 'NOT VERIFIED') + '\n');
  process.stdout.write('Status:      ' + result.status.toUpperCase() + '\n');
  process.stdout.write('Details:     ' + result.detail + '\n\n');
  process.exitCode = result.status === 'ready' ? 0 : 1;
})().catch((error) => { console.error('Diagnostic failed:', error.message); process.exitCode = 1; });
