'use strict';
/**
 * LD-v1.4 Step 1 — explicit, read-only reconciliation of task identities.
 *
 * Historical boardTasks.js entries use a fourteen-person *legacy* namespace.
 * New v1.3 institutional agents use immutable registry agent_id values.
 * Never infer that an old profile and a new seat refer to the same worker.
 * This module grants no runtime, task-write, Hermes, or trading permission.
 */
const fs=require('node:fs');
const legacyProfiles=require('../boardProfiles');
const {document,digest,version}=require('./contextBuilder');

const LEGACY_NAMESPACE='legacy-board14';
const INSTITUTION_NAMESPACE='institution-v1.3';
const PILOT_PROPOSER='rachel';
const PILOT_WORKERS=Object.freeze(['alpha','sigma']);
const legacyByName=new Map(legacyProfiles.map(p=>[p.name,p]));
const institutionalById=new Map(document.agents.map(a=>[a.agent_id,a]));

function denied(message,code='IDENTITY_DENIED'){
 const error=new Error(message);error.code=code;throw error;
}
function textId(value){return typeof value==='string'&&value.length>0&&value.trim()===value&&value.length<=128;}
function lock(record){return Object.freeze(record);}
function assertRegistry(){
 if(legacyProfiles.length!==14||legacyByName.size!==14)denied('Legacy identities are not the expected fourteen seats','IDENTITY_REGISTRY_MISMATCH');
 if(document.agents.length!==29||institutionalById.size!==29||document.agents.filter(a=>a.allow_standard_hermes_profile).length!==28)denied('Institutional identity registry changed unexpectedly','IDENTITY_REGISTRY_MISMATCH');
 for(const id of [PILOT_PROPOSER,...PILOT_WORKERS]){
  const a=institutionalById.get(id);
  if(!a||a.allow_standard_hermes_profile!==true||a.permission_class==='isolated_owner_only')denied('Pilot identity unavailable: '+id,'IDENTITY_REGISTRY_MISMATCH');
 }
 const hale=institutionalById.get('hale');
 if(!hale||hale.allow_standard_hermes_profile!==false)denied('Hale isolation gate failed','IDENTITY_REGISTRY_MISMATCH');
}
assertRegistry();

function legacyIdentity(name){
 if(!textId(name)||!legacyByName.has(name))denied('Unknown legacy research identity');
 const p=legacyByName.get(name);
 return lock({namespace:LEGACY_NAMESPACE,identityId:name,displayName:p.name,role:p.role,historicalOnly:true,eligibleForPilot:false,dispatchAllowed:false});
}
function institutionalIdentity(agentId){
 if(!textId(agentId)||!institutionalById.has(agentId))denied('Unknown v1.3 institutional identity');
 const a=institutionalById.get(agentId);
 const isolated=a.allow_standard_hermes_profile!==true||a.permission_class==='isolated_owner_only';
 return lock({namespace:INSTITUTION_NAMESPACE,identityId:a.agent_id,displayName:a.display_name,role:a.role,group:a.group,isolated,eligibleForPilot:!isolated&&PILOT_WORKERS.includes(a.agent_id),proposerOnly:a.agent_id===PILOT_PROPOSER,dispatchAllowed:false,registryVersion:version});
}
function resolveTaskIdentity({namespace,identityId}={}){
 // Namespace is mandatory. Do NOT coerce display names, aliases or plain chat text.
 if(namespace===LEGACY_NAMESPACE)return legacyIdentity(identityId);
 if(namespace===INSTITUTION_NAMESPACE)return institutionalIdentity(identityId);
 denied('Explicit task identity namespace required');
}
function pilotProposer(agentId){
 const identity=institutionalIdentity(agentId);
 if(identity.identityId!==PILOT_PROPOSER||identity.isolated)denied('Only the registered CIO pilot seat may propose');
 return identity;
}
function pilotWorker(agentId){
 const identity=institutionalIdentity(agentId);
 if(!identity.eligibleForPilot)denied('Only Alpha and Sigma may be proposed as pilot workers');
 return identity;
}
function assertPilotWorkstreams(ids){
 if(!Array.isArray(ids)||ids.length!==2||new Set(ids).size!==2||!PILOT_WORKERS.every(id=>ids.includes(id)))denied('Pilot requires exactly Alpha and Sigma workstreams');
 return Object.freeze(ids.map(pilotWorker));
}
function previewLegacyTaskFile(file){
 // Read-only inventory of the existing fourteen-agent queue. No migration/write.
 if(typeof file!=='string'||!file)denied('Legacy task file path required');
 let raw;
 try{raw=fs.readFileSync(file,'utf8');}catch(err){if(err.code==='ENOENT')return lock({namespace:LEGACY_NAMESPACE,exists:false,total:0,recognized:0,quarantined:0,tasks:Object.freeze([]),changed:false});throw err;}
 const records=JSON.parse(raw);
 if(!Array.isArray(records))denied('Historical task queue is not an array','IDENTITY_INVALID_LEGACY_DATA');
 const ids=new Set();
 const tasks=records.map((task,index)=>{
  if(!task||typeof task!=='object'||Array.isArray(task))denied('Invalid historical task row at index '+index,'IDENTITY_INVALID_LEGACY_DATA');
  if(!textId(task.id)||ids.has(task.id))denied('Missing or duplicate historical task ID','IDENTITY_INVALID_LEGACY_DATA');
  ids.add(task.id);
  // Preserve original owner exactly; unknown names are quarantined, not guessed.
  const known=typeof task.owner==='string'&&legacyByName.has(task.owner);
  return lock({id:task.id,sourceOwner:task.owner??null,namespace:LEGACY_NAMESPACE,identityId:known?task.owner:null,recognized:known,status:typeof task.status==='string'?task.status:'unknown',migrationAction:'preserve_unchanged',dispatchAllowed:false});
 });
 return lock({namespace:LEGACY_NAMESPACE,exists:true,total:tasks.length,recognized:tasks.filter(t=>t.recognized).length,quarantined:tasks.filter(t=>!t.recognized).length,tasks:Object.freeze(tasks),changed:false});
}
function capabilityReport(){
 return lock({registryVersion:version,registryDigest:digest,registeredInstitutionalSeats:institutionalById.size,eligibleSharedSeats:document.agents.filter(a=>a.allow_standard_hermes_profile).length,legacyTaskSeats:legacyByName.size,pilotProposer:PILOT_PROPOSER,pilotWorkers:PILOT_WORKERS,legacyMigration:'none',taskWritesEnabled:false,hermesDispatchEnabled:false,trading:'OFF'});
}
module.exports=Object.freeze({LEGACY_NAMESPACE,INSTITUTION_NAMESPACE,PILOT_PROPOSER,PILOT_WORKERS,resolveTaskIdentity,legacyIdentity,institutionalIdentity,pilotProposer,pilotWorker,assertPilotWorkstreams,previewLegacyTaskFile,capabilityReport});
