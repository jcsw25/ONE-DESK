'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('fs'),os=require('os'),path=require('path');
const {fixture}=require('./assetGraph.test');
const {create}=require('../investmentWorkbench');

const proposal=(evidenceId)=>({action:'watch',horizonDays:14,confidence:40,
 confidenceReason:'Source-backed figures are incomplete',
 thesis:'Monitor for new evidence; no trade is justified.',
 risks:['Missing current quote and other context'],
 changesMind:'A verified filing changes the revenue assessment',
 evidenceIds:[evidenceId],unverifiedClaims:[]});

test('independent investment stages persist and unresolved objections wait for materially new evidence',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-workbench-'));
 let clock=Date.parse('2026-11-16T04:00:00Z'), revenue=100, rawRef='raw-1', stage=0, revisions=0, retrievedAt=clock;
 const steps=['draft','challenge','answer','review','answer','review'];
 const pipeline={
  lookup:()=>[{id:'facts-1',kind:'facts',asset:'TSLA',status:'available',source:'https://sec.gov/',rawRef,stale:false,unavailable:false,fetchedAt:retrievedAt}],
  raw:()=>({raw:JSON.stringify({...fixture(),cik:1318605,facts:{'us-gaap':{
    RevenueFromContractWithCustomerExcludingAssessedTax:{units:{USD:[{val:revenue,end:'2026-09-30',start:'2026-07-01',filed:'2026-11-01',form:'10-Q',accn:'a-1'}]}}
  }}})})
 };
 let wb;
 const request=async(_url,opts)=>{
  const expected=steps[stage++];
  assert.match(JSON.parse(opts.body).messages[0].content,new RegExp('Stage: '+expected));
  const id=wb.graph('TSLA').metrics.revenue.id;
  const output=expected==='draft'?proposal(id)
   :expected==='challenge'?{text:'Is recent revenue comparable and sufficient?',requiresMoreResearch:true}
   :expected==='answer'?{text:'The review depends on the newly supplied evidence.',revision:proposal(id)}
   :{resolved:stage===6,reason:stage===6?'New filing value supplies the requested change':'Original evidence is insufficient'};
  if(expected==='answer')revisions++;
  return {ok:true,json:async()=>({message:{content:JSON.stringify(output)}})};
 };
 try{
  wb=create({directory,pipeline,request,canWork:()=>true,now:()=>clock});
  for(let i=0;i<4;i++){await wb.tick();clock+=61000;}
  assert.equal(stage,4);
  const card=wb.snapshot().cards[0];
  assert.equal(card.status,'Research required');
  assert.match(card.researchRequest.reason,/insufficient/);
  assert.throws(()=>wb.cards.decide(card.id,'anything','Approved','go'),/authentication/);
  // The worker does not pretend a repeated inference or unchanged retrieval fixes research gaps.
  clock+=400000;await wb.tick();assert.equal(stage,4);
  // A refreshed ingestion artifact alone is not a new financial fact.
  rawRef='raw-refreshed';retrievedAt=clock;clock+=400000;await wb.tick();assert.equal(stage,4);
  rawRef='raw-2';revenue=130;clock+=400000;retrievedAt=clock;
  await wb.tick();assert.equal(stage,5);
  assert.equal(wb.snapshot().cards[0].status,'Under debate');
  clock+=61000;await wb.tick();assert.equal(stage,6);
  assert.equal(wb.snapshot().cards[0].status,'Ready for Owner');
  assert.equal(revisions,2);
  assert.ok(wb.snapshot().cards[0].history.some(e=>e.type==='research_resumed'));
  const saved=require('../recommendations').create({directory,graph:asset=>wb.graph(asset),now:()=>clock});
  assert.equal(saved.snapshot()[0].status,'Ready for Owner');
  assert.equal(wb.snapshot().trading,'OFF');
 }finally{fs.rmSync(directory,{recursive:true,force:true});}
});
