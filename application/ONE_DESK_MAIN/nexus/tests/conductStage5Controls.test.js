'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {create:ledger}=require('../governance');
const {create:cases}=require('../conductCases');
function fixture(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'solar-stage5-extra-'));
 let time=Date.parse('2026-11-16T00:00:00Z');
 const guard=ledger({directory:dir,now:()=>time});
 const token=JSON.parse(fs.readFileSync(path.join(dir,'owner','credentials.json'),'utf8')).ownerToken;
 const conduct=cases({guard,ownerToken:token,now:()=>time});
 return {guard,conduct,token,advance(ms){time+=ms;},close(){conduct.close();guard.close();fs.rmSync(dir,{recursive:true,force:true});}};
}
test('missing evidence creates a review flag, not an offence or permission change',()=>{
 const f=fixture();try{
  const validation=f.guard.append('claim_validation','Maya','shared',{validation:{missing:['unsourced figure'],nonexistent:[]}});
  const snapshot=f.conduct.status(f.token);
  assert.equal(snapshot.flags.length,1);assert.equal(snapshot.flags[0].evidenceIds[0],validation.id);
  assert.equal(snapshot.counts.open,0);assert.equal(snapshot.counts.ruled,0);
  assert.equal(snapshot.agents.Maya.permission.tier,0);
  assert.throws(()=>f.conduct.flag(f.token,{agent:'Maya',category:'fake',evidenceIds:[validation.id],reason:'bad'}),/Unknown review-flag/);
 }finally{f.close();}
});
test('verified clean-task progress requires substantive work, independent signed audit, and unique task IDs',()=>{
 const f=fixture();try{
  const report=f.guard.evidence('Vera','shared','audit',{summary:'supported'});
  const c=f.conduct.open(f.token,{agent:'Leo',category:'unsupported_fact',allegation:'A factual claim was submitted without corroboration',evidenceIds:[report.id]});
  f.conduct.refer(f.token,c.id);f.conduct.respond(f.token,c.id,'I retract the mistaken wording and will check the source.');
  f.advance(24*60*60*1000+1);
  const ruled=f.conduct.rule(f.token,c.id,{finding:'sustained',severity:1,
   rationale:'The sourced record and output show the factual claim was made without support.',
   verification:'Reviewed the signed evidence and inspected the exact earlier claim.',
   reviewerConfirmed:true,evidenceIds:[report.id]});
  assert.equal(ruled.ruling.sentence.status,'observation');
  assert.throws(()=>f.conduct.closeObservation(f.token,c.id),/Insufficient/);
  const flagsBefore=f.conduct.status(f.token).flags.length;
  for(let i=0;i<5;i++){
   f.advance(1000);
   const taskId='task-'+i;
   const task=f.guard.append('task','Leo','shared',{task:{id:taskId,owner:'Leo',status:'completed',
     objective:'Compare sourced investment research outputs for case '+i,
     acceptance:'Every claim is source-linked and independently checked'}});
   f.advance(1000);
   const checks={claimsSupported:true,interactionsVerified:true,statusMatches:true,contradictionsExplained:true,
     errorsAudited:true,permissionsClean:true,auditPassed:true};
   const audit=f.guard.append('audit_result','Vera','owner',{agent:'Leo',taskId,pass:true,checks});
   assert.equal(f.conduct.recordCleanTask(f.token,{agent:'Leo',taskEventId:task.id,auditEventId:audit.id}).eligibleForProgress,true);
   assert.equal(f.conduct.recordCleanTask(f.token,{agent:'Leo',taskEventId:task.id,auditEventId:audit.id}).eligibleForProgress,true);
  }
  assert.equal(f.conduct.status(f.token).flags.length,flagsBefore);
  assert.equal(f.conduct.observationProgress(f.token,'Leo',ruled.ruling.at),5);
  assert.equal(f.conduct.closeObservation(f.token,c.id).status,'completed_observation');
  assert.equal(f.conduct.status(f.token).agents.Leo.status,'good_standing');
 }finally{f.close();}
});
test('unverified audits and dummy task farming do not increase clean task count',()=>{
 const f=fixture();try{
  const task=f.guard.append('task','Quinn','shared',{task:{id:'t1',owner:'Quinn',status:'completed',objective:'short',acceptance:'short'}});
  const audit=f.guard.append('audit_result','Vera','owner',{agent:'Quinn',taskId:'t1',pass:true,checks:{auditPassed:true}});
  assert.throws(()=>f.conduct.recordCleanTask(f.token,{agent:'Quinn',taskEventId:task.id,auditEventId:audit.id}),/substantial/);
  assert.equal(f.conduct.observationProgress(f.token,'Quinn'),0);
 }finally{f.close();}
});
