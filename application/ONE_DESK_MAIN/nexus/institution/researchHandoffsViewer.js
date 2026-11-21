'use strict';
/**
 * LD-MASTER-001 / Step 6B: read-only, Owner-gated display of one imported
 * observed Hermes research pilot. Not a task queue or agent control plane.
 */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
// Self-contained localhost gate. Do not import Step 5 staging-only modules:
// an R1 installer omitted step5Readiness.js and prevented live server startup.
const LOCAL_ADDRESSES=new Set(['127.0.0.1','::1','::ffff:127.0.0.1']);
const LOCAL_HOST=/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/;
function local(req){
 const h=req?.headers||{};
 return LOCAL_ADDRESSES.has(req?.socket?.remoteAddress)&&
  LOCAL_HOST.test(h.host||'')&&
  ['localhost','127.0.0.1','[::1]'].includes(req?.hostname)&&
  !h['x-forwarded-host']&&!h['x-forwarded-proto']&&
  (!h.origin||h.origin===`${req?.protocol||'http'}://${h.host}`);
}
const RECORD=path.join(__dirname,'researchRecords','LD-R4-20261117.json');
const EXPECTED_FILE_SHA='cf6405502bdf3738fe05470f959e28c33343ac9d0c5f00e8489fe0d975e07aca';
const STAGES=[['Rachel','charter'],['Alpha','research'],['Sigma','critique'],['Rachel','synthesis']];
const MAX_BYTES=100*1024;
const sha=text=>crypto.createHash('sha256').update(text,'utf8').digest('hex');
function requireValue(ok,reason){if(!ok)throw Error('INVALID_RESEARCH_RECORD_'+reason);}
function validate(record){
 requireValue(record&&typeof record==='object'&&!Array.isArray(record),'TYPE');
 requireValue(record.schema==='ld-master-001-supervised-gateway-v1','SCHEMA');
 requireValue(record.state==='completed_unverified_research','STATE');
 requireValue(record.mode==='manual_research_only','MODE');
 requireValue(record.ownerSigned===false&&record.sourceVerified===false&&record.trading==='OFF','SCOPE');
 requireValue(typeof record.runId==='string'&&/^[a-f0-9-]{36}$/.test(record.runId),'RUN_ID');
 requireValue(typeof record.topic==='string'&&record.topic.length>15&&record.topic.length<1500,'TOPIC');
 requireValue(Array.isArray(record.stages)&&record.stages.length===4,'STAGES');
 const start=Date.parse(record.startedAt),end=Date.parse(record.finishedAt);
 requireValue(Number.isFinite(start)&&Number.isFinite(end)&&start<=end,'TIMES');
 let last=start;const sessions=new Set();
 const stages=record.stages.map((s,i)=>{
  const [name,phase]=STAGES[i];
  requireValue(s.name===name&&s.phase===phase,'ORDER');
  requireValue(typeof s.text==='string'&&s.text.length>0&&s.text.length<=5000,'TEXT');
  requireValue(typeof s.sha256==='string'&&/^[a-f0-9]{64}$/.test(s.sha256)&&sha(s.text)===s.sha256,'TEXT_HASH');
  requireValue(typeof s.inputSha256==='string'&&/^[a-f0-9]{64}$/.test(s.inputSha256),'INPUT_HASH_RECORD');
  requireValue(typeof s.sessionId==='string'&&/^local-[a-f0-9]{64}$/.test(s.sessionId),'SESSION_ID');
  requireValue(typeof s.receiptId==='string'&&/^local-event-[a-f0-9-]{36}$/.test(s.receiptId),'RECEIPT_ID');
  requireValue(s.receiptType==='local_message_complete_observed','RECEIPT_TYPE');
  requireValue(s.verified==='locally_observed_gateway_model_text_unattested','ATTESTATION');
  const at=Date.parse(s.completedAt);
  requireValue(Number.isFinite(at)&&at>=last&&at<=end,'STAGE_TIME');last=at;
  sessions.add(s.sessionId);
  return Object.freeze({index:i+1,name,phase,completedAt:s.completedAt,sessionId:s.sessionId,
   receiptId:s.receiptId,receiptType:s.receiptType,inputSha256:s.inputSha256,
   responseSha256:s.sha256,text:s.text,textHashMatches:true,
   // Input hashes cannot be recomputed without exact submitted prompt bytes.
   inputHashProvenance:'recorded_not_independently_recomputed',
   outputClassification:'observed_model_text_not_source_verified'});
 });
 requireValue(stages[0].sessionId===stages[3].sessionId,'RACHEL_CONTINUITY');
 requireValue(stages[0].sessionId!==stages[1].sessionId&&stages[1].sessionId!==stages[2].sessionId&&stages[0].sessionId!==stages[2].sessionId,'SESSION_SEPARATION');
 requireValue(sessions.size===3,'SESSION_COUNT');
 return Object.freeze({schema:'ld-step6b-owner-readonly-v1',runId:record.runId,topic:record.topic,
  startedAt:record.startedAt,finishedAt:record.finishedAt,durationMs:end-start,
  state:record.state,mode:record.mode,stages,trading:'OFF',ownerSigned:false,sourceVerified:false,
  liveTaskDispatch:false,empiricalResearchValidated:false,importedPilot:true,recordIntegrity:'local_content_hashes_match',
  provenance:'Imported local Hermes model text; gateway receipts not independently attested; no executed datasets or backtests',
  verdict:'Methodology refined by quantitative critique; no empirical BTC finding or trading conclusion'});
}
function loadRecord(file=RECORD,expectedFileSha=EXPECTED_FILE_SHA){
 const stat=fs.statSync(file);
 requireValue(stat.isFile()&&stat.size>0&&stat.size<=MAX_BYTES,'FILE_SIZE');
 const raw=fs.readFileSync(file);
 requireValue(sha(raw)===expectedFileSha,'FILE_SHA');
 return validate(JSON.parse(raw.toString('utf8')));
}
function attach(app,{authorize,recordPath=RECORD,expectedFileSha=EXPECTED_FILE_SHA}={}){
 if(!app||typeof app.get!=='function'||typeof authorize!=='function')throw Error('Owner auth callback required');
 app.get('/api/governance/research-handoffs',(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(!local(req))return res.sendStatus(403);
  const auth=req.headers?.authorization||'';
  if(!/^Bearer [^\s]+$/.test(auth)||!authorize(auth.slice(7)))return res.sendStatus(401);
  try{return res.json(loadRecord(recordPath,expectedFileSha));}
  catch{return res.status(503).json({error:'RESEARCH_RECORD_UNAVAILABLE',trading:'OFF',liveTaskDispatch:false});}
 });
 return Object.freeze({readOnly:true,ownerAuthenticated:true,trading:'OFF'});
}
module.exports={validate,loadRecord,attach,RECORD,EXPECTED_FILE_SHA};
