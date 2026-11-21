'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {create}=require('../recommendations');
const compare=require('../decisionComparison');
const at=Date.parse('2026-11-16T06:00:00Z'),DAY=86400000;
function fixture(){
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-compare-'));
 let clock=at;
 let price={id:'quote-start',name:'price',asset:'TSLA',status:'sourced',value:100,
  unit:'USD',sourceId:'source-start',observedAt:clock-10000,fetchedAt:clock};
 const graph=()=>({assetClass:'Stock',metrics:{price}});
 const guard={authenticate:t=>t==='owner',permission(){},append(){},read(){return null}};
 const store=create({directory,graph,guard,now:()=>clock});
 const payload={action:'buy',horizonDays:3,confidence:70,confidenceReason:'Not a calibrated probability',
  probabilityUpPct:65,thesis:'Initial bullish view',risks:['Volatility'],changesMind:'A new filing',evidenceIds:['quote-start'],unverifiedClaims:[]};
 function decide(revision){const c=store.draft('Elon','TSLA',payload);
  store.challenge(c.id,'Dalio',{text:'Check the bearish scenario',requiresMoreResearch:false});
  store.answer(c.id,'Elon',{text:'I considered the challenge.',revision});
  store.review(c.id,'Dalio',{resolved:true,reason:'Enough evidence to present a research recommendation.'});
  store.decide(c.id,'owner','Rejected','Record forecast only');return c;}
 function mature(c,value){clock=c.benchmark.dueAt+10000;
  price={...price,id:'quote-result',value,sourceId:'source-result',observedAt:clock-5000,fetchedAt:clock};
  return store.observeMatured();}
 return {store,payload,decide,mature,graph,directory,cleanup:()=>fs.rmSync(directory,{recursive:true,force:true}),getClock:()=>clock};
}
test('matched draft/final recommendation observes the same decision-time outcome without orders',()=>{
 const f=fixture();try{
  const card=f.decide({...f.payload,action:'sell',confidence:42,probabilityUpPct:25,thesis:'Bearish after challenge'});
  assert.equal(card.comparison.status,'pending');
  assert.equal(card.benchmark.reference.price,100);
  assert.equal(card.benchmark.orderPlaced,false);
  assert.deepEqual(f.mature(card,90),{evaluated:1,missingOutcome:0});
  assert.equal(card.comparison.status,'evaluated');
  assert.equal(card.comparison.outcome.initialDirectionalCorrect,false);
  assert.equal(card.comparison.outcome.finalDirectionalCorrect,true);
  assert.ok(Math.abs(card.comparison.outcome.initialBrier-0.4225)<1e-12);
  assert.ok(Math.abs(card.comparison.outcome.finalBrier-0.0625)<1e-12);
  assert.ok(Math.abs(card.comparison.outcome.brierImprovement-0.36)<1e-12);
  const report=f.store.performance().comparison;
  assert.equal(report.directionalPairs.improved,1);
  assert.equal(report.directionalPairs.worsened,0);
  assert.equal(report.probabilityPairs.n,1);
  assert.equal(report.probabilityPairs.meanImprovement,card.comparison.outcome.brierImprovement);
  assert.match(report.limitation,/NOT a randomized control/i);
  assert.deepEqual(f.store.observeMatured(),{evaluated:0,missingOutcome:0});
  const reloaded=create({directory:f.directory,graph:f.graph,now:f.getClock});
  assert.equal(reloaded.get(card.id).comparison.outcome.finalDirectionalCorrect,true);
  assert.equal(reloaded.performance().comparison.evaluated,1);
 }finally{f.cleanup();}
});
test('changed horizon prevents misleading paired attribution',()=>{
 const f=fixture();try{
  const card=f.decide({...f.payload,horizonDays:4,probabilityUpPct:75});
  assert.equal(card.comparison.status,'incomparable');
  assert.match(card.comparison.reason,/different horizons/);
  f.mature(card,107);
  assert.equal(card.benchmark.status,'evaluated');
  assert.equal(f.store.performance().comparison.evaluated,0);
  assert.equal(f.store.performance().comparison.incomparable,1);
 }finally{f.cleanup();}
});
test('unchanged forecast remains unchanged; subjective confidence never substitutes for price probability',()=>{
 const f=fixture();try{
  const card=f.decide({...f.payload,confidence:90,probabilityUpPct:65});
  f.mature(card,110);
  assert.equal(card.comparison.outcome.initialDirectionalCorrect,true);
  assert.equal(card.comparison.outcome.finalDirectionalCorrect,true);
  assert.equal(card.comparison.outcome.brierImprovement,0);
  assert.equal(f.store.performance().comparison.directionalPairs.unchanged,1);
 }finally{f.cleanup();}
});
test('corrupted archived draft fails the decision fingerprint and blocks future scoring',()=>{
 const f=fixture();try{
  const card=f.decide({...f.payload,action:'sell',probabilityUpPct:30});
  const saved=path.join(f.directory,'cards.json');const records=JSON.parse(fs.readFileSync(saved,'utf8'));
  records[0].decision.initialProposal.probabilityUpPct=5;
  fs.writeFileSync(saved,JSON.stringify(records));
  const current=card.benchmark.dueAt+1000;
  const reloaded=create({directory:f.directory,graph:f.graph,now:()=>current});
  assert.equal(reloaded.snapshot()[0].decisionIntegrity.status,'hash_mismatch');
  assert.deepEqual(reloaded.observeMatured(),{evaluated:0,missingOutcome:0});
  assert.equal(reloaded.get(card.id).benchmark.status,'integrity_hold');
  assert.equal(reloaded.get(card.id).comparison.status,'integrity_hold');
  assert.equal(reloaded.performance().comparison.evaluated,0);
 }finally{f.cleanup();}
});
test('a missing end quote is never counted as an improved forecast',()=>{
 const f=fixture();try{
  const c=f.decide({...f.payload,action:'sell',probabilityUpPct:20});
  const next=create({directory:f.directory,graph:()=>({assetClass:'Stock',metrics:{price:{status:'unknown'}}}),now:()=>c.benchmark.dueAt+4*DAY});
  assert.deepEqual(next.observeMatured(),{evaluated:0,missingOutcome:1});
  assert.equal(next.get(c.id).comparison.status,'missing_outcome');
  assert.equal(next.performance().comparison.evaluated,0);
 }finally{f.cleanup();}
});
test('paired summary refuses to invent meaningful sample where none exists',()=>{
 const empty=compare.summarize([]);
 assert.equal(empty.directionalPairs.n,0);
 assert.equal(empty.probabilityPairs.meanImprovement,null);
 assert.equal(empty.probabilityPairs.n,0);
});

