'use strict';
/**
 * LD-COLLAB-004: append-only, offline DEVELOPMENT research handoff journal.
 * This is not connected to HTTP, Owner authentication, live Hermes, or trading.
 * External evidence/agent signature verifiers MUST be provided; in offline tests
 * these are explicit fakes. A model's message cannot attest to itself.
 */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {write}=require('../persistJSON');
const {STATE}=require('./dispatchLedger');
const {sha256,sigmaReviewBrief,rachelSynthesisBrief,captured,approved}=require('./researchBriefs');

const FORMAT='ld-collaboration-research-handoffs-v1';
const STAGES=Object.freeze({
 ALPHA:'awaiting_sigma_brief',
 SIGMA_BRIEF:'awaiting_sigma_review',
 SIGMA:'awaiting_rachel_brief',
 RACHEL_BRIEF:'awaiting_rachel_synthesis',
 RACHEL:'synthesis_recorded_unverified'
});
const NEXT=Object.freeze({alpha:STAGES.ALPHA,sigma_brief:STAGES.SIGMA_BRIEF,sigma:STAGES.SIGMA,rachel_brief:STAGES.RACHEL_BRIEF,rachel:STAGES.RACHEL});
const ORDER=Object.freeze(['alpha','sigma_brief','sigma','rachel_brief','rachel']);
function deny(code){const e=Error(code);e.code=code;throw e;}
function valid(v,max=180){return typeof v==='string'&&!!v.trim()&&v.length<=max&&!/[\x00-\x1f]/.test(v);}
function digest(x){return sha256(JSON.stringify(x));}
function ref(receipt,expected,code){
 if(!receipt||typeof receipt!=='object'||Array.isArray(receipt)||!valid(receipt.auditId)||!valid(receipt.messageId)||
 !/^[a-f0-9]{64}$/.test(receipt.inputSha256||'')||receipt.inputSha256!==expected)deny(code);
 return {auditId:receipt.auditId,messageId:receipt.messageId,inputSha256:receipt.inputSha256};
}
function uuid(key){if(!valid(key,96)||!/^[A-Za-z0-9][A-Za-z0-9_-]{15,95}$/.test(key))deny('INVALID_REQUEST_ID');return key;}
function create({directory,proposalLedger,dispatchLedger,verifyEvidence,verifyReviewAdmission,authorizeRachel,verifyRachelMessage,now=()=>Date.now(),makeId=()=>crypto.randomUUID()}={}){
 if(!valid(directory,3000)||!proposalLedger||typeof proposalLedger.get!=='function'||!dispatchLedger||typeof dispatchLedger.get!=='function'||typeof dispatchLedger.list!=='function')throw Error('Trusted private ledgers are required');
 if([verifyEvidence,verifyReviewAdmission,authorizeRachel,verifyRachelMessage].some(v=>v!==undefined&&typeof v!=='function'))throw Error('All supplied verifiers must be functions');
 const file=path.join(directory,'collaboration-research-handoffs-v1.json');
 let events=[];
 if(fs.existsSync(file)){
  const saved=JSON.parse(fs.readFileSync(file,'utf8'));
  if(saved?.format!==FORMAT||!Array.isArray(saved.events))deny('RESEARCH_JOURNAL_FORMAT_INVALID');
  let prev='GENESIS';
  for(const [i,event] of saved.events.entries()){
   if(!event||event.seq!==i+1||event.previous!==prev||!ORDER.includes(event.type)||!Number.isFinite(event.at)||
      !event.payload||typeof event.payload!=='object'||Array.isArray(event.payload))deny('RESEARCH_JOURNAL_CORRUPTION');
   const expected=digest([event.seq,event.type,event.at,event.payload,event.previous]);
   if(event.digest!==expected)deny('RESEARCH_JOURNAL_DIGEST_MISMATCH');
   prev=expected;
  }
  events=saved.events;
 }
 function anchors(p){
  const proposal=approved(proposalLedger.get(p.proposalId));
  if(p.alpha){
   const a=captured(dispatchLedger.get(p.alpha.attemptId),'alpha',p.proposalId);
   if(a.response.sha256!==p.alpha.responseSha256||a.response.messageId!==p.alpha.messageId||a.dispatchAuditId!==p.alpha.dispatchAuditId)deny('ALPHA_EVIDENCE_CHANGED');
   if(p.sigmaBrief){
    const expected=sigmaReviewBrief({proposal,alphaAttempt:a});
    if(expected.sha256!==p.sigmaBrief.sha256)deny('SIGMA_BRIEF_CHANGED');
   }
   if(p.sigma){
    const s=captured(dispatchLedger.get(p.sigma.attemptId),'sigma',p.proposalId);
    if(s.response.sha256!==p.sigma.responseSha256||s.response.messageId!==p.sigma.messageId||s.dispatchAuditId!==p.sigma.dispatchAuditId)deny('SIGMA_EVIDENCE_CHANGED');
    if(p.rachelBrief){
     const expected=rachelSynthesisBrief({proposal,alphaAttempt:a,sigmaAttempt:s,sigmaBriefSha256:p.sigmaBrief.sha256});
     if(expected.sha256!==p.rachelBrief.sha256)deny('RACHEL_BRIEF_CHANGED');
    }
   }
  }
 }
 function view(){
  const byId=new Map(),byProposal=new Set(),requests=new Set();
  for(const event of events){
   const v=event.payload;
   if(event.type==='alpha'){
    if(!valid(v.packetId,120)||!valid(v.proposalId,110)||byId.has(v.packetId)||byProposal.has(v.proposalId))deny('INVALID_RESEARCH_INITIALIZATION');
    if(!v.alpha||!valid(v.alpha.attemptId,110)||!valid(v.alpha.messageId)||!valid(v.alpha.dispatchAuditId)||!/^[a-f0-9]{64}$/.test(v.alpha.responseSha256||''))deny('INVALID_ALPHA_ANCHOR');
    byId.set(v.packetId,{packetId:v.packetId,proposalId:v.proposalId,alpha:{...v.alpha},stage:STAGES.ALPHA,createdAt:event.at,updatedAt:event.at,validity:'model_text_not_research_verified',trading:'OFF'});
    byProposal.add(v.proposalId);
   }else{
    const p=byId.get(v.packetId);
    if(!p)deny('MISSING_RESEARCH_PACKET');
    const current=ORDER.indexOf(event.type);
    const prior=ORDER[current-1];
    if(current<1||p.stage!==NEXT[prior])deny('INVALID_RESEARCH_STAGE_TRANSITION');
    if(event.type==='sigma_brief'){
     if(!/^[a-f0-9]{64}$/.test(v.sha256||''))deny('INVALID_SIGMA_BRIEF_REFERENCE');
     p.sigmaBrief={sha256:v.sha256,createdAt:event.at};
    }else if(event.type==='sigma'){
     if(!v.sigma||!valid(v.sigma.attemptId,110)||!valid(v.sigma.messageId)||!valid(v.sigma.dispatchAuditId)||!/^[a-f0-9]{64}$/.test(v.sigma.responseSha256||'')||
        !v.sigma.admission||v.sigma.admission.inputSha256!==p.sigmaBrief?.sha256||!valid(v.sigma.admission.auditId))deny('INVALID_SIGMA_REVIEW_ANCHOR');
     p.sigma=JSON.parse(JSON.stringify(v.sigma));
    }else if(event.type==='rachel_brief'){
     if(!/^[a-f0-9]{64}$/.test(v.sha256||''))deny('INVALID_RACHEL_BRIEF_REFERENCE');
     p.rachelBrief={sha256:v.sha256,createdAt:event.at};
    }else if(event.type==='rachel'){
     if(!v.rachel||!valid(v.rachel.messageId)||!valid(v.rachel.auditId)||!v.rachel.inputSha256||v.rachel.inputSha256!==p.rachelBrief?.sha256||
      typeof v.rachel.text!=='string'||!v.rachel.text.trim()||v.rachel.text.length>60000||sha256(v.rachel.text)!==v.rachel.responseSha256)deny('INVALID_RACHEL_SYNTHESIS_ANCHOR');
     p.rachel=JSON.parse(JSON.stringify(v.rachel));
    }
    p.stage=NEXT[event.type];p.updatedAt=event.at;
   }
   if(v.requestId){uuid(v.requestId);if(requests.has(v.requestId))deny('DUPLICATE_RESEARCH_REQUEST_ID');requests.add(v.requestId);}
  }
  for(const p of byId.values())anchors(p);
  return [...byId.values()];
 }
 view(); // reject invalid transitions and source changes on startup
 function append(type,payload){
  const seq=events.length+1,at=now(),previous=events.at(-1)?.digest||'GENESIS';
  const cloned=JSON.parse(JSON.stringify(payload));
  const event={seq,type,at,payload:cloned,previous,digest:digest([seq,type,at,cloned,previous])};
  fs.mkdirSync(directory,{recursive:true});
  write(file,{format:FORMAT,events:[...events,event]});
  events.push(event);
  return event;
 }
 function packet(id){return view().find(x=>x.packetId===id)||null;}
 function byProposal(proposalId){return view().find(x=>x.proposalId===proposalId)||null;}
 function existingRequest(requestId,type,dataFingerprint){
  const row=events.find(e=>e.payload.requestId===requestId);
  if(!row)return null;
  if(row.type!==type||row.payload.requestFingerprint!==dataFingerprint)deny('RESEARCH_IDEMPOTENCY_CONFLICT');
  return packet(row.payload.packetId);
 }
 function checkedAttempt(proposalId,attemptId,agentId){
  if(!valid(attemptId,110))deny('INVALID_ATTEMPT_ID');
  const attempt=captured(dispatchLedger.get(attemptId),agentId,proposalId);
  const other=view().find(x=>x.proposalId!==proposalId && [x.alpha?.attemptId,x.sigma?.attemptId].includes(attemptId));
  if(other)deny('REUSED_RESEARCH_EVIDENCE');
  return attempt;
 }
 function linkAlpha({proposalId,attemptId,sourceProof,requestId}={}){
  uuid(requestId);
  const fp=digest([proposalId,attemptId]);
  const previous=existingRequest(requestId,'alpha',fp);if(previous)return previous;
  const proposal=approved(proposalLedger.get(proposalId));
  if(byProposal(proposalId))deny('RESEARCH_PACKET_ALREADY_EXISTS');
  const attempt=checkedAttempt(proposalId,attemptId,'alpha');
  if(typeof verifyEvidence!=='function'||verifyEvidence({stage:'alpha',proposal,attempt,proof:sourceProof})!==true)deny('UNVERIFIED_ALPHA_DISPATCH_EVIDENCE');
  const id=`LD-RP-${makeId()}`;
  if(!/^LD-RP-[a-zA-Z0-9-]{10,90}$/.test(id)||packet(id))deny('INVALID_RESEARCH_PACKET_ID');
  append('alpha',{packetId:id,proposalId,requestId,requestFingerprint:fp,alpha:{attemptId:attempt.attemptId,responseSha256:attempt.response.sha256,messageId:attempt.response.messageId,dispatchAuditId:attempt.dispatchAuditId}});
  return packet(id);
 }
 function prepareSigma({packetId}={}){
  const p=packet(packetId);if(!p)deny('RESEARCH_PACKET_NOT_FOUND');
  if(![STAGES.ALPHA,STAGES.SIGMA_BRIEF].includes(p.stage))deny('SIGMA_BRIEF_NOT_AVAILABLE');
  const brief=sigmaReviewBrief({proposal:proposalLedger.get(p.proposalId),alphaAttempt:dispatchLedger.get(p.alpha.attemptId)});
  if(p.sigmaBrief){if(p.sigmaBrief.sha256!==brief.sha256)deny('RESEARCH_BRIEF_DRIFT');return {packet:p,brief};}
  append('sigma_brief',{packetId:p.packetId,sha256:brief.sha256});
  return {packet:packet(packetId),brief};
 }
 function linkSigma({packetId,attemptId,admissionReceipt,sourceProof,requestId}={}){
  uuid(requestId);const fp=digest([packetId,attemptId,admissionReceipt]);
  const previous=existingRequest(requestId,'sigma',fp);if(previous)return previous;
  const p=packet(packetId);if(!p||p.stage!==STAGES.SIGMA_BRIEF)deny('SIGMA_BRIEF_REQUIRED');
  const proposal=approved(proposalLedger.get(p.proposalId));
  const attempt=checkedAttempt(p.proposalId,attemptId,'sigma');
  if(attempt.attemptId===p.alpha.attemptId)deny('REUSED_RESEARCH_EVIDENCE');
  if(!admissionReceipt||admissionReceipt.agentId!=='sigma'||admissionReceipt.attemptId!==attemptId||admissionReceipt.alphaResponseSha256!==p.alpha.responseSha256)deny('SIGMA_DID_NOT_RECEIVE_ALPHA_REFERENCE');
  const admission=ref(admissionReceipt,p.sigmaBrief.sha256,'UNVERIFIED_SIGMA_PROMPT_REFERENCE');
  if(typeof verifyEvidence!=='function'||verifyEvidence({stage:'sigma',proposal,attempt,proof:sourceProof})!==true)deny('UNVERIFIED_SIGMA_DISPATCH_EVIDENCE');
  if(typeof verifyReviewAdmission!=='function'||verifyReviewAdmission({proposal,attempt,briefSha256:p.sigmaBrief.sha256,admissionReceipt,sourceProof})!==true)deny('UNVERIFIED_SIGMA_REVIEW_ADMISSION');
  append('sigma',{packetId,requestId,requestFingerprint:fp,sigma:{attemptId:attempt.attemptId,responseSha256:attempt.response.sha256,messageId:attempt.response.messageId,dispatchAuditId:attempt.dispatchAuditId,admission}});
  return packet(packetId);
 }
 function prepareRachel({packetId}={}){
  const p=packet(packetId);if(!p||![STAGES.SIGMA,STAGES.RACHEL_BRIEF].includes(p.stage))deny('RACHEL_BRIEF_NOT_AVAILABLE');
  const brief=rachelSynthesisBrief({proposal:proposalLedger.get(p.proposalId),alphaAttempt:dispatchLedger.get(p.alpha.attemptId),sigmaAttempt:dispatchLedger.get(p.sigma.attemptId),sigmaBriefSha256:p.sigmaBrief.sha256});
  if(p.rachelBrief){if(p.rachelBrief.sha256!==brief.sha256)deny('RESEARCH_BRIEF_DRIFT');return {packet:p,brief};}
  append('rachel_brief',{packetId,sha256:brief.sha256});
  return {packet:packet(packetId),brief};
 }
 function linkRachel({packetId,synthesisText,rachelProof,messageReceipt,requestId}={}){
  uuid(requestId);
  if(typeof synthesisText!=='string'||!synthesisText.trim()||synthesisText.length>60000)deny('INVALID_RACHEL_MESSAGE');
  const fp=digest([packetId,synthesisText,messageReceipt]);
  const previous=existingRequest(requestId,'rachel',fp);if(previous)return previous;
  const p=packet(packetId);if(!p||p.stage!==STAGES.RACHEL_BRIEF)deny('RACHEL_BRIEF_REQUIRED');
  const proposal=approved(proposalLedger.get(p.proposalId));
  const receipt=ref(messageReceipt,p.rachelBrief.sha256,'UNVERIFIED_RACHEL_INPUT');
  if(messageReceipt.agentId!=='rachel'||messageReceipt.proposalId!==p.proposalId||messageReceipt.packetId!==packetId||
     messageReceipt.responseSha256!==sha256(synthesisText))deny('INVALID_RACHEL_MESSAGE_RECEIPT');
  if(typeof authorizeRachel!=='function'||authorizeRachel({agentId:'rachel',proof:rachelProof})!==true)deny('RACHEL_SESSION_NOT_VERIFIED');
  if(typeof verifyRachelMessage!=='function'||verifyRachelMessage({proposal,packet:p,synthesisText,receipt:messageReceipt,proof:rachelProof})!==true)deny('RACHEL_MESSAGE_NOT_ATTESTED');
  append('rachel',{packetId,requestId,requestFingerprint:fp,rachel:{...receipt,responseSha256:sha256(synthesisText),text:synthesisText,evidenceType:'unverified_model_text',researchValidated:false,trading:'OFF'}});
  return packet(packetId);
 }
 function list(){return view();}
 function status(){return {format:FORMAT,packets:view().length,autoDispatch:false,trading:'OFF',researchValidated:false,liveRoutesMounted:false};}
 return Object.freeze({linkAlpha,prepareSigma,linkSigma,prepareRachel,linkRachel,get:packet,byProposal,list,status});
}
module.exports=Object.freeze({create,STAGES,FORMAT});
