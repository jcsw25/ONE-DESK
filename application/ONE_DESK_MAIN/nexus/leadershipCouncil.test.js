'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const council=require('./leadershipCouncil');
test('org chart preserves fourteen research agents, two execs, one chairman and independent Hale',()=>{
 const o=council.orgSnapshot();assert.equal(o.researchAgentCount,14);assert.equal(o.executives.length,2);assert.equal(o.specialists.length,12);assert.equal(o.allAgentRolesIncludingChairmanAndHale,16);
 assert.equal(council.role('Elon').title,'Chief Executive Officer');assert.equal(council.role('Dalio').title,'Chief Investment Officer');
 assert.equal(council.role('Dimon').tier,1);assert.equal(council.role('Hale').independent,true);
});
test('Hale conversations fail closed by default; Chair cannot contact Hale',()=>{
 for(const a of ['Dimon','Elon','Dalio','Bobby']){
  assert.equal(council.canCommunicate({from:a,to:'Hale'}),false);
  assert.equal(council.canCommunicate({from:'Hale',to:a}),false);
 }
 assert.equal(council.canCommunicate({from:'Owner',to:'Hale'}),true);
 assert.equal(council.canCommunicate({from:'Hale',to:'Owner'}),true);
 assert.equal(council.canCommunicate({from:'Hale',to:'Quinn',channel:'owner_private_room',ownerAuthorizedRoom:true}),true);
 assert.equal(council.canCommunicate({from:'Hale',to:'Quinn',channel:'shared',ownerAuthorizedRoom:true}),false);
});
test('Chair has inquiry and recommendation powers but not operational powers',()=>{
 assert.equal(council.mayPerform('Dimon','question_research_agents'),true);
 for(const forbidden of ['approve_trade','place_trade','assign_research_tasks','change_agent_prompt','detain_agent','read_hale_private_chat'])assert.equal(council.mayPerform('Dimon',forbidden),false);
 assert.equal(council.mayPerform('Elon','assign_research_tasks'),true);
});
test('review reads real tasks only; missing data is explicitly unavailable',()=>{
 const empty=council.reviewLiveState({});assert.equal(empty.taskCount,0);assert.equal(empty.modelAssessmentPerformed,false);
 const d=council.reviewLiveState({agents:{workQueue:[{id:'t1',owner:'Maya',status:'blocked',blocker:'No source'}]}});assert.equal(d.blockedTasks[0].id,'t1');assert.equal(d.agents.find(x=>x.agent==='Maya').pending,1);
});
test('Owner check-in is durable pending request, never fake completed dialogue',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'luna-chair-'));try{
 const first=council.create({directory:dir,clock:()=>123});const r=first.requestCheckin({agent:'Quinn',question:'Which assumptions are unverified?',reason:'Independent quality review'});
 assert.equal(r.status,'pending_dispatch');assert.equal(r.response,null);assert.equal(council.create({directory:dir}).list()[0].question,r.question);
 assert.throws(()=>first.requestCheckin({agent:'Hale',question:'How is your audit progressing?',reason:'Check in with officer'}));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
