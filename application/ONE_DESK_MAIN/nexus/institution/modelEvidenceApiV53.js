'use strict';
/** GET-only evidence status. No gateway tickets, private chats or paid model calls. */
const {localOnly}=require('../hermesGatewayProbe');
const fs=require('node:fs'),path=require('node:path');
const MISSIONS=path.join(__dirname,'..','data','research-missions-v51','missions.json');
function summary({file=MISSIONS}={}){
 if(!fs.existsSync(file))return {version:'5.3',status:'no_missions',observedCompletions:0,billing:'UNKNOWN',provider:'UNVERIFIED',trading:'OFF'};
 // Create() performs full source/journal/record verification on reading existing state,
 // without creating new sessions. It is read-only except restart reconciliation.
 const {create}=require('./researchMissionsV51');const svc=create({directory:path.dirname(file)});
 const integrity=svc.verify(),missions=svc.list(),complete=missions.filter(m=>m.status==='complete');
 return {version:'5.3',status:'local_record_verified_not_provider_attested',missionRecords:integrity.missions,
  completeMissions:complete.length,observedCompletions:complete.reduce((n,m)=>n+m.finished,0),
  sourceIntegrity:integrity.integrity,provider:'UNVERIFIED',billing:'UNKNOWN_UNLESS_GATEWAY_REPORTS',
  acceptance:{h1b:'BLOCKED_PENDING_PROVIDER_ATTESTATION',h1c:'ZERO_MODEL_TOOLS_ONLY',h2:'PENDING_LIVE_WINDOWS_PROOF'},
  protectedMissionAdmission:'existing-governance-owner-bearer',trading:'OFF'};
}
function attach(app,{getSummary=summary}={}){
 app.get('/api/model-evidence-v53',localOnly,(_req,res)=>{res.setHeader('Cache-Control','no-store');try{res.json(getSummary());}catch(e){res.status(503).json({error:'RESEARCH_LEDGER_UNAVAILABLE',trading:'OFF'});}});
}
module.exports={summary,attach};
