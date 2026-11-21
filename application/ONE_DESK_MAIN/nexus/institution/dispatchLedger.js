'use strict';
/**
 * Durable, append-only research dispatch attempt journal (DEV ONLY).
 * Its SHA chain detects accidental corruption; it is NOT an Owner signature.
 * Any attempt interrupted by process termination is reported as uncertain and
 * NEVER silently retried. An admitted Hermes prompt may finish after a crash.
 */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {write}=require('../persistJSON');
const bridge=require('./taskIdentityBridge');
const FORMAT='ld-collaboration-dispatch-v1';
const STATE=Object.freeze({RESERVED:'reserved_not_sent',ADMITTED:'hermes_prompt_admitted',CAPTURED:'model_response_recorded',FAILED:'failed_before_admission',UNCERTAIN:'outcome_uncertain',RESTART:'outcome_uncertain_after_restart'});
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function bad(code){const e=Error(code);e.code=code;throw e;}
function field(v,max,code){if(typeof v!=='string'||!v.trim()||v.length>max||/[\x00-\x1f]/.test(v))bad(code);return v;}
function create({directory,now=()=>Date.now(),makeId=()=>crypto.randomUUID()}={}){
 if(typeof directory!=='string'||!directory)throw Error('Private dispatch directory required');
 const file=path.join(directory,'collaboration-dispatch-v1.json');
 let rows=[];
 const activeIds=new Set(); // process-local, never restored from disk
 if(fs.existsSync(file)){
  const saved=JSON.parse(fs.readFileSync(file,'utf8'));
  if(!saved||saved.format!==FORMAT||!Array.isArray(saved.events))bad('DISPATCH_FORMAT_INVALID');
  let prev='GENESIS';
  for(const [i,e] of saved.events.entries()){
   if(!e||e.seq!==i+1||e.previous!==prev||!['reserved','admitted','captured','failed','uncertain'].includes(e.type)||!Number.isFinite(e.at)||!e.payload||typeof e.payload!=='object'||Array.isArray(e.payload))bad('DISPATCH_INTEGRITY_FAILURE');
   const digest=sha(JSON.stringify([e.seq,e.type,e.at,e.payload,e.previous]));
   if(digest!==e.digest)bad('DISPATCH_DIGEST_MISMATCH');
   prev=digest;
  }
  rows=saved.events;
 }
 function snapshot(){
  const attempts=new Map(),keys=new Map(),targets=new Set();
  for(const event of rows){
   const p=event.payload;
   if(event.type==='reserved'){
    if(typeof p.attemptId!=='string'||attempts.has(p.attemptId)||typeof p.requestId!=='string'||keys.has(p.requestId))bad('DISPATCH_DUPLICATE_ATTEMPT');
    bridge.pilotWorker(p.agentId);
    const target=`${p.proposalId}\u0000${p.agentId}`;
    if(targets.has(target))bad('DISPATCH_DUPLICATE_TARGET');
    targets.add(target);
    keys.set(p.requestId,p.attemptId);
    attempts.set(p.attemptId,{...p,state:STATE.RESERVED,createdAt:event.at,updatedAt:event.at});
   }else{
    const attempt=attempts.get(p.attemptId);
    if(!attempt)bad('DISPATCH_UNKNOWN_ATTEMPT');
    if(event.type==='admitted'){
     if(attempt.state!==STATE.RESERVED||p.profileName!==attempt.profileName)bad('DISPATCH_INVALID_TRANSITION');
     attempt.state=STATE.ADMITTED;attempt.gatewayReceipt=p.receiptType;
    }else if(event.type==='captured'){
     if(attempt.state!==STATE.ADMITTED||typeof p.responseText!=='string'||!p.responseText.trim()||p.responseText.length>60000||sha(p.responseText)!==p.responseSha256||typeof p.messageId!=='string'||!p.messageId||p.verification!=='unverified_model_text')bad('DISPATCH_INVALID_RESPONSE');
     attempt.state=STATE.CAPTURED;
     attempt.response={text:p.responseText,sha256:p.responseSha256,messageId:p.messageId,evidenceType:p.evidenceType,verification:p.verification,researchValidated:false};
    }else if(event.type==='failed'){
     if(attempt.state!==STATE.RESERVED)bad('DISPATCH_INVALID_TRANSITION');
     attempt.state=STATE.FAILED;attempt.failureCode=p.code;
    }else if(event.type==='uncertain'){
     if(![STATE.RESERVED,STATE.ADMITTED].includes(attempt.state))bad('DISPATCH_INVALID_TRANSITION');
     attempt.state=STATE.UNCERTAIN;attempt.failureCode=p.code;
    }
    attempt.updatedAt=event.at;
   }
  }
  return [...attempts.values()].map(x=>{
   // In-flight operations from a previous process are ALWAYS uncertain; no retry.
   if([STATE.RESERVED,STATE.ADMITTED].includes(x.state)&&!activeIds.has(x.attemptId))x.state=STATE.RESTART;
   return x;
  });
 }
 // Validate all historical semantic transitions at startup, not only hashes.
 snapshot();
 function append(type,payload){
  const seq=rows.length+1,at=now(),previous=rows.at(-1)?.digest||'GENESIS';
  const detached=JSON.parse(JSON.stringify(payload));
  const record={seq,type,at,payload:detached,previous,digest:sha(JSON.stringify([seq,type,at,detached,previous]))};
  fs.mkdirSync(directory,{recursive:true});
  write(file,{format:FORMAT,events:[...rows,record]});
  rows.push(record);
 }
 function get(id){return snapshot().find(x=>x.attemptId===id)||null;}
 function byRequestId(id){return snapshot().find(x=>x.requestId===id)||null;}
 function byTarget(proposalId,agentId){return snapshot().find(x=>x.proposalId===proposalId&&x.agentId===agentId)||null;}
 function list(){return snapshot();}
 function reserve({proposalId,agentId,profileName,requestId,approvalAuditId,dispatchAuditId}={}){
  field(proposalId,110,'INVALID_PROPOSAL_ID');bridge.pilotWorker(agentId);
  field(profileName,90,'INVALID_WORKER_PROFILE');field(requestId,96,'INVALID_REQUEST_ID');
  field(approvalAuditId,180,'INVALID_APPROVAL_RECEIPT');field(dispatchAuditId,180,'INVALID_DISPATCH_RECEIPT');
  const existing=byRequestId(requestId);
  if(existing){if(existing.proposalId!==proposalId||existing.agentId!==agentId)bad('IDEMPOTENCY_CONFLICT');return Object.freeze({attempt:existing,reused:true});}
  if(byTarget(proposalId,agentId))bad('WORKER_ALREADY_DISPATCHED_OR_UNCERTAIN');
  const attemptId=`LD-CD-${makeId()}`;
  if(!/^LD-CD-[a-zA-Z0-9-]{10,90}$/.test(attemptId))bad('INVALID_ATTEMPT_ID');
  append('reserved',{attemptId,proposalId,agentId,profileName,requestId,approvalAuditId,dispatchAuditId,executionScope:'research_only',trading:'OFF'});
  activeIds.add(attemptId);
  return Object.freeze({attempt:get(attemptId),reused:false});
 }
 function markAdmitted(id,{profileName,receiptType}={}){
  const attempt=get(id);
  if(!attempt||attempt.state!==STATE.RESERVED||attempt.profileName!==profileName||receiptType!=='hermes_prompt_admitted')bad('INVALID_ADMISSION');
  append('admitted',{attemptId:id,profileName,receiptType});
  return get(id);
 }
 function capture(id,{responseText,responseSha256,messageId,evidenceType,verification}={}){
  const attempt=get(id);
  if(!attempt||attempt.state!==STATE.ADMITTED||!activeIds.has(id))bad('INVALID_CAPTURE_STATE');
  if(typeof responseText!=='string'||!responseText.trim()||responseText.length>60000||sha(responseText)!==responseSha256||typeof messageId!=='string'||!messageId||evidenceType!=='hermes_messenger_model_response'||verification!=='unverified_model_text')bad('INVALID_CAPTURE_RECEIPT');
  append('captured',{attemptId:id,responseText,responseSha256,messageId,evidenceType,verification});
  activeIds.delete(id);
  return get(id);
 }
 function fail(id,{code='DELIVERY_ERROR',admitted=false}={}){
  const attempt=get(id);
  if(!attempt||![STATE.RESERVED,STATE.ADMITTED].includes(attempt.state)||!activeIds.has(id))bad('INVALID_FAILURE_STATE');
  const latest=rows.findLast(r=>r.payload.attemptId===id);
  const hasAdmission=rows.some(r=>r.type==='admitted'&&r.payload.attemptId===id);
  if(latest?.type==='captured'||latest?.type==='failed'||latest?.type==='uncertain')bad('ATTEMPT_ALREADY_CLOSED');
  // Never report a known admitted request as a pre-admission failure.
  const kind=(admitted||hasAdmission)?'uncertain':'failed';
  const allowed=/^[A-Z][A-Z0-9_]{2,60}$/.test(code)?code:'DELIVERY_ERROR';
  append(kind,{attemptId:id,code:allowed});
  activeIds.delete(id);
  return get(id);
 }
 return Object.freeze({reserve,markAdmitted,capture,fail,get,byRequestId,byTarget,list,status:()=>({attempts:snapshot().length,format:FORMAT,autoRetry:false,trading:'OFF'})});
}
module.exports={create,STATE,FORMAT};
