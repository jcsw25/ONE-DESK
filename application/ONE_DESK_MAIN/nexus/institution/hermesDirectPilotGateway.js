'use strict';
/**
 * Manual, research-only direct Hermes gateway adapter. Separate from public
 * Messenger chat storage and from Owner-signed production dispatch.
 * No imports of .owner, governance, broker, trading or historical task queues.
 */
const {execFile}=require('node:child_process');
const {promisify}=require('node:util');
const {randomUUID}=require('node:crypto');
const execute=promisify(execFile);
const PROTOCOL='hermes-gateway-v1';
const MODEL='gpt-6.1-sol'; // Explicit model required by Hermes safe-mode session creation.
// This research pilot MUST request an explicitly minimal Hermes session.
// Fail closed if the gateway does not advertise the frozen session policy fields.
// The gateway, not this client, enforces effective tool availability.
const researchTools=require('./researchToolsGD05');
const PILOT_LAUNCH=Object.freeze({
 model:MODEL,toolsets:['web'],safe_mode:true,ignore_user_config:true,yolo:false,
 accept_hooks:false,max_turns:6,checkpoints:false
});
const REQUIRED_FIELDS=['model','toolsets','safe_mode','ignore_user_config','yolo','accept_hooks','max_turns','checkpoints'];
function assertResearchLaunchContract(info){
 const spec=info?.session_create;
 if(!spec)deny('GATEWAY_SESSIONS_NOT_AVAILABLE');
 const fields=spec.parameters;
 if(!Array.isArray(fields)||REQUIRED_FIELDS.some(f=>!fields.includes(f)))
  deny('SAFE_RESEARCH_SESSION_POLICY_UNAVAILABLE');
}

