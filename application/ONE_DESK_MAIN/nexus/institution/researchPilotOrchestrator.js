'use strict';
/**
 * LD-COLLAB-005D — gated, one-shot, sequential research orchestration prototype.
 * NOT wired into the live server, no HTTP route, no scheduler, trading OFF.
 *
 * Injected trusted functions must authenticate Owner, verify signed approvals,
 * record signed admission events, and attest the captured Hermes source data.
 * Offline tests inject explicit fakes, NOT real Windows credentials.
 *
 * A partially executed proposal is never automatically retried. Investigation
 * by the Owner is necessary after any failure, crash or uncertain outcome.
 */
const {STATES}=require('./collaborationLedger');
const {STATE}=require('./dispatchLedger');
const {sha256}=require('./researchBriefs');
function deny(code){const e=Error(code);e.code=code;throw e;}
function requestKey(value){if(typeof value!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{15,60}$/.test(value))deny('INVALID_RUN_REQUEST');return value;}
function createPilot({enabled=false,proposals,dispatches,handoffs,alphaDispatcher,handoffTransport,
 authorizeOwner,verifyApprovedProposal,appendSignedIntent,sourceProofFor, rachelProofFor}={}){
 if(enabled){
  const methods=[proposals?.get,dispatches?.reserve,dispatches?.markAdmitted,dispatches?.capture,
   dispatches?.fail,dispatches?.byTarget,handoffs?.linkAlpha,handoffs?.prepareSigma,
   handoffs?.linkSigma,handoffs?.prepareRachel,handoffs?.linkRachel,handoffs?.byProposal,
   alphaDispatcher?.deliver,handoffTransport?.deliver,
   authorizeOwner,verifyApprovedProposal,appendSignedIntent,sourceProofFor,rachelProofFor];
  if(methods.some(m=>typeof m!=='function')||handoffTransport.enabled!==true)throw Error('All trusted proposal, journal, Hermes and attestation adapters required');
 }
 let busy=false;
 async function run({proposalId,ownerProof,requestId,signal}={}){
  if(!enabled)deny('AUTOMATED_RESEARCH_NOT_ACTIVATED');
  const key=requestKey(requestId);
  if(typeof proposalId!=='string'||!/^LD-CR-[a-zA-Z0-9-]{10,90}$/.test(proposalId))deny('INVALID_PROPOSAL_ID');
  if(busy)deny('RESEARCH_PILOT_BUSY');
  const proposal=proposals.get(proposalId);
  if(!proposal||proposal.status!==STATES.APPROVED||proposal.executionAuthorised!==false||
     proposal.proposedBy!=='rachel'||!proposal.auditId||!proposal.ownerDisposition?.auditId)deny('APPROVED_RESEARCH_PROPOSAL_REQUIRED');
  if(authorizeOwner({ownerProof,proposalId,action:'start_controlled_research'})!==true)deny('OWNER_AUTH_REQUIRED');
  if(verifyApprovedProposal({proposal,ownerProof})!==true)deny('SIGNED_APPROVAL_NOT_VERIFIED');
  if(handoffs.byProposal(proposalId)||dispatches.byTarget(proposalId,'alpha')||dispatches.byTarget(proposalId,'sigma'))deny('PREVIOUS_RESEARCH_ATTEMPT_REQUIRES_OWNER_RECONCILIATION');
  busy=true;
  try{
   // Explicit Owner-triggered controlled research start, never a background loop.
   const startAudit=appendSignedIntent({kind:'collaboration_pilot_start',actor:'Owner',proposalId,requestId:key,scope:'research_only',trading:'OFF'});
   if(!startAudit||typeof startAudit.id!=='string'||!startAudit.id)deny('SIGNED_PILOT_START_UNAVAILABLE');
   const alpha=await alphaDispatcher.deliver({proposalId,agentId:'alpha',ownerProof,requestId:key+'-alpha',signal});
   if(!alpha?.attempt||alpha.attempt.state!==STATE.CAPTURED||alpha.attempt.agentId!=='alpha')deny('ALPHA_CAPTURE_REQUIRED');
   const proofA=sourceProofFor({stage:'alpha',attempt:alpha.attempt,proposal});
   const packet=handoffs.linkAlpha({proposalId,attemptId:alpha.attempt.attemptId,sourceProof:proofA,requestId:key+'-link-alpha'});
   const {brief:sigmaBrief}=handoffs.prepareSigma({packetId:packet.packetId});
   const signedSigma=appendSignedIntent({kind:'collaboration_sigma_dispatch_intent',actor:'Owner',proposalId,packetId:packet.packetId,
     inputSha256:sigmaBrief.sha256,alphaResponseSha256:alpha.attempt.response.sha256,requestId:key+'-sigma',scope:'research_only',trading:'OFF'});
   if(!signedSigma||typeof signedSigma.id!=='string'||!signedSigma.id)deny('SIGMA_DISPATCH_INTENT_UNAVAILABLE');
   const reserved=dispatches.reserve({proposalId,agentId:'sigma',profileName:'Sigma',requestId:key+'-sigma',
     approvalAuditId:proposal.ownerDisposition.auditId,dispatchAuditId:signedSigma.id});
   if(reserved.reused)deny('SIGMA_ALREADY_REQUESTED');
   const attemptId=reserved.attempt.attemptId;
   let enteredTransport=false, admitted=false,delivery;
   try{
    enteredTransport=true;
    delivery=await handoffTransport.deliver({agentId:'sigma',proposalId,packetId:packet.packetId,
      attemptId,alphaResponseSha256:alpha.attempt.response.sha256,brief:sigmaBrief},{signal,onAdmitted:admission=>{
       if(admission.attemptId!==attemptId||admission.inputSha256!==sigmaBrief.sha256)deny('SIGMA_UNEXPECTED_ADMISSION');
       admitted=true;dispatches.markAdmitted(attemptId,{profileName:'Sigma',receiptType:'hermes_prompt_admitted'});
      }});
    if(!admitted||delivery.agentId!=='sigma'||delivery.verification!=='unverified_model_text'||delivery.trading!=='OFF')deny('INVALID_SIGMA_COMPLETION');
    const completed=dispatches.capture(attemptId,{responseText:delivery.responseText,responseSha256:delivery.responseSha256,
      messageId:delivery.messageId,evidenceType:delivery.evidenceType,verification:delivery.verification});
    if(completed.state!==STATE.CAPTURED)deny('SIGMA_RESPONSE_NOT_CAPTURED');
   }catch(error){
    try{dispatches.fail(attemptId,{code:error.code||'HERMES_DELIVERY_FAILED',admitted:enteredTransport||admitted});}catch{}
    throw error;
   }
   const sigma=dispatches.get(attemptId);
   const proofS=sourceProofFor({stage:'sigma',attempt:sigma,proposal});
   const updated=handoffs.linkSigma({packetId:packet.packetId,attemptId,sourceProof:proofS,
     admissionReceipt:delivery.admissionReceipt,requestId:key+'-link-sigma'});
   const {brief:rachelBrief}=handoffs.prepareRachel({packetId:updated.packetId});
   const signedRachel=appendSignedIntent({kind:'collaboration_rachel_synthesis_intent',actor:'Owner',proposalId,packetId:updated.packetId,
     inputSha256:rachelBrief.sha256,requestId:key+'-rachel',scope:'research_only',trading:'OFF'});
   if(!signedRachel?.id)deny('RACHEL_SYNTHESIS_INTENT_UNAVAILABLE');
   // Rachel is a final model synthesis, never an authorised research worker.
   // If this call fails after admission the existing stage remains RACHEL_BRIEF;
   // a new run is refused; no automatic replay is possible.
   const final=await handoffTransport.deliver({agentId:'rachel',proposalId,packetId:updated.packetId,brief:rachelBrief},{signal});
   if(final.agentId!=='rachel'||final.verification!=='unverified_model_text'||final.trading!=='OFF')deny('RACHEL_SYNTHESIS_INVALID');
   const signedText=final.admissionReceipt;
   const completion=handoffs.linkRachel({packetId:updated.packetId,synthesisText:final.responseText,
      rachelProof:rachelProofFor({proposal,receipt:signedText}),messageReceipt:{...signedText,responseSha256:sha256(final.responseText)},requestId:key+'-link-rachel'});
   return Object.freeze({proposalId,packetId:completion.packetId,stage:completion.stage,
      alphaResponseSha256:alpha.attempt.response.sha256,sigmaResponseSha256:sigma.response.sha256,
      rachelResponseSha256:sha256(final.responseText),researchValidated:false,modelOnly:true,trading:'OFF'});
  }finally{busy=false;}
 }
 return Object.freeze({run,enabled,status:()=>({enabled,trading:'OFF',noAutomaticRetry:true,independentResearchValidated:false,liveRoutesMounted:false})});
}
module.exports=Object.freeze({createPilot});