test('draft with unresolved unverified claims cannot be used to claim debate improvement',()=>{
 const f=fixture();try{
  const draft={...f.payload,unverifiedClaims:['Unsupported forecast input']};
  const c=f.store.draft('Elon','TSLA',draft);
  f.store.challenge(c.id,'Dalio',{text:'Unsourced assumption; remove it',requiresMoreResearch:false});
  f.store.answer(c.id,'Elon',{text:'I removed the unsupported claim after the challenge.',revision:{...f.payload,action:'sell',probabilityUpPct:25}});
  f.store.review(c.id,'Dalio',{resolved:true,reason:'The final thesis is reviewable.'});
  f.store.decide(c.id,'owner','Rejected','Audit research only');
  assert.equal(c.comparison.status,'unscorable');
  f.mature(c,90);
  assert.equal(c.benchmark.status,'evaluated');
  assert.equal(f.store.performance().comparison.directionalPairs.n,0);
  assert.equal(f.store.performance().comparison.probabilityPairs.n,0);
 }finally{f.cleanup();}
});

test('paired comparison uses no subjective confidence when probability is omitted',()=>{
 const f=fixture();try{
  const c=f.decide({...f.payload,confidence:95,probabilityUpPct:null});
  f.mature(c,115);
  assert.ok(Math.abs(c.comparison.outcome.initialBrier - 0.1225) < 1e-12);
  assert.equal(c.comparison.outcome.finalBrier,null);
  assert.equal(c.comparison.outcome.brierImprovement,null);
  assert.equal(f.store.performance().comparison.probabilityPairs.n,0);
 }finally{f.cleanup();}
});