function deny(code){const error=new Error(code);error.code=code;throw error;}
function verifyAttach(x){
 if(!x||typeof x.url!=='string'||!Array.isArray(x.protocols))deny('BAD_GATEWAY_ATTACH');
 let u;try{u=new URL(x.url);}catch{deny('BAD_GATEWAY_ATTACH');}
 if(u.protocol!=='ws:'||!['127.0.0.1','localhost','[::1]'].includes(u.hostname)||u.pathname!=='/api/ws'||!u.port||u.search||u.hash||u.username||u.password)deny('NONLOCAL_GATEWAY_DENIED');
 if(x.protocols.length!==2||x.protocols[0]!==PROTOCOL||typeof x.protocols[1]!=='string'||!/^hermes-gateway-ticket\.[A-Za-z0-9_-]+$/.test(x.protocols[1]))deny('INVALID_GATEWAY_TICKET');
 return {url:u.href,protocols:x.protocols};
}
async function discover({exe=process.env.LUNA_HERMES_ATTACH_EXE||'hermes',exec=execute}={}){
 let r;try{r=await exec(exe,['--profile','default','gateway','attach','--json'],{windowsHide:true,timeout:8000,maxBuffer:65536});}catch{deny('HERMES_CLI_ATTACH_UNAVAILABLE');}
 let attached;try{attached=JSON.parse(r.stdout.trim());}catch{deny('INVALID_GATEWAY_ATTACH_JSON');}
 return verifyAttach(attached);
}
function connect(connection,{WebSocketClass=globalThis.WebSocket,connectTimeoutMs=10000,requestTimeoutMs=30000,turnTimeoutMs=150000}={}){
 if(typeof WebSocketClass!=='function')deny('NODE_WEBSOCKET_UNAVAILABLE');
 const cfg=verifyAttach(connection);
 let socket,closed=false,rpcSeq=0;
 const pending=new Map(),waiters=new Map(),sessions=new Map(),completed=new Set();
 let onClose;
 function abandon(code){
  if(closed)return;closed=true;
  for(const {reject,timeout} of pending.values()){clearTimeout(timeout);reject(Object.assign(Error(code),{code}));}
  pending.clear();
  for(const {reject,timeout} of waiters.values()){clearTimeout(timeout);reject(Object.assign(Error(code),{code}));}
  waiters.clear();
  try{socket?.close();}catch{}
  onClose?.();
 }
 const ready=new Promise((resolve,reject)=>{
  const timeout=setTimeout(()=>{reject(Error('HERMES_CONNECT_TIMEOUT'));abandon('HERMES_CONNECT_TIMEOUT');},connectTimeoutMs);
  try{socket=new WebSocketClass(cfg.url,cfg.protocols);}catch{clearTimeout(timeout);reject(Error('HERMES_SOCKET_ERROR'));return;}
  socket.addEventListener('open',()=>{
   clearTimeout(timeout);
   if(socket.protocol!==PROTOCOL){reject(Error('INVALID_GATEWAY_PROTOCOL'));abandon('INVALID_GATEWAY_PROTOCOL');return;}
   resolve();
  });
  socket.addEventListener('message',ev=>{
   let msg;try{msg=JSON.parse(typeof ev.data==='string'?ev.data:String(ev.data));}catch{return;}
   if(msg.id!==undefined&&pending.has(msg.id)){
    const q=pending.get(msg.id);pending.delete(msg.id);clearTimeout(q.timeout);
    if(msg.error){
     // The gateway's raw error object may contain private values. Retain only
     // allowlisted method/code/field, never copy descriptions or parameters.
     const error=Error('HERMES_RPC_REJECTED');error.code='HERMES_RPC_REJECTED';
     error.rpcMethod=q.method;
     const c=msg.error.code;
     error.rpcCode=(typeof c==='number'&&Number.isInteger(c))?String(c):
       (typeof c==='string'&&/^[A-Za-z0-9_.-]{1,40}$/.test(c)?c:'unclassified');
     const f=msg.error.data?.field;
     if(typeof f==='string'&&/^[A-Za-z0-9_.-]{1,40}$/.test(f))error.rpcField=f;
     q.reject(error);
    }else q.resolve(msg.result);
    return;
   }
   // We never approve privileged or interactive server requests.
   if(msg.method&&msg.method!=='event'&&msg.id!==undefined){
    try{socket.send(JSON.stringify({jsonrpc:'2.0',id:msg.id,error:{code:-32601,message:'Research pilot does not authorise tools or actions'}}));}catch{}
    abandon('UNEXPECTED_GATEWAY_INTERACTIVE_REQUEST');return;
   }
   if(msg.method!=='event')return;
   const evt=msg.params||{},sessionId=evt.session_id,waiter=waiters.get(sessionId);
   if(!waiter)return;
   const detail=evt.payload||{};
   if(evt.type?.startsWith('tool.')){
    try{researchTools.observe(evt.type,detail);}catch(error){abandon(error.message);}
    return;
   }
   if(typeof evt.type==='string'&&(/^(tool[.]|approval[.]|clarify[.]|sudo[.]|secret[.]|terminal[.]|window[.]|preview[.])/.test(evt.type))){
    abandon('UNSUPPORTED_TOOL_OR_APPROVAL_REQUEST');return;
   }
   if(evt.type==='message.delta'&&typeof detail.text==='string'){
    waiter.chunks+=detail.text;
    if(waiter.chunks.length>20000)abandon('GATEWAY_OUTPUT_TOO_LARGE');
   }
   if(evt.type==='error'){abandon('HERMES_REPORTED_ERROR');return;}
   if(evt.type==='message.complete'){
    const text=typeof detail.text==='string'?detail.text:typeof detail.rendered==='string'?detail.rendered:typeof detail.response==='string'?detail.response:waiter.chunks;
    if(detail.status&&!['complete','completed','success','ok'].includes(String(detail.status).toLowerCase())){abandon('HERMES_UNSUCCESSFUL_COMPLETION');return;}
    if(typeof text!=='string'||!text.trim()){abandon('HERMES_EMPTY_COMPLETION');return;}
    clearTimeout(waiter.timeout);waiters.delete(sessionId);completed.add(sessionId);
    waiter.resolve({text,sessionId,receiptId:'local-event-'+randomUUID(),receiptType:'local_message_complete_observed'});
   }
  });
  socket.addEventListener('close',()=>abandon('HERMES_DISCONNECTED'));
  socket.addEventListener('error',()=>abandon('HERMES_SOCKET_ERROR'));
 });
 async function rpc(method,params,timeoutMs=requestTimeoutMs){
  await ready;
  if(closed)deny('HERMES_DISCONNECTED');
  return new Promise((resolve,reject)=>{
   const id=++rpcSeq;
   const timeout=setTimeout(()=>{pending.delete(id);reject(Error('HERMES_RPC_TIMEOUT'));abandon('HERMES_RPC_TIMEOUT');},timeoutMs);
   pending.set(id,{resolve,reject,timeout,method});
   try{socket.send(JSON.stringify({jsonrpc:'2.0',id,method,params}));}catch{pending.delete(id);clearTimeout(timeout);reject(Error('HERMES_SEND_FAILED'));abandon('HERMES_SEND_FAILED');}
  });
 }
 async function exchange({name,prompt}){
  if(!['Rachel','Alpha','Sigma'].includes(name))deny('UNLISTED_PILOT_AGENT');
  if(typeof prompt!=='string'||!prompt.trim()||prompt.length>21000)deny('INVALID_PILOT_PROMPT');
  const info=await rpc('runtime.describe',{});
  assertResearchLaunchContract(info);
  let sessionId=sessions.get(name);
  if(!sessionId){
   const created=await rpc('session.create',{source:'cli',request_id:randomUUID(),client:{name:'luna-desk-manual-research',version:'0.2.0'},...PILOT_LAUNCH});
   if(typeof created?.session_id!=='string'||!created.session_id)deny('HERMES_SESSION_CREATE_FAILED');
   researchTools.verify(created);
   sessionId=created.session_id;
   if([...sessions.values()].includes(sessionId))deny('GATEWAY_SESSION_COLLISION');
   sessions.set(name,sessionId);
  }
  if(waiters.has(sessionId))deny('SESSION_BUSY');
  // The listener is created before prompt.submit to avoid a fast completion race.
  const reply=new Promise((resolve,reject)=>{
   const timeout=setTimeout(()=>{waiters.delete(sessionId);reject(Error('HERMES_TURN_TIMEOUT'));abandon('HERMES_TURN_TIMEOUT');},turnTimeoutMs);
   waiters.set(sessionId,{resolve,reject,timeout,chunks:''});
  });
  reply.catch(()=>{});
  try{
   const ack=await rpc('prompt.submit',{session_id:sessionId,submission_id:randomUUID(),text:prompt+'\n'+researchTools.instructions});
   if(!ack||typeof ack!=='object')deny('HERMES_PROMPT_NOT_ADMITTED');
   const result=await reply;
   const lookup=await require('./agentLookupGD05').fulfill(result.text);
   return {...result,text:lookup.text,lookupReceipt:lookup.receipt};
  }catch(e){abandon(String(e.code||'HERMES_EXCHANGE_UNCERTAIN'));throw e;}
 }
 return Object.freeze({exchange,close:()=>abandon('OWNER_CLOSED_PILOT'),ready,status:()=>({sessions:[...sessions.keys()],closed})});
}
module.exports={discover,verifyAttach,connect,assertResearchLaunchContract,PILOT_LAUNCH,MODEL};
