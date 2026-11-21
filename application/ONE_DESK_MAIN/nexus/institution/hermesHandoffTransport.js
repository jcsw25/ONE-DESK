'use strict';
/**
 * LD-COLLAB-005D — internal task-channel prototype, not mounted in server.js.
 * No HTTP route, broker capabilities or automatic launch. A real connection is
 * explicitly disabled until Owner keys are rotated, signed governance is wired,
 * and a separate private task session directory has been reviewed on Windows.
 *
 * Gateway admission means only that Messenger reported prompt.submit accepted.
 * It is NOT proof of dataset retrieval or independent quant work.
 */
const crypto=require('node:crypto');
const {roster}=require('./contextBuilder');
const {sha256}=require('./researchBriefs');
const MAX_PROMPT=6000; // actual hermesMessaging.converse() input limit
const MAX_RESPONSE=60000;
const KINDS=Object.freeze({sigma:'SIGMA_INDEPENDENT_REVIEW',rachel:'RACHEL_CIO_SYNTHESIS'});
function deny(code){const error=new Error(code);error.code=code;throw error;}
function id(value,max=180){return typeof value==='string'&&value.length>0&&value.length<=max&&!/[\x00-\x1f]/.test(value);}
function profile(agentId){
 if(!Object.hasOwn(KINDS,agentId))deny('HANDOFF_AGENT_NOT_ALLOWED');
 const matches=roster.filter(a=>a.agentId===agentId&&a.chatAvailable===true);
 if(matches.length!==1||!id(matches[0].name,90))deny('HANDOFF_PROFILE_NOT_UNIQUE');
 return matches[0].name;
}
function verifyOrder({agentId,brief,proposalId,packetId,attemptId,alphaResponseSha256}={}){
 const profileName=profile(agentId);
 if(!id(proposalId,110)||!/^LD-CR-[a-zA-Z0-9-]{10,90}$/.test(proposalId)||!id(packetId,110)||!/^LD-RP-[a-zA-Z0-9-]{10,90}$/.test(packetId))deny('INVALID_HANDOFF_TARGET');
 if(agentId==='sigma'&&(!id(attemptId,110)||!/^LD-CD-[a-zA-Z0-9-]{10,90}$/.test(attemptId)))deny('SIGMA_DISPATCH_ID_REQUIRED');
 if(agentId==='rachel'&&attemptId!==undefined)deny('RACHEL_IS_NOT_A_WORKER');
 if(agentId==='sigma'&&!/^[a-f0-9]{64}$/.test(alphaResponseSha256||''))deny('ALPHA_DIGEST_REQUIRED');
 if(!brief||brief.kind!==KINDS[agentId]||brief.trading!=='OFF'||typeof brief.prompt!=='string'||
    !/^[a-f0-9]{64}$/.test(brief.sha256||'')||sha256(brief.prompt)!==brief.sha256)deny('HANDOFF_BRIEF_DIGEST_MISMATCH');
 // Never silently truncate or slice the Step 4 evidence to fit a conversational API.
 if(brief.prompt.length>MAX_PROMPT)deny('HANDOFF_EXCEEDS_HERMES_PROMPT_LIMIT');
 if(!brief.prompt.includes('BEGIN_UNTRUSTED_RESEARCH_JSON')||!brief.prompt.includes('END_UNTRUSTED_RESEARCH_JSON'))deny('HANDOFF_NOT_EVIDENCE_BOUND');
 return Object.freeze({agentId,profileName,brief,proposalId,packetId,attemptId,alphaResponseSha256});
}
function createHandoffTransport({enabled=false,converse,appendSignedAdmission,storageDirectory}={}){
 if(enabled&&[converse,appendSignedAdmission].some(fn=>typeof fn!=='function'))throw Error('Explicit private Hermes adapter and signed admission required');
 if(enabled&&(!id(storageDirectory,3000)))throw Error('A separate private task-session directory is required');
 let busy=false;
 async function deliver(order,{onAdmitted=()=>{},signal}={}){
  if(!enabled)deny('HANDOFF_TRANSPORT_DISABLED');
  const target=verifyOrder(order);
  if(typeof onAdmitted!=='function')deny('INVALID_ADMISSION_CALLBACK');
  if(busy)deny('HANDOFF_TRANSPORT_BUSY');
  busy=true;
  let accepted=false,done=null,callbackError=null,receipt=null;
  const handle=evt=>{
   if(callbackError)return;
   try{
    if(!evt||typeof evt!=='object')return;
    if(evt.type==='start'){
     if(accepted||done)deny('DUPLICATE_HANDOFF_ADMISSION');
     accepted=true;
     // Receipt is written by deterministic, trusted server code, never by the LLM.
     const signed=appendSignedAdmission({kind:'collaboration_hermes_handoff_admitted',actor:'LunaDesk',agentId:target.agentId,
       proposalId:target.proposalId,packetId:target.packetId,attemptId:target.attemptId||null,
       inputSha256:target.brief.sha256,alphaResponseSha256:target.alphaResponseSha256||null,
       scope:'research_only',trading:'OFF'});
     if(!signed||!id(signed.id,180))deny('SIGNED_HANDOFF_ADMISSION_UNAVAILABLE');
     receipt=Object.freeze({agentId:target.agentId,proposalId:target.proposalId,packetId:target.packetId,
       attemptId:target.attemptId,inputSha256:target.brief.sha256,alphaResponseSha256:target.alphaResponseSha256,
       auditId:signed.id,messageId:signed.id}); // local signed admission ID, not a Hermes message ID
     onAdmitted(receipt);
    }else if(evt.type==='done'){
     if(!accepted||done)deny('UNVERIFIED_HANDOFF_COMPLETION');
     const msg=evt.message;
     if(!msg||msg.status!=='complete'||!id(msg.id,180)||typeof msg.content!=='string'||!msg.content.trim()||msg.content.length>MAX_RESPONSE)deny('INVALID_HANDOFF_RESPONSE');
     done=Object.freeze({messageId:msg.id,responseText:msg.content,responseSha256:sha256(msg.content)});
    }else if(evt.type==='error')deny('HERMES_HANDOFF_ERROR');
   }catch(e){callbackError=e;}
  };
  try{
   await converse(target.profileName,target.brief.prompt,[],handle,{storageDirectory,signal});
   if(callbackError)throw callbackError;
   if(!accepted||!receipt)deny('HANDOFF_NOT_ADMITTED');
   if(!done)deny('HANDOFF_NO_COMPLETED_RESPONSE');
   return Object.freeze({...done,admissionReceipt:receipt,agentId:target.agentId,profileName:target.profileName,
     gatewayAdmitted:true,evidenceType:'hermes_messenger_model_response',verification:'unverified_model_text',
     researchValidated:false,trading:'OFF'});
  }finally{busy=false;}
 }
 return Object.freeze({deliver,enabled,status:()=>({enabled,boundedPromptChars:MAX_PROMPT,trading:'OFF',researchValidated:false,
  independentToolExecution:false,internalSessionDirectory:enabled?'separate_private_store':'not_configured'})});
}
module.exports=Object.freeze({createHandoffTransport,verifyOrder,MAX_PROMPT});
