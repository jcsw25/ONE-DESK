'use strict';
/**
 * LD-COLLAB-001 draft-stage ledger. NOT a production task/agent dispatcher.
 * This is a deliberately isolated Node module that stores proposed research
 * assignments and an authenticated Owner disposition. Nothing here contacts
 * Hermes, grants an agent tools, or claims to deliver or complete research.
 *
 * Persistent SHA-256 chain detects accidental corruption and naive edits; it
 * is NOT a cryptographic Owner signature or a substitute for governed storage.
 * On deployment, integrate with Luna Desk's real owner-authenticated and signed
 * governance APIs after the 14->29 identity migration has been reviewed.
 */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const identityBridge=require('./taskIdentityBridge');
const {write}=require('../persistJSON');

const FORMAT='ld-collaboration-proposal-ledger-v1';
const STATES=Object.freeze({PENDING:'pending_owner_approval',APPROVED:'approved_not_dispatched',REJECTED:'rejected'});
const WORKER_IDS=identityBridge.PILOT_WORKERS;
const sha256=s=>crypto.createHash('sha256').update(s).digest('hex');
function requestIdField(id){if(id===undefined)return undefined;if(typeof id!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{15,95}$/.test(id))invalid('Invalid idempotency request ID');return id;}
const proposalFingerprint=p=>sha256(JSON.stringify([p.question,p.rationale,p.workstreams]));
const decisionFingerprint=p=>sha256(JSON.stringify([p.id,p.decision,p.reason]));
function invalid(message){const e=new Error(message);e.code='COLLAB_VALIDATION';throw e;}
function textField(value,label,max=1000){
 if(typeof value!=='string'||!value.trim()||value.length>max)invalid(`${label} is required and must be at most ${max} characters`);
 return value.trim();
}
function validateWorkerIds(ids){
 try{identityBridge.assertPilotWorkstreams(ids);}catch(e){invalid(e.message);}
}
function validateRoster(){
 identityBridge.pilotProposer('rachel');
 for(const id of WORKER_IDS)identityBridge.pilotWorker(id);
}
function create({directory,authorizeOwner,authorizeProposer,now=()=>Date.now(),makeId=()=>crypto.randomUUID()}={}){
 if(typeof directory!=='string'||!directory)throw Error('A private data directory is required');
 validateRoster();
 // Explicit injection; unconfigured instances cannot approve work.
 if(authorizeOwner!==undefined&&typeof authorizeOwner!=='function')throw Error('authorizeOwner must be a function');
 if(authorizeProposer!==undefined&&typeof authorizeProposer!=='function')throw Error('authorizeProposer must be a function');
 const file=path.join(directory,'collaboration-proposals-v1.json');
 let events=[];
 if(fs.existsSync(file)){
  const saved=JSON.parse(fs.readFileSync(file,'utf8'));
  if(saved?.format!==FORMAT||!Array.isArray(saved.events))throw Error('Collaboration ledger format invalid; original preserved');
  let previous='GENESIS';
  for(let i=0;i<saved.events.length;i++){
   const row=saved.events[i];
   if(!row||row.seq!==i+1||row.previous!==previous||!['proposed','owner_disposition'].includes(row.type)||typeof row.at!=='number'||typeof row.actor!=='string'||typeof row.payload!=='object')throw Error('Collaboration ledger integrity failure; original preserved');
   const digest=sha256(JSON.stringify([row.seq,row.type,row.at,row.actor,row.payload,row.previous]));
   if(row.digest!==digest)throw Error('Collaboration ledger digest mismatch; original preserved');
   previous=digest;
  }
  events=saved.events;
 }
 function view(){
  const byId=new Map();
  for(const event of events){
   if(event.type==='proposed'){
    if(byId.has(event.payload.id))throw Error('Duplicate proposal id in ledger');
    byId.set(event.payload.id,{...event.payload,status:STATES.PENDING,createdAt:event.at,updatedAt:event.at});
   } else {
    const proposal=byId.get(event.payload.proposalId);
    if(!proposal||proposal.status!==STATES.PENDING||!['approved','rejected'].includes(event.payload.decision))throw Error('Invalid Owner disposition in ledger; original preserved');
    proposal.status=event.payload.decision==='approved'?STATES.APPROVED:STATES.REJECTED;
    proposal.ownerDisposition={decision:event.payload.decision,reason:event.payload.reason,at:event.at,requestId:event.payload.requestId||null,requestFingerprint:event.payload.requestFingerprint||null,auditId:event.payload.auditId||null};
    proposal.updatedAt=event.at;
   }
  }
  return [...byId.values()];
 }
 // Validate existing event ordering on startup, not only hashes.
 view();
 function append(type,actor,payload){
  const seq=events.length+1,previous=events.length?events.at(-1).digest:'GENESIS',at=now();
  const detached=JSON.parse(JSON.stringify(payload));
  const row={seq,type,at,actor,payload:detached,previous,digest:sha256(JSON.stringify([seq,type,at,actor,detached,previous]))};
  const next=[...events,row];
  fs.mkdirSync(directory,{recursive:true});
  // Atomic replacement of a private file: fail rather than fabricate success.
  write(file,{format:FORMAT,events:next});
  events=next;
 }
 function propose({by,proposerProof,question,rationale,workstreams,requestId,auditId}={}){
  if(by!=='rachel')invalid('Only the approved CIO pilot seat may propose a collaboration charter');
 // The identity bridge resolves the registered v1.3 seat, never a legacy name.
 identityBridge.pilotProposer(by);
  if(typeof authorizeProposer!=='function'||authorizeProposer({agentId:'rachel',proof:proposerProof})!==true){const e=new Error('Verified Rachel identity unavailable');e.code='COLLAB_FORBIDDEN';throw e;}
  const q=textField(question,'Investment question',1200),r=textField(rationale,'Research rationale',1600);
  if(!Array.isArray(workstreams)||workstreams.length!==2)invalid('Two proposed workstreams are required');
  const ids=workstreams.map(x=>x?.agentId);
  validateWorkerIds(ids);
  const sanitized=workstreams.map(x=>({
   agentId:x.agentId,
   objective:textField(x.objective,'Workstream objective',1200),
   acceptance:textField(x.acceptance,'Workstream acceptance criteria',1600)
  }));
  const idem=requestIdField(requestId),fingerprint=proposalFingerprint({question:q,rationale:r,workstreams:sanitized});
  if(idem){const previous=findByRequestId(idem);if(previous){if(previous.requestFingerprint!==fingerprint)invalid('Idempotency key was reused for a different proposal');return previous;}}
  const id=`LD-CR-${makeId()}`;
  if(typeof id!=='string'||id.length>150||view().some(p=>p.id===id))throw Error('Invalid or duplicate proposal id');
  const payload={id,proposedBy:'rachel',question:q,rationale:r,workstreams:sanitized,executionAuthorised:false,requestId:idem||null,requestFingerprint:idem?fingerprint:null,auditId:auditId||null};
  append('proposed','rachel',payload);
  return get(id);
 }
 function decide({id,decision,reason,ownerProof,requestId,auditId}={}){
  // Do not allow a user prompt or an agent's statement to stand in for Owner authentication.
  if(typeof authorizeOwner!=='function'||authorizeOwner(ownerProof)!==true){const e=new Error('Verified Owner authorization unavailable');e.code='COLLAB_FORBIDDEN';throw e;}
  if(!['approved','rejected'].includes(decision))invalid('Owner decision must be approved or rejected');
  const r=textField(reason,'Owner reason',1200),idem=requestIdField(requestId),fingerprint=decisionFingerprint({id,decision,reason:r});
  if(idem){const prior=findDispositionByRequestId(idem);if(prior){if(prior.id!==id||prior.ownerDisposition?.requestFingerprint!==fingerprint)invalid('Idempotency key was reused for a different decision');return prior;}}
  const proposal=get(id);
  if(!proposal)invalid('Unknown proposal');
  if(proposal.status!==STATES.PENDING)invalid('This proposal has already received an Owner decision');
  append('owner_disposition','Owner',{proposalId:id,decision,reason:r,requestId:idem||null,requestFingerprint:idem?fingerprint:null,auditId:auditId||null});
  return get(id);
 }
 function get(id){return view().find(p=>p.id===id)||null;}
 function list(){return view();}
 function findByRequestId(id){return view().find(p=>p.requestId&&p.requestId===id)||null;}
 function findDispositionByRequestId(id){return view().find(p=>p.ownerDisposition?.requestId&&p.ownerDisposition.requestId===id)||null;}
 function status(){return {format:FORMAT,proposals:events.filter(e=>e.type==='proposed').length,events:events.length,dispatchEnabled:false,executionEnabled:false,trading:'OFF',agentScope:['rachel',...WORKER_IDS]};}
 return Object.freeze({propose,decide,get,list,findByRequestId,findDispositionByRequestId,status});
}
module.exports={create,STATES};
