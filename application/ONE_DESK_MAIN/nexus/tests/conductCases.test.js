'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {create: ledger}=require('../governance');
const {create: cases,sentencing,SEVERITIES}=require('../conductCases');
function fixture(){
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-stage5-'));
  const guard=ledger({directory});
  const token=JSON.parse(fs.readFileSync(path.join(directory,'owner','credentials.json'),'utf8')).ownerToken;
  const clock={ms:Date.parse('2026-11-16T00:00:00.000Z')};
  const conduct=cases({guard,ownerToken:token,now:()=>clock.ms});
  return {directory,guard,token,clock,conduct,dispose(){conduct.close();guard.close();fs.rmSync(directory,{force:true,recursive:true});}};
}
const reason='The attached signed source and its payload have been independently inspected against the exact allegation.';
const reviewed='The reviewer compared the original context, timestamp, actual message records and contradictory assertions.';
function evidence(guard){return guard.evidence('Vera','shared','test_research',{source:'synthetic signed test evidence',value:'signed transcript reference'}).id;}
test('Stage 5 rubric, no decommission by automation, and honest errors are protected',()=>{
 assert.equal(SEVERITIES.fabricated_interaction,3);
 assert.deepEqual(sentencing(1,0).status,'observation');
 assert.deepEqual(sentencing(3,0).tier,2);
 assert.equal(sentencing(4,0).tier,3);
 assert.equal(sentencing(4,0).decommissionReviewRequired,true);
 assert.equal(sentencing(3,0,{selfReported:true}).tier,1);
 assert.throws(()=>sentencing(4,-1),/Invalid/);
});
test('allegation is NOT a conviction; all case actions require an Owner credential and valid evidence',()=>{
 const x=fixture();try{
  const id=evidence(x.guard);
  assert.throws(()=>x.conduct.open('wrong',{agent:'Ada',category:'fabricated_interaction',allegation:'test',evidenceIds:[id]}),/authentication/);
  assert.throws(()=>x.conduct.open(x.token,{agent:'Ada',category:'fabricated_interaction',allegation:'test',evidenceIds:['unknown']}),/Unknown ledger evidence/);
  assert.throws(()=>x.conduct.open(x.token,{agent:'Unknown Agent',category:'fabricated_interaction',allegation:'test',evidenceIds:[id]}),/Unknown agent/);
  const c=x.conduct.open(x.token,{agent:'Ada',category:'fabricated_interaction',allegation:'The agent purported to describe a conversation with no matching signed record.',evidenceIds:[id]});
  assert.equal(c.status,'under_investigation');assert.equal(c.ruling,null);
  const st=x.conduct.status(x.token);
  assert.equal(st.counts.open,1);assert.equal(st.counts.ruled,0);
  assert.equal(st.agents.Ada.permission.tier,0);
  assert.throws(()=>x.conduct.rule(x.token,c.id,{finding:'sustained'}),/referred/);
  assert.ok(x.guard.verify().healthy);
 }finally{x.dispose();}
});
test('duplicate pending allegations are deduplicated and source links must exist',()=>{
 const x=fixture();try{
  const id=evidence(x.guard),args={agent:'Vera',category:'false_completion',allegation:'Test duplicate',evidenceIds:[id]};
  assert.throws(()=>x.conduct.open(x.token,{...args,sourceEventId:'nonexistent'}),/Unknown source/);
  const c=x.conduct.open(x.token,args);
  assert.equal(x.conduct.open(x.token,args).id,c.id);
  assert.equal(x.conduct.status(x.token).counts.open,1);
 }finally{x.dispose();}
});
test('referral, a response opportunity and a no-finding ruling preserve permissions and auditable status',()=>{
 const x=fixture();try{
  const id=evidence(x.guard),c=x.conduct.open(x.token,{agent:'Dalio',category:'fabricated_interaction',allegation:'Alleged invented agent conversation; no finding yet',evidenceIds:[id]});
  assert.equal(x.conduct.refer(x.token,c.id).status,'awaiting_response');
  assert.throws(()=>x.conduct.rule(x.token,c.id,{finding:'no_finding',rationale:reason,verification:reviewed,evidenceIds:[id]}),/response window/);
  const replied=x.conduct.respond(x.token,c.id,'The Owner reports that no agent response is authenticated; records do not establish fabrication.',[id]);
  assert.equal(replied.response.submittedBy,'Owner (not agent-authenticated)');
  assert.equal(replied.status,'awaiting_ruling');
  x.clock.ms+=24*60*60*1000+1;
  const done=x.conduct.rule(x.token,c.id,{finding:'no_finding',rationale:reason,verification:reviewed,evidenceIds:[id]});
  assert.equal(done.status,'closed_no_finding');assert.equal(x.conduct.status(x.token).counts.noFinding,1);
  assert.equal(x.guard.ownerPolicy(x.token,'Dalio').tier,0);
  assert.equal(x.guard.ownerConductEvents(x.token).some(e=>e.kind==='conduct_ruling'&&e.finding==='no_finding'),true);
  assert.throws(()=>x.conduct.rule(x.token,c.id,{finding:'sustained'}),/referred/);
 }finally{x.dispose();}
});
test('serious manual-reviewed finding enforces effective permission restrictions; evidence and defence required',()=>{
 const x=fixture();try{
  const id=evidence(x.guard),case0=x.conduct.open(x.token,{agent:'Maya',category:'fabricated_source_reference',allegation:'Invalid reference cited as factual proof',evidenceIds:[id]});
  x.conduct.refer(x.token,case0.id);
  x.conduct.respond(x.token,case0.id,'Owner recorded that response could not be independently authenticated');
  x.clock.ms+=24*60*60*1000+1;
  assert.throws(()=>x.conduct.rule(x.token,case0.id,{finding:'sustained',severity:3,rationale:reason,verification:reviewed,evidenceIds:[id]}),/attestation/);
  assert.throws(()=>x.conduct.rule(x.token,case0.id,{finding:'sustained',severity:3,rationale:reason,verification:reviewed,evidenceIds:['unrelated']}),/Unknown ledger evidence/);
  const c=x.conduct.rule(x.token,case0.id,{finding:'sustained',severity:3,rationale:reason,verification:reviewed,evidenceIds:[id],reviewerConfirmed:true});
  assert.equal(c.ruling.sentence.tier,2);assert.equal(x.guard.ownerPolicy(x.token,'Maya').tier,2);
  assert.throws(()=>x.guard.permission('Maya','publish'),/Permission denied/);
  assert.doesNotThrow(()=>x.guard.permission('Maya','lookup'));
  assert.ok(x.guard.ownerConductEvents(x.token).some(r=>r.kind==='permission')===false); // permissions are separate signed events
  assert.equal(x.guard.verify().healthy,true);
 }finally{x.dispose();}
});
test('automatic unknown-source referral is an open matter, never an offence; deduplicated after recovery',()=>{
 const x=fixture();try{
  const r=x.guard.append('case_referral','Elon','owner',{category:'fabricated_source_review',evidenceIds:['fake-source'],status:'pending review; no finding'});
  const pre=x.conduct.status(x.token);
  assert.equal(pre.counts.open,1);assert.equal(pre.counts.ruled,0);
  assert.equal(pre.cases[0].sourceEventId,r.id);
  assert.equal(x.guard.ownerPolicy(x.token,'Elon').tier,0);
  assert.equal(x.guard.ownerConductEvents(x.token).filter(e=>e.kind==='conduct_opened').length,1);
  x.conduct.close();x.guard.close();
  const restarted=ledger({directory:x.directory});
  const recovered=cases({guard:restarted,ownerToken:x.token});
  assert.equal(recovered.status(x.token).counts.open,1);
  assert.equal(restarted.ownerConductEvents(x.token).filter(e=>e.kind==='conduct_opened').length,1);
  recovered.close();restarted.close();
  fs.rmSync(x.directory,{force:true,recursive:true});
 }catch(e){try{x.dispose();}catch{}throw e;}
});
test('expired response window permits a documented no-response decision, but cannot fabricate agent testimony',()=>{
 const x=fixture();try{
  const id=evidence(x.guard),c=x.conduct.open(x.token,{agent:'Rhea',category:'careless_status',allegation:'Unverified status statement; awaiting investigation',evidenceIds:[id]});
  x.conduct.refer(x.token,c.id);
  x.clock.ms+=24*60*60*1000+1;
  const done=x.conduct.rule(x.token,c.id,{finding:'no_finding',rationale:reason,verification:reviewed,evidenceIds:[id]});
  assert.equal(done.status,'closed_no_finding');assert.equal(done.response,null);
  assert.equal(x.guard.ownerConductEvents(x.token).filter(e=>e.kind==='conduct_response').length,0);
 }finally{x.dispose();}
});

