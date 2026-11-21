'use strict';
/**
 * LD-COLLAB-005 — safe read-only integration preflight.
 * This endpoint neither accepts tasks nor authenticates an agent. Its purpose
 * is to prove that the deployed runtime can load both roster namespaces and
 * discover its deployment limits WITHOUT touching private data or secrets.
 *
 * Not a permission gate or a shortcut for activating Steps 2–4. No requests
 * from this module reach Hermes, read credentials or modify the task queue.
 */
const {roster,version,digest}=require('./contextBuilder');
const legacy=require('../boardProfiles');
const {PILOT_WORKERS}=require('./taskIdentityBridge');
const ADDRS=new Set(['127.0.0.1','::1','::ffff:127.0.0.1']);
const HOSTS=/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/;
const OFF=Object.freeze({trading:'OFF',liveDispatch:false,ownerApprovalWriteEnabled:false,agentProposeWriteEnabled:false,
  researchHandoffWriteEnabled:false,autoRetry:false,legacyQueueMutated:false});
function local(req){
 const h=req?.headers||{};
 return ADDRS.has(req?.socket?.remoteAddress)&&
  HOSTS.test(h.host||'')&&
  ['localhost','127.0.0.1','[::1]'].includes(req?.hostname)&&
  !h['x-forwarded-host']&&!h['x-forwarded-proto']&&
  (!h.origin||h.origin===`${req?.protocol||'http'}://${h.host}`);
}
function inspect({legacyProfiles=legacy,institutionalRoster=roster,hermesEnabled=false}={}){
 const old=Array.isArray(legacyProfiles)?legacyProfiles:[];
 const current=Array.isArray(institutionalRoster)?institutionalRoster:[];
 const ids=current.map(a=>a?.agentId),names=current.map(a=>a?.name);
 const unique=ids.length===new Set(ids).size&&names.length===new Set(names).size;
 const approved=['rachel','alpha','sigma'].every(id=>ids.includes(id));
 const isolated=current.find(x=>x.agentId==='hale');
 const legacySafe=Array.isArray(legacyProfiles)&&old.length===14&&
  ['Elon','Dalio'].every(name=>old.some(x=>x.name===name));
 const namespaceSafe=unique&&current.length===29&&
  current.filter(x=>x.chatAvailable).length===28&&
  isolated?.chatAvailable===false&&approved;
 const checks={
  legacyNamespacePreserved:legacySafe,
  institutionalDirectoryValid:namespaceSafe,
  distinctIdentityNamespaces:!ids.some(id=>old.some(x=>x.name===id)),
  pilotRolesAvailable:approved,
  haleIsolated:isolated?.chatAvailable===false,
  HermesMessagingConfigured:hermesEnabled===true,
  authenticatedRachelOriginVerified:false,
  ownerCredentialsRotatedAndVerified:false,
  signedApprovalsWired:false,
  internalTaskChannelWired:false,
  realHermesTaskAdmissionVerified:false,
  sigmaHandoffAdmissionVerified:false,
  windowsEndToEndPilotVerified:false,
 };
 return Object.freeze({
  stage:'LD-COLLAB-005/preflight',institutionVersion:version,
  institutionalRosterSha256Prefix:digest.slice(0,16),
  system:'Luna Desk v1.4 supervised research (PRE-INTEGRATION)',
  legacySeats:old.length,institutionalSeats:current.length,
  ordinaryMessagingSeats:current.filter(x=>x.chatAvailable).length,
  pilot:{cio:'rachel',workers:[...PILOT_WORKERS],finalSynthesis:'rachel'},
  checks,
  ...OFF,
  readyForLiveAgentDelegation:false,
  nextGate:'Owner credential rotation + trusted local Windows runtime integration + signed approval/attestation + supervised pilot',
 });
}
function attach(app,{env=process.env}={}){
 if(!app||typeof app.get!=='function')throw Error('Express-style app required');
 // Publicly exposed *only* to a validated local browser; no private paths,
 // tokens, transcript text, credentials, or connection details in response.
 app.get('/api/institution/v14/preflight',(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(!local(req))return res.sendStatus(403);
  try{
   // Never claim Hermes readiness from a flag alone. This says only whether
   // the launcher configured the Messenger to attempt a Hermes connection.
   return res.json(inspect({hermesEnabled:env.LUNA_HERMES_PROBE==='1'}));
  }catch{return res.status(503).json({error:'V14_PREFLIGHT_UNAVAILABLE',trading:'OFF',liveDispatch:false});}
 });
 return Object.freeze({enabled:true,readOnly:true,liveDispatch:false,trading:'OFF'});
}
module.exports={local,inspect,attach};
