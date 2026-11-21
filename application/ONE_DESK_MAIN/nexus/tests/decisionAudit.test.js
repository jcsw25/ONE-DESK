'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const audit=require('../decisionAudit');
const {create}=require('../recommendations');
const {ownerToken}=require('../investmentWorkbench');

const start=Date.parse('2026-11-16T08:00:00Z');
function fixture(){
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-delta-'));
 let clock=start;
 let price={id:'quote-a',name:'price',status:'sourced',value:200,unit:'USD',sourceId:'source-a',fetchedAt:clock,observedAt:clock-10000,asOf:new Date(clock-10000).toISOString()};
 let revenue={id:'rev-a',name:'revenue',status:'sourced',value:1000000,unit:'USD',sourceId:'sec-a',fetchedAt:clock,asOf:'2026-09-30'};
 const graph=()=>({assetClass:'Stock',metrics:{price,revenue}});
 const guard={authenticate:token=>token==='owner',append(){},permission(){},read:()=>null};
 const store=create({directory,graph,guard,now:()=>clock});
 const payload={action:'buy',horizonDays:3,confidence:65,confidenceReason:'preliminary opinion',probabilityUpPct:60,thesis:'Initial opinion',risks:['Volatility'],changesMind:'New filing',evidenceIds:['quote-a','rev-a'],unverifiedClaims:[]};
 const prepare=(revision=null)=>{
  const card=store.draft('Elon','TSLA',payload);
  store.challenge(card.id,'Dalio',{text:'Are forecasts robust?',requiresMoreResearch:false});
  store.answer(card.id,'Elon',{text:'Revised after challenge',...(revision?{revision}: {})});
  store.review(card.id,'Dalio',{resolved:true,reason:'Risk is recorded and evidence is available.'});
  store.decide(card.id,'owner','Approved','Monitor the forecast; no order');
  return card;
 };
 return {directory,store,payload,prepare,cleanup:()=>fs.rmSync(directory,{recursive:true,force:true}),setTime:ms=>clock=ms,setGraph:(next)=>{price=next?.price??price;revenue=next?.revenue??revenue;}};
}

test('descriptive debate audit records before/after change without treating it as success',()=>{
 const f=fixture();try{
  const card=f.prepare({...f.payload,action:'sell',probabilityUpPct:32,confidence:40,thesis:'Revised after objection',risks:['Volatility','Market gap']});
  const d=card.decision.discussion;
  assert.equal(d.available,true);assert.equal(d.changed,true);assert.equal(d.initialAction,'buy');assert.equal(d.finalAction,'sell');
  assert.deepEqual(d.evidenceAdded,[]);assert.equal(d.risksChanged,true);
  assert.equal(card.decision.reviewedProposal.action,'sell');
  assert.equal(audit.proposalIntegrity(card.decision).status,'self_consistent');
  assert.equal(f.store.discussion().compared,1);assert.equal(f.store.discussion().changed,1);
  assert.equal(f.store.discussion().actionChanged,1);
  assert.match(d.limitation,/not an agent skill/i);
 }finally{f.cleanup();}
});

test('unchanged discussion is counted as unchanged; no invented improvement',()=>{
 const f=fixture();try{const card=f.prepare();assert.equal(card.decision.discussion.changed,false);assert.equal(f.store.discussion().changed,0);assert.equal(f.store.discussion().compared,1);}finally{f.cleanup();}
});

test('historical decisions display frozen evidence after the current source becomes unavailable',()=>{
 const f=fixture();try{
  const card=f.prepare();f.setGraph({price:{name:'price',status:'unknown',reason:'Market closed'},revenue:{name:'revenue',status:'unknown',reason:'No record'}});
  const snapshot=f.store.snapshot().find(c=>c.id===card.id);
  assert.equal(snapshot.phase,'Decided / Rejected');
  assert.equal(snapshot.status,'Approved');
  assert.equal(snapshot.keyEvidence.length,2);
  assert.deepEqual(snapshot.blockers,[]);
  assert.equal(snapshot.decisionIntegrity.status,'self_consistent');
 }finally{f.cleanup();}
});

test('altered Owner-reviewed proposal blocks scoring and cannot claim success',()=>{
 const f=fixture();try{
  const card=f.prepare();const stored=path.join(f.directory,'cards.json');
  const data=JSON.parse(fs.readFileSync(stored,'utf8'));
  data[0].decision.reviewedProposal.action='sell';
  fs.writeFileSync(stored,JSON.stringify(data));
  const now=start+4*86400000;
  const next=create({directory:f.directory,graph:()=>({assetClass:'Stock',metrics:{price:{id:'quote-b',name:'price',status:'sourced',value:210,unit:'USD',sourceId:'src-b',fetchedAt:now,observedAt:now-5000}}}),now:()=>now});
  const initial=next.snapshot()[0];assert.equal(initial.decisionIntegrity.status,'hash_mismatch');
  assert.deepEqual(next.observeMatured(),{evaluated:0,missingOutcome:0});
  assert.equal(next.get(card.id).benchmark.status,'integrity_hold');
  assert.equal(next.performance().evaluated,0);assert.equal(next.performance().integrityHold,1);
  assert.equal(next.discussion().hashMismatches,1);
  assert.deepEqual(next.observeMatured(),{evaluated:0,missingOutcome:0});
  const again=create({directory:f.directory,graph:()=>({assetClass:'Stock',metrics:{}}),now:()=>now});
  assert.equal(again.get(card.id).benchmark.status,'integrity_hold');
 }finally{f.cleanup();}
});

test('Owner API accepts only well-formed Bearer authorisation',()=>{
 assert.equal(ownerToken({headers:{authorization:'Bearer valid-token'}}),'valid-token');
 for(const auth of [undefined,'owner-token','Basic valid-token','Bearer','Bearer  two','Bearer valid-token more','bearer valid-token','prefixvalid-token']) {
  assert.equal(ownerToken({headers:{authorization:auth}}),null);
 }
});
