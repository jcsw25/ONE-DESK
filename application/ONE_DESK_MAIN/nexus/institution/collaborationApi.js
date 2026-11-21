'use strict';
/**
 * LD-COLLAB-001 v1.4 Step 2 — fail-closed DEVELOPMENT API adapter.
 * Not mounted in server.js; live enablement must follow Owner credential rotation,
 * approved Hermes identity attestation, signed governance integration, and tests.
 * No task dispatch, worker execution, broker access, or trading capability.
 */
const crypto = require('node:crypto');
const {STATES} = require('./collaborationLedger');
const PREFIX='/api/institution/collaboration';
const LOOPBACK=new Set(['localhost','127.0.0.1','[::1]']);
const ADDRS=new Set(['127.0.0.1','::1','::ffff:127.0.0.1']);
function fail(code,status=403){const error=Error(code);error.code=code;error.httpStatus=status;throw error;}
function secureLocal(req,write=false){
 const headers=req.headers||{};
 if(!ADDRS.has(req.socket?.remoteAddress)||!LOOPBACK.has(req.hostname))fail('LOCAL_ONLY');
 if(headers['x-forwarded-host']||headers['x-forwarded-proto'])fail('UNTRUSTED_PROXY_HEADERS');
 if(!/^((localhost|127\.0\.0\.1)(:\d+)?|(\[::1\])(:\d+)?)$/.test(headers.host||''))fail('INVALID_HOST');
 const expected=`${req.protocol||'http'}://${headers.host}`;
 if(headers.origin&&headers.origin!==expected)fail('CROSS_ORIGIN');
 if(write && headers.origin!==expected)fail('ORIGIN_REQUIRED');
 if(write && !/^application\/json(?:\s*;|$)/i.test(headers['content-type']||''))fail('JSON_REQUIRED',415);
 if(write && typeof headers['idempotency-key']!=='string')fail('IDEMPOTENCY_KEY_REQUIRED',400);
}
function body(req,allowed){
 const input=req.body;
 if(!input||typeof input!=='object'||Array.isArray(input))fail('INVALID_BODY',400);
 if(Object.keys(input).some(x=>!allowed.includes(x)))fail('UNEXPECTED_BODY_FIELD',400);
 if(JSON.stringify(input).length>12000)fail('BODY_TOO_LARGE',413);
 return input;
}
function validateCharter(input){
 if(typeof input.question!=='string'||!input.question.trim()||input.question.length>1200||typeof input.rationale!=='string'||!input.rationale.trim()||input.rationale.length>1600)fail('INVALID_RESEARCH_CHARTER',400);
 const streams=input.workstreams;
 if(!Array.isArray(streams)||streams.length!==2||new Set(streams.map(s=>s?.agentId)).size!==2||!['alpha','sigma'].every(id=>streams.some(s=>s?.agentId===id)))fail('INVALID_WORKSTREAMS',400);
 for(const stream of streams){
  if(!stream||typeof stream!=='object'||Array.isArray(stream)||Object.keys(stream).some(k=>!['agentId','objective','acceptance'].includes(k))||typeof stream.objective!=='string'||!stream.objective.trim()||stream.objective.length>1200||typeof stream.acceptance!=='string'||!stream.acceptance.trim()||stream.acceptance.length>1600)fail('INVALID_WORKSTREAMS',400);
 }
}
function idem(req){
 const value=req.headers['idempotency-key'];
 if(!/^[A-Za-z0-9][A-Za-z0-9_-]{15,95}$/.test(value||''))fail('INVALID_IDEMPOTENCY_KEY',400);
 return value;
}
function proof(value){
 if(!value||typeof value!=='object'||Array.isArray(value))fail('AUTHENTICATION_REQUIRED',401);
 return value;
}
function answer(res,status,payload){res.setHeader('Cache-Control','no-store');return res.status(status).json(payload);}
function createApi({ledger,enabled=false,authenticateOwnerRequest,resolveAgentPrincipal,verifyCsrfRequest,appendSignedIntent}={}){
 if(!ledger||typeof ledger.propose!=='function'||typeof ledger.decide!=='function')throw Error('A proposal ledger is required');
 if(enabled&&[authenticateOwnerRequest,resolveAgentPrincipal,verifyCsrfRequest,appendSignedIntent].some(x=>typeof x!=='function'))throw Error('All trusted auth, CSRF and signed-audit adapters are required to enable collaboration routes');
 function checks(req,write){
  secureLocal(req,write);
  if(!enabled)fail('COLLABORATION_NOT_ACTIVATED',503);
  if(write&&verifyCsrfRequest(req)!==true)fail('CSRF_DENIED');
 }
 function owner(req){return proof(authenticateOwnerRequest(req));}
 function agent(req){
  const principal=proof(resolveAgentPrincipal(req));
  if(principal.identityNamespace!=='institution-v1.3'||principal.agentId!=='rachel'||principal.attested!==true||typeof principal.sessionId!=='string'||!principal.sessionId)fail('UNVERIFIED_RACHEL_SESSION');
  return principal;
 }
 function audited(action,actor,payload,operationId){
  // This callback must write to Luna Desk's signed governance ledger. A standalone
  // proposal hash chain alone is not sufficient to satisfy institutional provenance.
  const receipt=appendSignedIntent({kind:'collaboration_'+action+'_intent',actor,operationId,digest:crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex'),executionAuthorised:false});
  if(!receipt||typeof receipt.id!=='string'||!receipt.id)fail('SIGNED_AUDIT_UNAVAILABLE',503);
  return receipt.id;
 }
 const wrap=(handler)=>(req,res)=>{
  try{return handler(req,res);}catch(error){
   const status=Number.isInteger(error.httpStatus)?error.httpStatus:(error.code==='COLLAB_VALIDATION'||error.code==='IDENTITY_DENIED'?400:error.code==='COLLAB_FORBIDDEN'?403:503);
   // Never return exception text, stack, authentication headers or credentials.
   const code=/^[A-Z][A-Z0-9_]{2,}$/.test(error.code||'')?error.code:'COLLABORATION_UNAVAILABLE';
   return answer(res,status,{error:code,dispatchEnabled:false,trading:'OFF'});
  }
 };
 const status=wrap((req,res)=>{secureLocal(req);if(!enabled)return answer(res,200,{enabled:false,reason:'DEVELOPMENT_ONLY',dispatchEnabled:false,trading:'OFF'});owner(req);return answer(res,200,{enabled:true,...ledger.status(),dispatchEnabled:false,trading:'OFF'});});
 const list=wrap((req,res)=>{checks(req,false);owner(req);return answer(res,200,{proposals:ledger.list(),dispatchEnabled:false});});
 const propose=wrap((req,res)=>{
  checks(req,true);const caller=agent(req),requestId=idem(req);
  const input=body(req,['question','rationale','workstreams']);
  validateCharter(input);
  const payload={by:'rachel',proposerProof:caller,question:input.question,rationale:input.rationale,workstreams:input.workstreams,requestId};
  // Ledger performs the actual charter validation; callbacks in ledger also
  // revalidate caller proof. Do not trust an agentId supplied in request body.
  const existing=ledger.findByRequestId(requestId);
  if(existing)return answer(res,200,{proposal:ledger.propose(payload),dispatchEnabled:false});
  const auditId=audited('proposed','rachel',input,requestId);
  const proposal=ledger.propose({...payload,auditId});
  return answer(res,201,{proposal,dispatchEnabled:false});
 });
 const decide=wrap((req,res)=>{
  checks(req,true);const caller=owner(req),requestId=idem(req);
  const input=body(req,['decision','reason']);
  if(!['approved','rejected'].includes(input.decision)||typeof input.reason!=='string'||!input.reason.trim()||input.reason.length>1200)fail('INVALID_OWNER_DECISION',400);
  const proposalId=req.params?.id;
  if(typeof proposalId!=='string'||!/^LD-CR-[a-zA-Z0-9-]{10,90}$/.test(proposalId))fail('INVALID_PROPOSAL_ID',400);
  const candidate=ledger.get(proposalId);
  if(!candidate)fail('PROPOSAL_NOT_FOUND',404);
  const payload={id:proposalId,decision:input.decision,reason:input.reason,ownerProof:caller,requestId};
  const existing=ledger.findDispositionByRequestId(requestId);
  if(existing)return answer(res,200,{proposal:ledger.decide(payload),dispatchEnabled:false});
  const auditId=audited('owner_disposition','Owner',{id:proposalId,decision:input.decision,reason:input.reason},requestId);
  const updated=ledger.decide({...payload,auditId});
  return answer(res,200,{proposal:updated,dispatchEnabled:false});
 });
 function attach(app){
  if(!app||typeof app.get!=='function'||typeof app.post!=='function')throw Error('Express-style app required');
  app.get(PREFIX+'/status',status);
  app.get(PREFIX+'/proposals',list);
  app.post(PREFIX+'/proposals',propose);
  app.post(PREFIX+'/proposals/:id/decision',decide);
  return Object.freeze({enabled,dispatchEnabled:false,trading:'OFF'});
 }
 return Object.freeze({status,list,propose,decide,attach,enabled});
}
module.exports={createApi,PREFIX};
