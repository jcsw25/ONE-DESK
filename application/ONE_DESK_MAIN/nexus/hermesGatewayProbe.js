'use strict';
// H1A-only: authenticated, read-only Hermes gateway capability probe.
// This module cannot create/resume sessions, submit prompts or approve tools.
const {execFile} = require('node:child_process');
const {promisify} = require('node:util');
// Load the WebSocket transport only when a gateway probe actually runs.
// This keeps offline source tests independent of network-installed packages.
const fs = require('node:fs'),path = require('node:path');
// Optional, locally configured, secret-free Hermes Desktop CLI reference.
// This is NOT a gateway ticket, API key, password, or a claim of OS isolation.
const savedAttachFile=path.resolve(__dirname,'..','.local','hermes-attach.json');
function savedAttach(){
 if(!fs.existsSync(savedAttachFile))return null;
 const raw=JSON.parse(fs.readFileSync(savedAttachFile,'utf8').replace(/^\uFEFF/,''));
 if(raw?.format!=='luna-hermes-attach-config-v1'||typeof raw.exe!=='string'||
    !Array.isArray(raw.args)||raw.args.some(x=>typeof x!=='string'))
   throw Error('Invalid saved Hermes attach configuration');
 return {LUNA_HERMES_ATTACH_EXE:raw.exe,LUNA_HERMES_ATTACH_ARGS_JSON:JSON.stringify(raw.args)};
}
// v5.7: the Owner already approved the normal per-user Windows Hermes CLI.
// In Hermes launch mode, use this known local installation automatically if a
// saved explicit choice is unavailable. Never search writable PATH entries or
// invoke a different program by name, and never store WebSocket tickets.
function autoAttach(env=process.env,{platform=process.platform,exists=fs.existsSync}={}){
 if(env.LUNA_HERMES_AUTO_ATTACH!=='1'||platform!=='win32'||typeof env.LOCALAPPDATA!=='string')return null;
 const base=path.win32.normalize(env.LOCALAPPDATA);
 // Reject drive-relative, network, and malformed profile roots.
 if(!/^[A-Za-z]:\\/.test(base)||/[\x00-\x1f]/.test(base))return null;
 const exe=path.win32.join(base,'hermes','bin','hermes.exe');
 try{if(!exists(exe))return null;}catch{return null;}
 return {LUNA_HERMES_ATTACH_EXE:exe,LUNA_HERMES_ATTACH_ARGS_JSON:JSON.stringify(['gateway','attach','--json']),source:'local-hermes-cli'};
}
function resolveAttachConfig(env=process.env,options){
 if(env.LUNA_HERMES_ATTACH_EXE)return env;
 try{const saved=savedAttach();if(saved)return {...saved,source:'owner-configured'};}catch{/* Corrupt config cannot grant a privileged command. */}
 return autoAttach(env,options);
}
function hasAttachConfig(env=process.env,options){return Boolean(resolveAttachConfig(env,options));}
const execute = promisify(execFile);
const GATEWAY_PROTOCOL = 'hermes-gateway-v1';
function probeError(stage) { const e = Error('Hermes probe failed'); e.stage = stage; return e; }
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

function verifyAttach(info) {
  if (!info || typeof info !== 'object' || typeof info.url !== 'string') throw Error('Invalid Hermes gateway discovery response');
  const url = new URL(info.url);
  if (url.protocol !== 'ws:' || !LOCAL_HOSTS.has(url.hostname) || url.pathname !== '/api/ws' || url.username || url.password || url.search || url.hash || !url.port) {
    throw Error('Hermes gateway must use a local WebSocket endpoint');
  }
  const protocols = info.protocols;
  if (!Array.isArray(protocols) || protocols.length !== 2 || protocols[0] !== GATEWAY_PROTOCOL ||
    typeof protocols[1] !== 'string' || !/^hermes-gateway-ticket\.[A-Za-z0-9_-]+$/.test(protocols[1])) {
    throw Error('Hermes gateway discovery did not provide valid single-use protocols');
  }
  return {url: url.href, protocols};
}

function attachArguments(env) {
  const raw = env.LUNA_HERMES_ATTACH_ARGS_JSON;
  if (!raw) return ['--profile', 'default', 'gateway', 'attach', '--json'];
  let args;
  try { args = JSON.parse(raw); } catch { throw Error('Invalid LUNA_HERMES_ATTACH_ARGS_JSON'); }
  if (!Array.isArray(args) || args.some(s => typeof s !== 'string' || s.length > 256)) throw Error('Invalid Hermes CLI arguments');
  const defaultArgs=['--profile','default','gateway','attach','--json'];
  const officialCliArgs=['gateway','attach','--json'];
  const pythonArgs=['-m','hermes_cli.main',...defaultArgs];
  if (![officialCliArgs,defaultArgs,pythonArgs].some(allowed=>JSON.stringify(allowed)===JSON.stringify(args))) {
    throw Error('Only the existing default-profile gateway may be inspected');
  }
  return args;
}

