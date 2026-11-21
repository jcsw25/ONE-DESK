'use strict';
/** OFFLINE fixtures: no actual Hermes or exchange orders. ONE DESK 8.5.2 CEO board-orders integration. */
const {test}=require('node:test'),assert=require('node:assert/strict');
const crypto=require('node:crypto'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {create,validateDimonOrder}=require('../institution/derivativesExecutionV705');
const marketMod=require('../derivativesMarketV704'),paperMod=require('../derivativesPaperV704');
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const NAMES=['Alpha','Sigma','Delta','Vega','Axiom','Chloe','Rachel','Dimon'];
function fixture(t,{reply=null,marketChange=false,gatewayFailure=false,missingReceipt=false}={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'one-desk-ceo-v852-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 let now=Date.now(),calls=[];
 const q=(symbol='BTC',mark=100)=>marketMod.validateSnapshot(
  [{universe:[{name:symbol,szDecimals:4,maxLeverage:40}]},[{markPx:String(mark),oraclePx:String(mark+.01),funding:'0.000012',openInterest:'50000',dayNtlVlm:'10000000'}]],
  {coin:symbol,time:now-700,levels:[[{px:String(mark-.1),sz:'50000'}],[{px:String(mark+.1),sz:'50000'}]]},symbol,now);
 const paper=paperMod.create({file:path.join(dir,'paper.json'),now:()=>now});paper.control(true);
 const meeting={id:'v70-'+crypto.randomUUID(),status:'complete',digest:'fixture-final-meeting',originationId:'fixture-case',participants:NAMES,
  agenda:{symbol:'BTC',horizon:'1d',id:'btc-liquidity'},endedAt:new Date(now-1000).toISOString(),evidence:{digest:'fixture-evidence',asOf:new Date(now-1000).toISOString(),observations:[{status:'VERIFIED'}],price:{value:100}},
  decision:{direction:'LONG',subjectiveConfidencePct:60,ceoReceiptId:'fixture-Dimon',cioReceiptId:'fixture-Rachel',long:8,short:0,agreementPct:100,tradeApproved:false},rounds:{}};
 for(const phase of ['opening','challenge','response','final'])meeting.rounds[phase]=NAMES.map((agent,i)=>{
  const text='FIXTURE_'+phase+'_'+agent;return {agent,status:'complete',messageId:'fixture-'+(phase==='final'?'':phase+'-')+agent,
   text,replySha256:sha(text),...(phase==='opening'||phase==='final'?{ballot:{direction:'LONG',confidence:agent==='Dimon'?60:52,thesis:'Offline-only evidence. Not a verified market thesis.',uncertainty:'Unknown',evidenceRefs:['fixture-evidence']}}:{})};});
 // CEO and CIO IDs in decision must exactly match the final-round receipt IDs.
 const committee={get:id=>id===meeting.id?structuredClone(meeting):null,status:()=>({running:false})};
 const market={quote:async s=>q(s,marketChange&&calls.length?102:100)};
 const respond=async(agent,prompt,_files,emit)=>{calls.push({agent,prompt});if(gatewayFailure)throw Error('OFFLINE_GATEWAY_INTERRUPTED');
  const out=reply||{verdict:'DIRECT_ORDER',market:'BTC',side:'LONG',notionalUsd:500,leverage:2,stopPct:1,takePct:2,
   reason:'Offline fixture of a CEO research-directed paper order, not a prediction or exchange execution.',evidenceRefs:[q('BTC').sourceDigest]};
  emit({type:'done',message:{id:missingReceipt?null:'fixture-dimon-order-1',status:'complete',content:JSON.stringify(out),at:new Date(now).toISOString(),modelEvidence:{fixture:true}}});};
 const make=()=>create({file:path.join(dir,'candidate.json'),now:()=>now,committee,perpMarket:market,perpPaper:paper,
  spotPaper:{summary:()=>({balanceUsd:99779,positions:[],orders:[],startingUsd:100000})},respond,ready:()=>true});
 async function setup(){const s=make(),result=await s.propose({meetingId:meeting.id,mode:'MODE_B_DERIVATIVES',approval:'CREATE V705 RESEARCH CANDIDATE'});return {s,id:result.original.id};}
 async function dimon(){const {s,id}=await setup();s.dimonDirective(id,{approval:'AUTHORISE ONE DIMON HERMES ORDER CALL',mode:'MODE_B_DERIVATIVES'});await s.waitForReview();return {s,id};}
 const paperApproval={mode:'MODE_B_DERIVATIVES',approval:'AUTHORISE ONE DIMON DIRECTED PAPER ORDER'};
 return {paper,q,calls,make,setup,dimon,paperApproval,meeting,advance:delta=>{now+=delta}};
}
test('CEO directive remains board-derived, no free unauthorised Hermes calls or order creation',async t=>{
 const f=fixture(t),{s,id}=await f.setup();assert.equal(f.calls.length,0);assert.equal(f.paper.summary().orders.length,0);
 assert.throws(()=>s.dimonDirective(id,{mode:'MODE_B_DERIVATIVES'}),/ONE_DIMON_MODEL_APPROVAL/);
 await assert.rejects(s.executeDimonPaper(id,f.paperApproval),/VALIDATED_DIMON_ORDER/);
 assert.equal(f.paper.summary().orders.length,0);assert.equal(f.calls.length,0);
});
test('one completed Dimon receipt authorises bounded CEO terms without Meridian or Circuit model calls',async t=>{
 const f=fixture(t),{s,id}=await f.dimon(),c=s.audit(id);
 assert.equal(f.calls.length,1);assert.deepEqual(f.calls.map(x=>x.agent),['Dimon']);
 assert.equal(c.status,'CEO_ORDER_READY');assert.equal(c.reviews.length,1);assert.equal(c.reviews[0].agent,'Dimon');
 assert(c.reviews[0].receipt.testFixture);assert.equal(c.plan.notionalUsd,500);assert.equal(c.plan.leverage,2);
 assert.equal(c.plan.stopLossZoneUsd,99);assert.equal(c.plan.takeProfitZoneUsd,102);
 assert.equal(f.paper.summary().orders.length,0);assert.match(f.calls[0].prompt,/Board meeting/);
});
test('separate Owner consent and deterministic financial risk produce exactly one CEO-directed fictional order',async t=>{
 const f=fixture(t),{s,id}=await f.dimon();await assert.rejects(s.executeDimonPaper(id,{mode:'MODE_B_DERIVATIVES'}),/SEPARATE_OWNER_PAPER_ORDER_APPROVAL/);
 const r=await s.executeDimonPaper(id,f.paperApproval);assert.equal(r.status,'PAPER_FILLED');
 const orders=f.paper.summary().orders;assert.equal(orders.length,1);const o=orders[0];
 assert.equal(o.source,'AUTHORISED_HERMES_DERIVATIVES_PAPER');assert.equal(o.researchLink.meetingId,f.meeting.id);
 assert.equal(o.researchLink.ceoOrderReceiptId,'fixture-dimon-order-1');assert.equal(o.researchLink.meridianReceiptId,null);
 assert.equal(o.researchLink.circuitReceiptId,null);assert.equal(o.researchLink.executorRole,'ORDER_TRANSMISSION_ONLY_NO_MODEL_VOTE');
 assert.equal(o.researchLink.paperAccount,'MODE_B_DERIVATIVES');assert.equal(f.paper.audit().reconciliation.status,'RECONCILED');
 const opened=f.paper.summary().positions.find(p=>p.symbol==='BTC');assert(Math.abs(opened.stop-99)<.000001);assert(Math.abs(opened.take-102)<.000001);
 assert.equal(f.calls.length,1);assert.equal(s.candidateList()[0].executionAuthority,'DIMON_CEO');
 assert.equal(s.accounts().modeA.balanceUsd,99779);
});
test('same approved candidate cannot create a duplicate order across refresh, restart or extra clicks',async t=>{
 const f=fixture(t),{s,id}=await f.dimon();await s.executeDimonPaper(id,f.paperApproval);const before=f.paper.summary().balanceUsd;
 const same=await s.executeDimonPaper(id,f.paperApproval);assert.equal(same.duplicate,true);
 const restarted=f.make();const recovered=await restarted.executeDimonPaper(id,f.paperApproval);
 assert.equal(recovered.duplicate,true);assert.equal(f.paper.summary().orders.length,1);assert.equal(f.paper.summary().balanceUsd,before);
 assert.equal(f.calls.length,1);
});
test('Dimon can decline without order; no extra agents are asked',async t=>{
 const f=fixture(t,{reply:{verdict:'NO_TRADE',reason:'Recorded fixture indicates unavailable data and no defensible entry.'}}),{s,id}=await f.dimon();
 assert.equal(s.audit(id).status,'NO_TRADE');assert.equal(f.calls.length,1);assert.equal(f.paper.summary().orders.length,0);
 await assert.rejects(s.executeDimonPaper(id,f.paperApproval),/VALIDATED_DIMON_ORDER/);
});
for(const [name,mutate] of [
 ['wrong board direction',v=>({...v,side:'SHORT'})],['different market',v=>({...v,market:'ETH'})],
 ['over 5x cap',v=>({...v,leverage:50})],['oversized notional',v=>({...v,notionalUsd:20000})],
 ['unverified evidence',v=>({...v,evidenceRefs:['fake']})],['missing stop/take zones',v=>({...v,stopPct:null})]]){
 test('invalid CEO instruction '+name+' never creates a paper order',async t=>{
  const f0=fixture(t),base={verdict:'DIRECT_ORDER',market:'BTC',side:'LONG',notionalUsd:500,leverage:2,stopPct:1,takePct:2,
   reason:'Recorded synthetic fixture does not establish any profit or executable liquidity.',evidenceRefs:[f0.q('BTC').sourceDigest]};
  // Validate before a potentially billed call so there is no false model completion.
  assert.throws(()=>validateDimonOrder(mutate(base),{market:'BTC',direction:'LONG'},f0.q('BTC')),/V852_/);
 });
}
test('failure or missing authentic Dimon receipt remains NEEDS_REVIEW and never retries after restart',async t=>{
 for(const settings of [{gatewayFailure:true},{missingReceipt:true}]){
  const f=fixture(t,settings),{s,id}=await f.dimon();assert.equal(s.audit(id).status,'NEEDS_REVIEW');
  const restored=f.make();assert.equal(restored.audit(id).status,'NEEDS_REVIEW');assert.equal(f.paper.summary().orders.length,0);assert.equal(f.calls.length,1);
 }
});
test('changed market reference refuses to silently shift Dimon stop/target zones',async t=>{
 const f=fixture(t,{marketChange:true}),{s,id}=await f.dimon();
 assert.equal(s.audit(id).status,'CEO_ORDER_READY');await assert.rejects(s.executeDimonPaper(id,f.paperApproval),/MARKET_MOVED/);
 assert.equal(f.paper.summary().orders.length,0);
});
test('human manual orders retain separate attribution from CEO-institutional orders',async t=>{
 const f=fixture(t),{s,id}=await f.dimon();f.paper.submit({symbol:'SOL',side:'SHORT',type:'MARKET',notionalUsd:300,leverage:2,stopPct:1,takePct:2,clientOrderId:'owner-sol-manual'},f.q('SOL'));
 await s.executeDimonPaper(id,f.paperApproval);const orders=f.paper.summary().orders;
 assert.equal(orders.find(o=>o.symbol==='SOL').source,'OWNER_MANUAL');assert.equal(orders.find(o=>o.symbol==='SOL').researchLink,null);
 assert.equal(orders.find(o=>o.symbol==='BTC').researchLink.ceoOrderReceiptId,'fixture-dimon-order-1');
 assert.equal(f.paper.audit().reconciliation.status,'RECONCILED');
});
test('trading desk Ask Dimon directly dispatches a real-service request instead of only filling a textbox',()=>{
 const js=fs.readFileSync(path.join(__dirname,'../public/trading-desk-v707.js'),'utf8');
 const html=fs.readFileSync(path.join(__dirname,'../public/derivatives-terminal-v704.html'),'utf8');
 const ui=fs.readFileSync(path.join(__dirname,'../public/ceo-board-orders-v852.js'),'utf8');
 assert.match(js,/async function askDimonForPosition/);assert.match(js,/await request\('\/message'/);
 assert.match(js,/agent:'Dimon'/);assert.match(js,/focusPositionId:positionId/);assert.match(html,/id="ceoBoardOrders"/);
 assert.match(ui,/dimon-directive/);assert.match(ui,/dimon-paper/);assert(!/\/(?:api\/exchange|api\/broker|wallet-sign)\b/.test(ui));
});
