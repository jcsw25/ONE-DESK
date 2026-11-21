'use strict';
/**
 * LD-COLLAB-003 — Owner-gated Step 3 development dispatch service.
 * No Express route is mounted here. No live dispatch is enabled by default.
 * Approval in Step 2 alone does not authorize execution: signed Owner origin,
 * signed-approval verification, and separate dispatch intent are mandatory.
 * Model answers are recorded as MODEL TEXT, not executed research or verified
 * datasets/backtests. No automatic retry after any attempted dispatch.
 */
const crypto=require('node:crypto');
const {STATES}=require('./collaborationLedger');
const {resolveWorker}=require('./hermesResearchTransport');
function deny(code){const e=Error(code);e.code=code;throw e;}
const idempotency=id=>typeof id==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{15,95}$/.test(id);
function createDispatcher({enabled=false,proposalLedger,dispatchLedger,transport,authorizeOwner,verifyApprovedProposal,appendSignedIntent}={}){
 if(enabled&&(!proposalLedger||typeof proposalLedger.get!=='function'||!dispatchLedger||typeof dispatchLedger.reserve!=='function'||!transport||typeof transport.deliver!=='function'||[authorizeOwner,verifyApprovedProposal,appendSignedIntent].some(x=>typeof x!=='function')))throw Error('Trusted Step 3 adapters must be provided before enabling dispatch');
 const inFlight=new Set();
 async function deliver({proposalId,agentId,ownerProof,requestId,signal}={}){
  if(!enabled)deny('DISPATCH_NOT_ACTIVATED');
  if(!idempotency(requestId))deny('INVALID_IDEMPOTENCY_KEY');
  const worker=resolveWorker(agentId);
  if(typeof proposalId!=='string'||!/^LD-CR-[a-zA-Z0-9-]{10,90}$/.test(proposalId))deny('INVALID_PROPOSAL_ID');
  if(authorizeOwner({ownerProof,action:'dispatch_research',proposalId,agentId})!==true)deny('OWNER_DISPATCH_AUTH_REQUIRED');
  const proposal=proposalLedger.get(proposalId);
  if(!proposal||proposal.status!==STATES.APPROVED||proposal.executionAuthorised!==false||proposal.proposedBy!=='rachel')deny('UNAPPROVED_RESEARCH_CHARTER');
  if(typeof proposal.ownerDisposition?.auditId!=='string'||!proposal.ownerDisposition.auditId||typeof proposal.auditId!=='string'||!proposal.auditId)deny('MISSING_SIGNED_APPROVAL');
  if(verifyApprovedProposal({proposal,ownerProof})!==true)deny('SIGNED_APPROVAL_NOT_VERIFIED');
  const work=proposal.workstreams?.find(x=>x.agentId===agentId);
  if(!work||proposal.workstreams.length!==2||new Set(proposal.workstreams.map(x=>x.agentId)).size!==2)deny('INVALID_APPROVED_WORKSTREAM');
  const before=dispatchLedger.byRequestId(requestId);
  if(before){if(before.proposalId!==proposalId||before.agentId!==agentId)deny('IDEMPOTENCY_CONFLICT');return {attempt:before,reused:true};}
  if(dispatchLedger.byTarget(proposalId,agentId))deny('WORKER_ALREADY_DISPATCHED_OR_UNCERTAIN');
  if(inFlight.has(agentId))deny('WORKER_BUSY');
  inFlight.add(agentId);
  let attemptId=null,accepted=false,transportInvoked=false;
  try{
   // This must be a real signed governance event. It may not be replaced by
   // a self-generated checksum or a model statement about authorization.
   const signed=appendSignedIntent({kind:'collaboration_dispatch_intent',actor:'Owner',proposalId,agentId,requestId,approvalAuditId:proposal.ownerDisposition.auditId,executionScope:'research_only',trading:'OFF'});
   if(!signed||typeof signed.id!=='string'||!signed.id)deny('SIGNED_DISPATCH_AUDIT_UNAVAILABLE');
   const reserved=dispatchLedger.reserve({proposalId,agentId,profileName:worker.name,requestId,approvalAuditId:proposal.ownerDisposition.auditId,dispatchAuditId:signed.id});
   if(reserved.reused)return {attempt:reserved.attempt,reused:true};
   attemptId=reserved.attempt.attemptId;
   const order={
    proposalId,taskId:attemptId,agentId,question:proposal.question,
    objective:work.objective,acceptance:work.acceptance,
    approvalAuditId:proposal.ownerDisposition.auditId
   };
   transportInvoked=true;
   const receipt=await transport.deliver({task:order,signal,onAdmitted:(r)=>{
    if(r?.agentId!==agentId||r?.profileName!==worker.name||r?.receiptType!=='hermes_prompt_admitted')deny('UNEXPECTED_GATEWAY_ADMISSION');
    accepted=true;
    dispatchLedger.markAdmitted(attemptId,r);
   }});
   if(!accepted||receipt?.agentId!==agentId||receipt?.profileName!==worker.name||receipt?.gatewayAdmitted!==true||receipt?.researchValidated!==false||receipt?.trading!=='OFF')deny('INVALID_WORKER_RECEIPT');
   const captured=dispatchLedger.capture(attemptId,receipt);
   return {attempt:captured,reused:false};
  }catch(e){
   if(attemptId){
    // If a prompt was admitted (or the transport may have sent it before
    // failing), the outcome is uncertain; never silently retry that job.
    try{dispatchLedger.fail(attemptId,{code:typeof e.code==='string'?e.code:'DELIVERY_ERROR',admitted:transportInvoked||accepted});}
    catch{} // Preserve the original error and journal; fail closed.
   }
   throw e;
  }finally{inFlight.delete(agentId);}
 }
 function status(){return Object.freeze({enabled,dispatchEnabled:enabled,trading:'OFF',autoRetry:false,allowedWorkers:['alpha','sigma'],ownerAuthorizedOnly:true});}
 return Object.freeze({deliver,status});
}
module.exports={createDispatcher};
