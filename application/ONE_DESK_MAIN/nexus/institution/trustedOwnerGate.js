"use strict";
/**
 * Step 5F — trust boundary adapter, STAGING ONLY. Nothing is mounted or invoked
 * by server.js. No keys are imported, displayed, copied or rotated here.
 *
 * A legacy Owner bearer token is verified only by the existing governance
 * instance, which must also report a healthy, signed ledger. Successful
 * verification creates a per-process, non-serializable identity capability.
 * A model-generated JSON claim such as {attested:true} never passes this gate.
 *
 * This does NOT remediate a compromised HMAC key and MUST NOT be used for
 * privileged task dispatch until security migration and live verification.
 */
const {local}=require('./step5Readiness');
function createTrustedOwnerGate({governance,securityRemediated=false}={}){
 if(!governance||typeof governance.authenticate!=='function'||typeof governance.verify!=='function')
  throw Error('An existing governance authority with authenticate and verify is required');
 const issued=new WeakSet();
 function verifyRequest(req){
  if(!securityRemediated) return null;
  if(!local(req)) return null;
  const authorization=req?.headers?.authorization;
  if(typeof authorization!=='string'||!/^Bearer [A-Za-z0-9_-]{32,128}$/.test(authorization))return null;
  const ownerToken=authorization.slice(7);
  try{
   // Existing governance object owns the verification key and token.
   if(governance.authenticate(ownerToken)!==true)return null;
   if(governance.verify()?.healthy!==true)return null;
  }catch{return null;}
  const capability=Object.create(null);
  Object.defineProperty(capability,'subject',{value:'Owner',enumerable:true});
  Object.freeze(capability);
  issued.add(capability);
  return capability;
 }
 function authorizeProof(proof){return !!proof&&typeof proof==='object'&&issued.has(proof);}
 function authorizeExecution({ownerProof}={}){return authorizeProof(ownerProof);}
 return Object.freeze({verifyRequest,authorizeProof,authorizeExecution,enabled:securityRemediated===true,dispatchEnabled:false,trading:'OFF'});
}
module.exports=Object.freeze({createTrustedOwnerGate});