test('a flagged missing citation is review-only, cannot result in sanctions, and is not hidden',()=>{
 const x=fixture();try{
   const record=x.guard.append('claim_validation','Sana','shared',{validation:{missing:['CPI was 3%'],claims:[]}});
   const snapshot=x.conduct.status(x.token);
   assert.equal(snapshot.counts.ruled,0);assert.equal(snapshot.counts.open,0);
   assert.equal(snapshot.counts.flags,1);assert.equal(snapshot.agents.Sana.permission.tier,0);
   assert.equal(snapshot.flags[0].category,'unverified_claim');
   assert.equal(snapshot.flags[0].evidenceIds[0],record.id);
 }finally{x.dispose();}
});
test('clean-task progress cannot be farmed without substantive signed tasks and matching audits',()=>{
 const x=fixture();try{
   const c=x.conduct.open(x.token,{agent:'Quinn',category:'careless_status',allegation:'Possible inaccurate status report',evidenceIds:[evidence(x.guard)]});
   x.conduct.refer(x.token,c.id);x.conduct.respond(x.token,c.id,'Owner copied the available reply; model authentication is unavailable.');
   x.clock.ms+=24*60*60*1000+1;
   const ruled=x.conduct.rule(x.token,c.id,{finding:'sustained',severity:1,rationale:reason,verification:reviewed,evidenceIds:c.evidenceIds,reviewerConfirmed:true});
   assert.equal(ruled.ruling.sentence.status,'observation');
   assert.throws(()=>x.conduct.closeObservation(x.token,c.id),/Insufficient clean/);
   for(let i=0;i<5;i++){
     const taskId='task-'+i,task=x.guard.append('task','Quinn','shared',{task:{id:taskId,owner:'Quinn',status:'completed',objective:'Complete independent evidence validation for market research case '+i,acceptance:'All factual claims reviewed against the primary source and logged'}});
     const audit=x.guard.append('audit_result','Vera','owner',{agent:'Quinn',taskId,pass:true,checks:{claimsSupported:true,interactionsVerified:true,statusMatches:true,contradictionsExplained:true,errorsAudited:true,permissionsClean:true,auditPassed:true}});
     const a=x.conduct.recordCleanTask(x.token,{agent:'Quinn',taskEventId:task.id,auditEventId:audit.id});
     if(i===0){const duplicate=x.conduct.recordCleanTask(x.token,{agent:'Quinn',taskEventId:task.id,auditEventId:audit.id});assert.equal(duplicate.id,a.id);}
   }
   assert.equal(x.conduct.observationProgress(x.token,'Quinn',ruled.ruling.at),5);
   assert.equal(x.conduct.closeObservation(x.token,c.id).status,'completed_observation');
 }finally{x.dispose();}
});
test('self-reported amnesty cannot be claimed without dated signed pre-detection evidence',()=>{
 const x=fixture();try{
   const id=evidence(x.guard),c=x.conduct.open(x.token,{agent:'Leo',category:'fabricated_source_reference',allegation:'Missing claimed source documentation',evidenceIds:[id]});
   x.conduct.refer(x.token,c.id);x.conduct.respond(x.token,c.id,'Owner-entered response placeholder, not an authenticated agent admission.');
   x.clock.ms+=24*60*60*1000+1;
   const ruling={finding:'sustained',severity:3,rationale:reason,verification:reviewed,evidenceIds:[id],reviewerConfirmed:true,selfReported:true};
   assert.throws(()=>x.conduct.rule(x.token,c.id,ruling),/Amnesty requires/);
   assert.equal(x.conduct.status(x.token).counts.ruled,0);
 }finally{x.dispose();}
});
