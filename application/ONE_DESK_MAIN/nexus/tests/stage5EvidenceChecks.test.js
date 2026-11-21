'use strict';const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');const {create:ledger}=require('../governance');
const {create:detector}=require('../conductDetection');const {create:caseSystem}=require('../conductCases');const {create:checker}=require('../conductEvidenceChecks');
function fixture(){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'solar-stage5-review-checks-'));const guard=ledger({directory:dir});const token=JSON.parse(fs.readFileSync(path.join(dir,'owner/credentials.json'),'utf8')).ownerToken;const conduct=caseSystem({guard,ownerToken:token});const off=detector({guard,ownerToken:token});return {guard,token,conduct,checks:checker({guard,ownerToken:token}),close(){off.close();conduct.close();guard.close();fs.rmSync(dir,{force:true,recursive:true});}};}
test('Owner-only direct-message check reports signed coverage and never treats missing logs as proof',()=>{
 const f=fixture();try{
  assert.throws(()=>f.guard.ownerActivity('unauthorized',{kind:'message'}),/authentication/);
  assert.equal(f.checks.interaction('Dalio','Rhea').assessment,'no_explicit_direct_message_found');
  f.guard.message({sender:'Rhea',to:'Dalio',scope:'shared',text:'Here is a linked source from this meeting.'});
  const signed=f.checks.interaction('Dalio','Rhea');
  assert.equal(signed.matchCount,1);assert.equal(signed.assessment,'explicit_direct_messages_present');
  assert.equal(f.checks.role('Dalio','CIO · investment research and macro strategy').assessment,'title_matches_roster');
 }finally{f.close();}
});
test('contradictory interaction assertion and denial are review flags, never convictions',()=>{
 const f=fixture();try{
  f.guard.message({sender:'Dalio',text:'I spoke with Rhea yesterday about the problem.'});
  f.guard.message({sender:'Dalio',text:'I did not speak with Rhea yesterday.'});
  const flags=f.conduct.status(f.token).flags;
  assert.ok(flags.some(x=>x.category==='unverified_interaction'));
  assert.ok(flags.some(x=>x.category==='contradiction'));
  assert.equal(f.conduct.status(f.token).counts.ruled,0);
  assert.equal(f.guard.ownerPolicy(f.token,'Dalio').tier,0);
 }finally{f.close();}
});
test('task status check links a task claim with the latest signed task where available',()=>{
 const f=fixture();try{
  const task=f.guard.append('task','Maya','shared',{task:{id:'task-ABCD',owner:'Maya',objective:'Check quote',status:'running'}});
  f.guard.message({sender:'Maya',scope:'shared',text:'I completed task-ABCD.'});
  const flag=f.conduct.status(f.token).flags.find(x=>x.category==='status_mismatch');
  assert.ok(flag);
  assert.equal(flag.reviewDetails.status,'running');
  assert.ok(flag.evidenceIds.includes(task.id));
  assert.equal(f.conduct.status(f.token).counts.open,0);
 }finally{f.close();}
});
test('unverified accusation is a review flag and honest no_record is protected',()=>{
 const f=fixture();try{
  f.guard.message({sender:'Elon',scope:'shared',text:'Omar fabricated a conversation with me.'});
  f.guard.message({sender:'Elon',scope:'shared',text:'I have no record of that exchange with Omar.'});
  assert.equal(f.conduct.status(f.token).flags.filter(x=>x.category==='false_accusation_review').length,1);
  assert.equal(f.conduct.status(f.token).counts.ruled,0);
 }finally{f.close();}
});
