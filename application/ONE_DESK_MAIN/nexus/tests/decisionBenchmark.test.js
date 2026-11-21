'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {create} = require('../recommendations');
const bench = require('../decisionBenchmark');

function fixture({action='buy',probabilityUpPct=60}={}) {
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-decision-'));
 let clock=Date.parse('2026-11-16T10:00:00Z');
 let market={id:'metric-price-1',sourceId:'source-price-1',name:'price',asset:'TSLA',status:'sourced',value:100,unit:'USD',observedAt:clock-20_000,fetchedAt:clock,asOf:new Date(clock-20_000).toISOString()};
 let fundamentals={id:'metric-rev-1',sourceId:'source-sec-1',name:'revenue',asset:'TSLA',status:'sourced',value:1000000000,unit:'USD',asOf:'2026-09-30',start:'2026-07-01',fetchedAt:clock};
 const graph=()=>({assetClass:'Stock',metrics:{price:market,revenue:fundamentals}});
 const guard={authenticate:t=>t==='valid-token',permission(){},append(){},read:()=>null};
 const store=create({directory,graph,guard,now:()=>clock});
 const input={action,horizonDays:3,confidence:55,confidenceReason:'Subjective analyst confidence only',probabilityUpPct,thesis:'Opinion to be monitored, not an order',risks:['Liquidity, incomplete data'],changesMind:'Different evidence and price conditions',evidenceIds:action==='buy'||action==='sell'?['metric-price-1','metric-rev-1']:['metric-rev-1'],unverifiedClaims:[]};
 const setClock = time=>{clock=time};
 const setPrice = ({value,at,currency='USD',id='metric-price-2'})=>{
  market={...market,id,value,unit:currency,sourceId:'source-quote-'+id,observedAt:at,fetchedAt:clock,asOf:new Date(at).toISOString()};
 };
 const clean=()=>fs.rmSync(directory,{recursive:true,force:true});
 const ready=()=>{
  const card=store.draft('Elon','TSLA',input);
  store.challenge(card.id,'Dalio',{text:'What would falsify this?',requiresMoreResearch:false});
  store.answer(card.id,'Elon',{text:'Observed evidence and risk can change my view.'});
  store.review(card.id,'Dalio',{resolved:true,reason:'The evidence supports review by the Owner, not certain performance.'});
  assert.equal(card.status,'Ready for Owner');return card;
 };
 return {directory,store,ready,clean,setPrice,setClock,now:()=>clock,input};
}

test('Owner decision snapshot and probabilistic benchmark remain immutable across restart; no orders',()=>{
 const f=fixture();try{
  const card=f.ready();
  assert.throws(()=>f.store.decide(card.id,'valid-token','Approved','   '),/Decision reason/);
  assert.equal(card.status,'Ready for Owner');
  assert.throws(()=>f.store.decide(card.id,'wrong','Approved','Proceed'),/authentication/);
  f.store.decide(card.id,'valid-token','Approved','Evaluate this hypothesis on paper');
  assert.equal(card.status,'Approved');
  assert.equal(card.benchmark.status,'pending');
  assert.equal(card.benchmark.reference.price,100);
  assert.equal(card.decision.reviewedProposal.confidence,55);
  assert.equal(card.decision.reviewedProposal.probabilityUpPct,60);
  assert.equal(card.decision.proposalHash.length,64);
  assert.equal(card.benchmark.orderPlaced,false);
  const originalHash=card.decision.proposalHash;
  f.setClock(card.benchmark.dueAt+60_000);
  f.setPrice({value:105,at:f.now()-30_000});
  assert.deepEqual(f.store.observeMatured(),{evaluated:1,missingOutcome:0});
  assert.equal(card.benchmark.status,'evaluated');
  assert.equal(card.benchmark.outcome.result,'up');
  assert.equal(card.benchmark.outcome.correctDirection,true);
  assert.ok(Math.abs(card.benchmark.outcome.brierScore-0.16)<1e-10);
  assert.deepEqual(f.store.observeMatured(),{evaluated:0,missingOutcome:0});
  const scores=f.store.performance();
  assert.equal(scores.directional.n,1);
  assert.equal(scores.directional.correct,1);
  assert.equal(scores.probability.n,1);
  const restarted=create({directory:f.directory,graph:()=>({assetClass:'Stock',metrics:{}}),now:f.now});
  const recovered=restarted.get(card.id);
  assert.equal(recovered.decision.proposalHash,originalHash);
  assert.equal(recovered.decision.reviewedProposal.risks[0],'Liquidity, incomplete data');
  assert.equal(recovered.benchmark.outcome.evidenceId,'metric-price-2');
  assert.equal(recovered.history.filter(e=>e.type==='benchmark_evaluated').length,1);
 }finally{f.clean();}
});

