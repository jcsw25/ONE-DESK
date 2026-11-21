'use strict';
/**
 * First-run verification is evidence, not a simulated success indicator.
 * Creates a secret-free summary suitable for reporting a local failure.
 * The full chat test runs against the existing governed private-chat path
 * in its own disposable directory, never modifying Owner records.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { probe } = require('../ollamaHealth');
const ROOT = path.resolve(__dirname, '../..');
const REPORT = path.join(ROOT, 'LUNA_FIRST_RUN_REPORT.txt');
const SERVER = 'http://127.0.0.1:3020/api/runtime-readiness';
const MARKET = 'https://api.exchange.coinbase.com/products/BTC-USD/ticker';
const STATES = Object.freeze({ PASS: 'PASS', FAIL: 'FAIL', SKIP: 'SKIP', UNAVAILABLE: 'UNAVAILABLE' });

function summaryLine(name, status, info = '') {
  if (!Object.values(STATES).includes(status)) throw Error('Invalid diagnostic result');
  const message = String(info).replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').slice(0, 260);
  return `${status.padEnd(11)} ${name}: ${message}`;
}
function sanitizedError(err) {
  // Never include exception stack traces, local file paths, tokens, URLs with query strings,
  // response payloads, or model-generated text in a shareable diagnostic report.
  if (err?.name === 'TimeoutError' || err?.code === 'ETIMEDOUT') return 'Timed out';
  if (err?.code === 'ENOENT') return 'Required local program missing';
  return 'Connection or check failed';
}
async function checkServer({request = fetch} = {}) {
  try {
    const res = await request(SERVER, {signal: AbortSignal.timeout(5000), headers:{'Accept':'application/json'}});
    if (!res.ok) return {status: STATES.FAIL, info: `Local server returned HTTP ${res.status}`};
    const data = await res.json();
    if (data.mode !== 'LIVE' || data.syntheticCandles !== false) {
      return {status: STATES.FAIL, info:'A server is running in DEMO mode, or a previous version is running. Close old terminals and restart START_LUNA_DESK.bat.'};
    }
    return {status: STATES.PASS, info: 'Port 3020 is serving LIVE mode; synthetic candles disabled. This does not prove individual market feeds.'};
  } catch {
    return {status: STATES.FAIL, info: 'No usable Luna Desk server at port 3020. Start START_LUNA_DESK.bat and leave its window open.'};
  }
}
async function checkMarket({request = fetch} = {}) {
  try {
    const res = await request(MARKET, {signal:AbortSignal.timeout(12000), headers: {'User-Agent':'Luna-Desk-First-Run/1.0'}});
    if (!res.ok) return {status: STATES.FAIL, info:`Public Coinbase feed returned HTTP ${res.status}`};
    const raw = await res.json();
    const price = Number(raw.price), time = Date.parse(raw.time);
    if (!(price > 0) || !Number.isFinite(price) || !Number.isFinite(time) || time > Date.now() + 5000 || Date.now() - time > 15 * 60_000) {
      return {status: STATES.FAIL, info:'Public BTC-USD ticker did not contain a valid, recent timestamp and price.'};
    }
    return {status: STATES.PASS, info:`Public Coinbase BTC-USD quote was fresh (exchange timestamp ${new Date(time).toISOString()}). This does not certify other feeds.`};
  } catch(err) {
    return {status: STATES.FAIL, info: 'Public Coinbase BTC-USD quote unavailable (' + sanitizedError(err) + '). Other exchange feeds may differ.'};
  }
}
function governedChatTest({spawnFn = spawn, timeoutMs = 210000} = {}) {
  return new Promise(resolve => {
    const child = spawnFn(process.execPath, [path.join(__dirname, 'test-agent-conversation.js')], {
      cwd: ROOT, windowsHide:true, stdio:['ignore','pipe','pipe']
    });
    let output = '', done = false;
    const finish = result => { if(done)return; done = true; clearTimeout(timer); resolve(result); };
    const timer = setTimeout(() => {
      try { child.kill(); } catch {}
      finish({status:STATES.FAIL, info:'Governed Dalio chat exceeded 210 seconds. Try a smaller model or check Ollama resources.'});
    }, timeoutMs);
    function ingest(part) { output = (output + part.toString('utf8')).slice(-18000); }
    child.stdout?.on('data', ingest); child.stderr?.on('data', ingest);
    child.on('error', () => finish({status:STATES.FAIL, info:'Could not start the governed chat test.'}));
    child.on('close', code => finish(code === 0 && output.includes('PASS: one real governed chat turn completed')
      ? {status:STATES.PASS, info:'A real local-model Dalio response completed through the governed private-chat path. This proves one turn, not reasoning quality.'}
      : {status:STATES.FAIL, info:'The governed private-chat test failed. Run TEST_AGENT_CONVERSATION.bat to see its detailed local error; this report omits content.'}));
  });
}
async function run({checkLocalServer = checkServer, ollamaProbe = probe, checkPublicMarket = checkMarket, chatTest = governedChatTest, quick = false} = {}) {
  const items = [];
  const add = (label, result) => { items.push({label,...result}); console.log(summaryLine(label,result.status,result.info)); };
  console.log('LUNA DESK - LIVE FIRST-RUN VERIFICATION');
  console.log('No credentials, private messages, or raw model output are written to the report.\n');
  add('Node.js', {status: Number(process.versions.node.split('.')[0])>=22?STATES.PASS:STATES.FAIL,info:`Node ${process.versions.node} detected; v22+ required`});
  add('Main launcher', {status:/\bset MOCK=0\b/i.test(fs.readFileSync(path.join(ROOT,'START_LUNA_DESK.bat'),'utf8'))?STATES.PASS:STATES.FAIL,info:'Default launcher checked for LIVE mode (MOCK=0)'});
  add('Luna Desk server', await checkLocalServer());
  let model;
  try {
    model = await ollamaProbe({inference:false, timeoutMs:5000});
    if(model.status==='not_tested')add('Ollama model', {status:STATES.PASS,info:`Installed local model detected: ${model.model}. Inference not yet tested.`});
    else add('Ollama model', {status:STATES.FAIL,info: model.status==='model_missing'?`Selected model ${model.model} is missing. Run SET_AGENT_MODEL.bat or pull it first.`:'Ollama is unavailable. Start Ollama, then run SET_AGENT_MODEL.bat.'});
  } catch {add('Ollama model',{status:STATES.FAIL,info:'Ollama model check failed.'});}
  if(model?.status==='not_tested' && !quick) {
    console.log('\nTesting real inference. This may take a minute on the first model load.');
    try {
      const r=await ollamaProbe({inference:true,timeoutMs:90000});
      add('Actual model inference', {status:r.status==='ready'?STATES.PASS:STATES.FAIL, info:r.status==='ready'?'A real Ollama inference returned nonempty model output.':`Inference status: ${r.status}`});
      if(r.status==='ready') {
        console.log('Testing a REAL Dalio private-chat turn (up to 210 seconds).');
        add('Governed agent conversation',await chatTest());
      } else add('Governed agent conversation',{status:STATES.SKIP,info:'Skipped until Ollama inference succeeds.'});
    }catch {add('Actual model inference',{status:STATES.FAIL,info:'Local model inference failed.'});add('Governed agent conversation',{status:STATES.SKIP,info:'Inference did not succeed.'});}
  } else {
    add('Actual model inference',{status:STATES.SKIP,info: quick?'Quick mode requested.':'Ollama model is not ready.'});
    add('Governed agent conversation',{status:STATES.SKIP,info:quick?'Quick mode requested.':'Ollama model is not ready.'});
  }
  add('Public market ticker',await checkPublicMarket());
  const failed=items.filter(x=>x.status===STATES.FAIL).map(x=>x.label);
  const passed=items.filter(x=>x.status===STATES.PASS).map(x=>x.label);
  const all = ['Timestamp: '+new Date().toISOString(),'This report contains ONLY diagnostic statuses, not secrets or conversations.',
    'Do not interpret one passing chat turn as autonomous research or profitability.',
    'No orders or real-money trading tested or authorized.','',...items.map(x=>summaryLine(x.label,x.status,x.info)),
    '',`Passed: ${passed.length}; Failed: ${failed.length}; Skipped: ${items.filter(x=>x.status===STATES.SKIP).length}`,
    failed.length?'Not ready: '+failed.join(', '):'All reported checks passed. Test a normal interactive conversation in your browser next.',
    '', 'Keep .owner/, Officer files, and private agent conversations PRIVATE. This summary excludes them.', ''];
  fs.writeFileSync(REPORT,all.join('\r\n'),{encoding:'utf8',mode:0o600});
  console.log(`\nReport saved: LUNA_FIRST_RUN_REPORT.txt (${failed.length} failed checks)`);
  console.log('This is a LOCAL test report, not remote certification of Windows functionality.');
  return {items,report:REPORT,ok:!failed.length};
}
if(require.main===module){run({quick:process.argv.includes('--quick')}).then(x=>{process.exitCode=x.ok?0:1;}).catch(()=>{console.error('Doctor failed before writing a report. Re-extract Luna Desk and try again.');process.exitCode=1;});}
module.exports={run,checkServer,checkMarket,governedChatTest,summaryLine,sanitizedError,STATES};