async function discover(env = process.env, exec = execute, options) {
  const configured=resolveAttachConfig(env,options);
  const executable = configured?.LUNA_HERMES_ATTACH_EXE;
  if (!executable) return {state:'not_configured'};
  if (typeof executable !== 'string' || executable.length > 1000 || /[\x00-\x1f]/.test(executable)) {
    throw Error('Invalid Hermes executable setting');
  }
  const args = attachArguments(configured);
  let result;
  try {
    result = await exec(executable, args, {timeout:15000, maxBuffer:65536, windowsHide:true});
  } catch (_) { throw probeError('attach_command'); }
  let parsed;
  try { parsed = JSON.parse(result.stdout.trim()); } catch { throw probeError('attach_json'); }
  if (parsed.state && parsed.state !== 'ready') throw probeError('gateway_not_ready');
  try { return {state:'attached', connection:verifyAttach(parsed)}; }
  catch (_) { throw probeError('attach_validation'); }
}

function readCapabilities(connection, {WebSocketClass, timeoutMs = 8000} = {}) {
  WebSocketClass ||= require('ws');
  return new Promise((resolve,reject) => {
    let ws, finished = false, sent = false;
    const timeout = setTimeout(() => finish(probeError('capability_timeout')), timeoutMs);
    function finish(error, value) {
      if (finished) return;
      finished = true; clearTimeout(timeout);
      try { ws?.close(); } catch { /* Cleanup is best effort. */ }
      if (error) reject(error); else resolve(value);
    }
    try { ws = new WebSocketClass(connection.url, connection.protocols, {handshakeTimeout:5000, perMessageDeflate:false, maxPayload:262144}); }
    catch { return finish(probeError('websocket_constructor')); }
    ws.on('open', () => {
      if (ws.protocol !== GATEWAY_PROTOCOL) return finish(probeError('websocket_protocol'));
      // The canonical Hermes gateway does not send an initial gateway.ready frame.
      // Authenticating the socket is sufficient to request runtime.describe directly.
      // Sending only once also works if a legacy gateway.ready frame arrives later.
      sent = true;
      try { ws.send(JSON.stringify({jsonrpc:'2.0', id:1, method:'runtime.describe', params:{}})); }
      catch { finish(probeError('capability_send')); }
    });
    ws.on('message', bytes => {
      let msg; try {msg = JSON.parse(String(bytes));} catch {return finish(probeError('capability_frame'));}
      if (sent && msg.id === 1) {
        if (msg.error) return finish(probeError('capability_rejected'));
        if (!msg.result || typeof msg.result !== 'object') return finish(probeError('capability_shape'));
        const info=msg.result;
        // Never return the raw description: it may contain paths or private metadata.
        return finish(null, {state:'reachable',protocol:GATEWAY_PROTOCOL,
          sessionCreateAdvertised:Boolean(info.session_create),
          advertisedCapabilities:Array.isArray(info.capabilities)?info.capabilities.filter(s=>typeof s==='string').slice(0,30):[]});
      }
    });
    ws.on('error', () => finish(probeError('websocket_connection')));
    ws.on('close', () => {if (!finished) finish(probeError('websocket_early_close'));});
  });
}

function localOnly(req,res,next) {
  res.setHeader('Cache-Control','no-store');
  if (!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return res.sendStatus(403);
  if (!['localhost','127.0.0.1','[::1]'].includes(req.hostname)) return res.sendStatus(403);
  if (req.headers.origin && req.headers.origin !== `${req.protocol}://${req.headers.host}`) return res.sendStatus(403);
  next();
}

function attach(app) {
  let inflight=null, lastAt=0, cached=null;
  app.get('/api/hermes/connection-check',localOnly,async (_req,res) => {
    if (process.env.LUNA_HERMES_PROBE !== '1') return res.json({state:'disabled', detail:'Hermes discovery is opt-in; no gateway commands were run', trading:'OFF'});
    try {
      if (!inflight || Date.now()-lastAt>15000) {
        lastAt=Date.now();
        inflight=(async()=>{
          const d=await discover();
          return d.state==='not_configured'?{state:'not_configured'}:await readCapabilities(d.connection);
        })();
      }
      cached=await inflight;
      res.json({...cached, trading:'OFF',sessionsCreated:0,promptsSubmitted:0});
    } catch (error) {
      inflight=null;
      const allowed = new Set(['attach_command','attach_json','attach_validation','gateway_not_ready',
        'websocket_constructor','websocket_protocol','websocket_connection','websocket_early_close',
        'capability_timeout','capability_send','capability_frame','capability_rejected','capability_shape']);
      const stage = allowed.has(error?.stage) ? error.stage : 'unclassified';
      res.status(503).json({state:'unavailable',stage,detail:'Hermes local gateway capability check failed',trading:'OFF'});
    }
  });
}
module.exports={verifyAttach,attachArguments,discover,readCapabilities,attach,hasAttachConfig,localOnly,autoAttach,resolveAttachConfig};