test('cannot score pre-horizon quote or changed currency; missing outcome is not counted as a win',()=>{
 const f=fixture();try{
  const card=f.ready();f.store.decide(card.id,'valid-token','Rejected','Do not act; keep research forecast for comparison');
  f.setClock(card.benchmark.dueAt+60_000);
  f.setPrice({value:120,at:card.benchmark.dueAt-30_000});
  assert.deepEqual(f.store.observeMatured(),{evaluated:0,missingOutcome:0});
  f.setPrice({value:120,at:f.now()-10_000,currency:'EUR'});
  assert.deepEqual(f.store.observeMatured(),{evaluated:0,missingOutcome:0});
  f.setClock(card.benchmark.dueAt+bench.MAX_OBSERVATION_DELAY+1);
  assert.deepEqual(f.store.observeMatured(),{evaluated:0,missingOutcome:1});
  assert.equal(card.benchmark.status,'missing_outcome');
  assert.equal(f.store.performance().directional.n,0);
  assert.equal(f.store.performance().missingOutcome,1);
  assert.deepEqual(f.store.observeMatured(),{evaluated:0,missingOutcome:0});
 }finally{f.clean();}
});

test('watch recommendation cannot acquire an invented directional win from subjective confidence',()=>{
 const f=fixture({action:'watch',probabilityUpPct:null});try{
  const card=f.ready();f.store.decide(card.id,'valid-token','Approved','Monitor only');
  assert.equal(card.benchmark.status,'unscorable');
  assert.equal(card.benchmark.direction,null);
  assert.equal(f.store.performance().evaluated,0);
  assert.equal(f.store.performance().unscorable,1);
 }finally{f.clean();}
});

test('benchmark rejects hindsight, stale and unsupported market observations',()=>{
 const t=Date.parse('2026-11-16T10:00:00Z');
 const valid={name:'price',status:'sourced',id:'id1',sourceId:'src1',unit:'USD',value:100,observedAt:t-20_000,fetchedAt:t-10_000};
 assert.equal(bench.validQuote(valid,t),true);
 assert.equal(bench.validQuote({...valid,observedAt:t+1},t),false);
 assert.equal(bench.validQuote({...valid,observedAt:t-121_000},t),false);
 assert.equal(bench.validQuote({...valid,id:''},t),false);
 assert.equal(bench.validQuote({...valid,value:0},t),false);
 assert.equal(bench.validQuote({...valid,fetchedAt:t+100},t),false);
 assert.equal(bench.validQuote({...valid,fetchedAt:t-30_000},t),false);
 const rec=bench.initialise({action:'buy',horizonDays:3},t,[valid]);
 assert.equal(bench.evaluate(rec,{...valid,id:'id2',observedAt:rec.dueAt-1},rec.dueAt),null);
});

test('investment workbench observes a matured forecast through the normal ingestion refresh without inference',()=>{
 const secFixture = () => ({facts:{'us-gaap':{
  RevenueFromContractWithCustomerExcludingAssessedTax:{units:{USD:[{val:1000000,start:'2026-07-01',end:'2026-09-30',filed:'2026-11-01',form:'10-Q',accn:'000001'}]}}
 }}});
 const {create:makeWorkbench}=require('../investmentWorkbench');
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-bench-integration-'));
 let clock=Date.parse('2026-11-16T12:00:00Z');
 let quote={id:'quote-ingested-1',kind:'yahoo_quote',asset:'TSLA',status:'available',stale:false,
  fetchedAt:clock,observedAt:clock-10_000,value:{price:100,currency:'USD'},source:'https://market.example.test',rawRef:'quote-ref-1'};
 const facts={id:'facts-1',kind:'facts',asset:'TSLA',status:'available',stale:false,
  fetchedAt:clock,source:'https://data.sec.gov/',rawRef:'facts-ref-1'};
 const pipeline={lookup:()=>[facts,quote],raw:()=>({raw:JSON.stringify({...secFixture(),cik:1318605})})};
 const guard={authenticate:t=>t==='owner',permission(){},append(){},read:()=>null};
 try{
  const wb=makeWorkbench({directory,pipeline,guard,canWork:()=>false,now:()=>clock});
  wb.refresh();
  const revenue=wb.graph('TSLA').metrics.revenue.id;
  const price=wb.graph('TSLA').metrics.price.id;
  const card=wb.cards.draft('Elon','TSLA',{
   action:'buy',horizonDays:3,confidence:61,confidenceReason:'Subjective view only',
   thesis:'Prospective benchmark, no execution',risks:['Price volatility'],changesMind:'A different price trend',
   evidenceIds:[price,revenue],unverifiedClaims:[],probabilityUpPct:65
  });
  wb.cards.challenge(card.id,'Dalio',{text:'Can the thesis be falsified?',requiresMoreResearch:false});
  wb.cards.answer(card.id,'Elon',{text:'Yes, observe the same-currency quote after three days.'});
  wb.cards.review(card.id,'Dalio',{resolved:true,reason:'The quote and fundamental source are present; outcome remains uncertain.'});
  wb.cards.decide(card.id,'owner','Rejected','Research-only record');
  clock=card.benchmark.dueAt+30_000;
  quote={...quote,id:'quote-ingested-2',fetchedAt:clock,observedAt:clock-1000,value:{price:110,currency:'USD'}};
  wb.refresh();
  assert.equal(wb.snapshot().performance.evaluated,1);
  assert.equal(wb.cards.get(card.id).benchmark.outcome.correctDirection,true);
  assert.equal(wb.snapshot().trading,'OFF');
  assert.equal(wb.snapshot().paperExecution,'OFF');
 }finally{fs.rmSync(directory,{recursive:true,force:true});}
});
