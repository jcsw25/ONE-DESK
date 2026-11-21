'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {auditSnapshot,create}=require('../institution/greyPerformanceV69');
const {messengerRoster,allowed,makePrompt}=require('../hermesMessaging');
const dir=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-grey-'));
const meeting=(id='committee-20261119-12345678',extra={})=>({id,createdAt:Date.now()-500000,status:'complete',agenda:{symbol:'BTC'},origination:{opportunityId:'opportunity-12345'},evidence:[{sha256:'a'.repeat(64)}],participants:['Alpha','Rachel','Dimon'],turns:[{name:'Alpha',status:'complete',vote:{direction:'LONG',confidence:70,evidenceRefs:[1]}},{name:'Rachel',status:'complete',vote:{direction:'LONG',confidence:65,evidenceRefs:[1]}},{name:'Dimon',status:'complete',vote:{direction:'LONG',confidence:60,evidenceRefs:[1]}}],decision:{stance:'LONG',confidencePct:61,decisionAuthority:'Dimon'},...extra});
function fakeServices(rows=[meeting()],trades=[]){return {committeeService:{records:new Map(rows.map(x=>[x.id,x]))},paperDeskService:{db:{trades,offers:[]},verify:()=>true}};}
test('Grey is a genuine Messenger-eligible role, not a fake roster seat or paper executive',()=>{
 assert.equal(allowed('Grey'),true);assert.equal(allowed('Hale'),false);assert.equal(messengerRoster.find(x=>x.name==='Grey').role,'Independent Investment Performance Auditor');
 const prompt=makePrompt('Grey','Please review this case',[],true);
 assert.match(prompt,/TRUSTED LUNA DESK PERFORMANCE AUDITOR/);assert.match(prompt,/not a committee voter|cannot edit|cannot change risk controls/i);
 assert.match(prompt,/no direct live auditing/i);
});
test('read-only snapshot refuses to invent paper wins, causal expertise or calibrated probability',()=>{
 const s=auditSnapshot({meetings:[meeting()],trades:[],offers:[]});assert.equal(s.counts.meetings,1);assert.equal(s.counts.closedSingleTradeCases,0);
 assert.equal(s.performance.empiricalCalibration,'NOT_AVAILABLE_FIXED_HORIZON_FORWARD_LABELS_REQUIRED');assert.equal(s.performance.statisticalInvestmentEdge,'NOT_ESTABLISHED');
 assert.ok(s.findings.find(x=>x.id==='NO_PROSPECTIVE_OUTCOMES'));assert.equal(s.cases[0].outcomeStatus,'NO_COMPLETED_PAPER_TRADE');
 assert.equal(s.agentParticipation[0].linkedOutcomeCases,0);
});
test('Grey identifies invalid votes, missing sources and unlinked meetings without rewriting case',()=>{
 const bad=meeting(undefined,{evidence:[],origination:null,turns:[{name:'Sophia',status:'complete',text:'I am uncertain',vote:null}]});
 const saved=JSON.stringify(bad),s=auditSnapshot({meetings:[bad]});assert.equal(s.counts.casesWithInvalidBallots,1);
 assert.ok(s.findings.some(x=>x.id==='INVALID_BALLOTS'));assert.ok(s.findings.some(x=>x.id==='UNLINKED_ORIGINATION'));assert.ok(s.findings.some(x=>x.id==='SOURCE_GAPS'));
 assert.equal(JSON.stringify(bad),saved);
});
test('Grey refuses paid requests without explicit Owner consent, and does not call model on empty data',async t=>{
 const folder=dir();t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));let sent=0;
 const x=create({directory:folder,ready:()=>true,autoTimer:false,sendAgent:async()=>{sent++},...fakeServices([],[])});
 assert.equal(x.status().enabled,false);
 await assert.rejects(x.review({}),/CONSENT/);
 assert.deepEqual(await x.review({approval:'AUTHORISE ONE GREY HERMES AUDIT'}),{skipped:'NO_RECORDED_CASES_TO_AUDIT',snapshotDigest:x.snapshot().digest});
 assert.equal(sent,0);assert.equal(x.db.reports.length,0);
});
test('Grey requires authentic completed gateway event, saves receipts and method proposals, no invented outcomes',async t=>{
 const folder=dir();t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));let calls=0;
 const x=create({directory:folder,ready:()=>true,autoTimer:false,...fakeServices(),sendAgent:async(name,prompt,emit)=>{
  calls++;assert.equal(name,'Grey');assert.match(prompt,/RECORD SNAPSHOT/);emit({type:'start'});emit({type:'model_receipt',receipt:{modelReported:'reported-test-model',providerReported:'fixture',costUsdReported:0.5}});
  emit({type:'done',message:{id:'gateway-completed-fixture',status:'complete',content:'FINDINGS: source-only meeting present [committee-20261119-12345678]\nRECOMMENDATION: validate one fresh BTC paper lifecycle with observed quotes\nEVIDENCE IDS: committee-20261119-12345678\nLIMITATIONS: no paper outcome; no alpha proven\nPRIORITY: HIGH'}});
 }});
 const r=await x.review({approval:'AUTHORISE ONE GREY HERMES AUDIT'});assert.equal(r.status,'complete');assert.equal(r.agent,'Grey');assert.equal(r.receiptId,'gateway-completed-fixture');assert.equal(calls,1);
 assert.equal(x.db.methodProposals.length,1);assert.equal(x.db.methodProposals[0].status,'unreviewed');
 assert.equal((await x.review({approval:'AUTHORISE ONE GREY HERMES AUDIT'})).skipped,'ALREADY_AUDITED_UNCHANGED_EVIDENCE');assert.equal(calls,1);
 assert.throws(()=>x.reviewMethod(x.db.methodProposals[0].id,{approval:'ACKNOWLEDGE TEST PROPOSAL',note:'bad'}),/NOTE_REQUIRED/);
 assert.equal(x.reviewMethod(x.db.methodProposals[0].id,{approval:'ACKNOWLEDGE TEST PROPOSAL',note:'Review prospective BTC lifecycle independently'}).status,'acknowledged-for-future-test');
 const y=create({directory:folder,ready:()=>true,autoTimer:false,...fakeServices()});assert.equal(y.db.reports.length,1);assert.equal(y.db.methodProposals.length,1);assert.equal(y.status().enabled,false);
});
test('Grey does not count missing or spoofed completions as observed agent work',async t=>{
 const folder=dir();t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
 const x=create({directory:folder,ready:()=>true,autoTimer:false,...fakeServices(),sendAgent:async(_n,_p,emit)=>emit({type:'done',message:{id:'invented',status:'complete',content:'I did research'}})});
 const r=await x.review({approval:'AUTHORISE ONE GREY HERMES AUDIT'});assert.equal(r.status,'failed');assert.match(r.error,/GENUINE_HERMES/);assert.equal(x.db.methodProposals.length,0);
});
test('Grey proactivity requires consent and does not auto-resume after restart, and integrity failures block read/write',async t=>{
 const folder=dir();t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
 const services=fakeServices();const x=create({directory:folder,ready:()=>true,autoTimer:false,...services});
 assert.throws(()=>x.configure({enabled:true,intervalHours:24,maxDailyCalls:1}),/CONSENT/);
 x.configure({enabled:true,approval:'AUTHORISE GREY DAILY AUDITS',intervalHours:24,maxDailyCalls:1});assert.equal(x.status().enabled,true);
 const y=create({directory:folder,ready:()=>true,autoTimer:false,...services});assert.equal(y.status().enabled,false);assert.equal(y.db.settings.enabled,false);
 const file=path.join(folder,'grey-state.json');fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('"maxDailyCalls": 1','"maxDailyCalls": 3'));
 const z=create({directory:folder,ready:()=>true,autoTimer:false,...services});assert.throws(()=>z.snapshot(),/INTEGRITY_FAILURE/);assert.throws(()=>z.configure({enabled:false}),/STORAGE_BLOCKED/);
});
test('Grey handles malformed model output as needs-review, without inventing a valid finding',async t=>{
 const folder=dir();t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
 const x=create({directory:folder,ready:()=>true,autoTimer:false,...fakeServices(),sendAgent:async(_n,_p,emit)=>{emit({type:'start'});emit({type:'done',message:{id:'one',status:'complete',content:'I think it will go up'}})}});
 const r=await x.review({approval:'AUTHORISE ONE GREY HERMES AUDIT'});assert.equal(r.status,'needs-review');assert.equal(x.db.methodProposals.length,0);
});
test('Grey is read-only and reports incomplete ongoing trade rather than a successful investment',()=>{
 const m=meeting();const t={id:'mock',meetingId:m.id,status:'OPEN',direction:'LONG',quantity:1,entryPrice:100,notional:100,marginLeverage:1,borrowedLeveragePct:0,mode:'QUOTE_BASED_FICTIONAL_PAPER_MARKET_ORDER',entryQuote:{at:new Date().toISOString(),provider:'fixture',realBrokerFill:false},marks:[{price:100,at:new Date().toISOString()}]};
 const prior=JSON.stringify(t),snapshot=auditSnapshot({meetings:[m],trades:[t]});assert.equal(snapshot.counts.closedSingleTradeCases,0);assert.equal(snapshot.counts.openFictionalTrades,1);assert.equal(JSON.stringify(t),prior);assert.equal(snapshot.cases[0].outcomeStatus,'PARTIAL_OR_UNVERIFIABLE_PAPER');
});
test('Grey only credits a singly linked reconciled closed fictional trade; retains association, not causal credit',()=>{
 const m=meeting();const tr={id:'trade-test',meetingId:m.id,offerId:'offer-1234',mode:'QUOTE_BASED_FICTIONAL_PAPER_MARKET_ORDER',direction:'LONG',quantity:10,entryPrice:100,notional:1000,entryFeeUsd:1,marginLeverage:1,borrowedLeveragePct:0,
  entryQuote:{symbol:'BTC',provider:'Coinbase fixture',at:'2026-11-19T00:00:00.000Z',realBrokerFill:false},marks:[{at:'2026-11-19T00:00:00.000Z',price:100},{at:'2026-11-19T00:01:00.000Z',price:110}],
  openedAt:'2026-11-19T00:00:00.000Z',closedAt:'2026-11-19T00:01:00.000Z',status:'CLOSED',exitQuote:{at:'2026-11-19T00:01:00.000Z',realBrokerFill:false},exitPrice:110,exitFeeUsd:1.1,borrowCostUsd:0,realizedGrossUsd:100,realizedNetUsd:97.9,closeReason:'TAKE_PROFIT'};
 const s=auditSnapshot({meetings:[m],trades:[tr]});assert.equal(s.counts.closedSingleTradeCases,1);assert.equal(s.counts.reconciledClosedTradeRecords,1);assert.equal(s.performance.simulatedNetUsdFromSingleLinkedReconciledClosedCases,97.9);
 assert.equal(s.performance.positiveTradeFractionMinimum30,null);assert.equal(s.agentParticipation.find(x=>x.agent==='Alpha').linkedOutcomeCases,1);assert.match(s.agentParticipation[0].interpretation,/NOT_CAUSAL/);
 const double=auditSnapshot({meetings:[m],trades:[tr,{...tr,id:'trade-2'}]});assert.equal(double.counts.closedSingleTradeCases,0);assert.equal(double.performance.simulatedNetUsdFromSingleLinkedReconciledClosedCases,0);
 const tampered=auditSnapshot({meetings:[m],trades:[{...tr,realizedNetUsd:999}]});assert.equal(tampered.counts.closedSingleTradeCases,0);assert.ok(tampered.findings.some(x=>x.id==='PAPER_LEDGER_FAILURE'));
});
test('Grey rejects unsupported evidence IDs in a genuine model response as needs-review',async t=>{
 const folder=dir();t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
 const x=create({directory:folder,ready:()=>true,autoTimer:false,...fakeServices(),sendAgent:async(_n,_p,emit)=>{emit({type:'start'});emit({type:'done',message:{id:'one',status:'complete',content:'FINDINGS: 1 case\nRECOMMENDATION: test whether source freshness improves future case quality\nEVIDENCE IDS: made-up-case-666\nLIMITATIONS: source-only historical counts'}})}});
 const r=await x.review({approval:'AUTHORISE ONE GREY HERMES AUDIT'});assert.equal(r.status,'needs-review');assert.equal(r.error,'GREY_UNVERIFIED_EVIDENCE_IDS');assert.equal(x.db.methodProposals.length,0);
});
test('Grey paid call cap counts a failed call; cannot silently retry or call while off',async t=>{
 const folder=dir();t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));let calls=0;
 const x=create({directory:folder,ready:()=>true,autoTimer:false,...fakeServices(),sendAgent:async()=>{calls++;throw Error('Hermes down')}});
 assert.equal((await x.tick()),null);
 const r=await x.review({approval:'AUTHORISE ONE GREY HERMES AUDIT'});assert.equal(r.status,'failed');assert.equal(calls,1);
 await assert.rejects(x.review({approval:'AUTHORISE ONE GREY HERMES AUDIT'}),/GREY_DAILY_COST_CAP/);assert.equal(calls,1);
});
