'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const audit=require('../institution/decisionAuditV65');
const verification=require('../institution/paperVerificationV66');
const comparison=require('../institution/researchComparisonV67');
const proactive=require('../institution/proactiveAgentsV64');
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'ld-v68-test-'));
const stamp='2026-11-19T01:01:00.000Z';
const evidence=[{citation:'LIVE-1',provider:'Official test fixture',url:'https://www.sec.gov/example',sha256:'a'.repeat(64),retrievedAt:stamp,excerpt:'Synthetic primary-source fixture for offline testing; not current live data.'}];
const meeting={id:'committee-111111-abcdef12',status:'complete',origination:{opportunityId:'opp-111111-abcd1234'},agenda:{symbol:'BTC',name:'BTC research',question:'BTC LONG or SHORT research?',horizon:'1–7 days',catalyst:'Test'},
 createdAt:Date.parse(stamp),endedAt:Date.parse(stamp)+1000,evidence,turns:[{name:'Dimon',status:'complete',messageId:'r1',replySha256:'c'.repeat(64),vote:{direction:'LONG',confidence:50},text:'CEO FINAL DIRECTION: LONG'}],decision:{stance:'LONG',decisionAuthority:'Dimon'}};
const opportunity={id:'opp-111111-abcd1234',meetingId:meeting.id,market:'BTC',status:'decision-recorded',question:'Review public liquidity evidence',assignedAnalyst:'Delta',sources:evidence,review:[{agent:'Sophia',status:'complete',receiptId:'h1'}],dossier:{participants:['Dimon']}};
test('case view joins by actual IDs, records missing receipts rather than fabricating them',()=>{
 const service=audit.create({opportunityService:{db:{proposals:[opportunity]}},committeeService:{records:new Map([[meeting.id,meeting]])},paperDeskService:{db:{offers:[],trades:[]}}});
 const r=service.get(opportunity.id);assert.equal(r.links.meetingId,meeting.id);assert.equal(r.gates.ceoDirected,true);assert.equal(r.gates.paperOfferRecorded,false);assert.equal(r.receipts.committee[0].independentlyAttested,false);assert.equal(service.get('nonexistent'),null);
});
test('unlinked manual meeting is correctly labelled as non-originated',()=>{
 const r=audit.compose({meeting:{...meeting,origination:null},paper:{offer:null,trades:[]}});assert(r.anomalies.includes('MANUAL_OR_UNLINKED_MEETING'));assert.equal(r.gates.originated,false);
});
test('invalid votes remain visible in owner audit, not silently converted to consensus',()=>{
 const r=audit.compose({opportunity,meeting:{...meeting,turns:[...meeting.turns,{name:'Sophia',status:'complete',messageId:'r2',text:'No parseable ballot'}]},paper:{offer:null,trades:[]}});
 assert(r.anomalies.includes('INVALID_BALLOTS_RETAINED'));assert.equal(r.meeting.turns.at(-1).invalidVote,true);
});
test('reconciliation recomputes fees, gross and net for a synthetic closed paper position',()=>{
 const t={id:'test',mode:'QUOTE_BASED_FICTIONAL_PAPER_MARKET_ORDER',direction:'LONG',quantity:10,entryPrice:100,notional:1000,entryFeeUsd:1,marginLeverage:1,borrowedLeveragePct:0,
  entryQuote:{symbol:'BTC',provider:'Coinbase Exchange public ticker',at:'2026-11-19T00:00:00.000Z',realBrokerFill:false},
  marks:[{at:'2026-11-19T00:00:00.000Z',price:100},{at:'2026-11-19T00:01:00.000Z',price:110}],
  openedAt:'2026-11-19T00:00:00.000Z',closedAt:'2026-11-19T00:01:00.000Z',status:'CLOSED',exitQuote:{at:'2026-11-19T00:01:00.000Z',realBrokerFill:false},
  exitPrice:110,exitFeeUsd:1.1,borrowCostUsd:0,realizedGrossUsd:100,realizedNetUsd:97.9,closeReason:'TAKE_PROFIT'};
 assert.equal(verification.verifyTrade(t).status,'CLOSED_RECONCILED');t.realizedNetUsd=1000;assert(verification.verifyTrade(t).issues.includes('NET_PNL_MISMATCH'));
});
test('duplicate ticker timestamps are rejected as evidence of newer market movement',()=>{
 const v=verification.verifyTrade({id:'t',direction:'LONG',mode:'QUOTE_BASED_FICTIONAL_PAPER_MARKET_ORDER',quantity:1,entryPrice:100,notional:100,entryFeeUsd:0.1,marginLeverage:1,borrowedLeveragePct:0,
 entryQuote:{at:stamp,realBrokerFill:false,provider:'Coinbase Exchange public ticker'},marks:[{at:stamp,price:100},{at:stamp,price:110}],status:'OPEN'});
 assert(v.issues.includes('REPEATED_OR_NONMONOTONIC_QUOTE_TIMESTAMPS'));
});
test('retrospective comparison refuses model spending without explicit owner consent',async()=>{
 const service=comparison.create({directory:tmp(),meetingService:{get:()=>meeting},sendAgent:async()=>{},connectionReady:()=>true});
 await assert.rejects(service.compare(meeting.id),/OWNER_BENCHMARK_COST/);
 assert.equal(service.status().comparisons.length,0);
});
test('comparison stores four genuinely completed fixture receipts but never calls this out of sample alpha',async()=>{
 const dir=tmp();let calls=0;
 const send=async(name,prompt,emit)=>{calls++;assert.match(prompt,/ARCHIVED FROZEN SOURCES/);emit({type:'start'});emit({type:'done',message:{id:'receipt-'+calls,status:'complete',content:`THESIS: [LIVE-1] Example evidence matters.\nCOUNTERCASE: Other possibility.\nINVALIDATION: Observed reversal.\nHORIZON: 1–7 days\nUNCERTAINTY: Missing volatility.\nDIRECTIONAL VOTE: LONG\nVOTE CONFIDENCE: 55%`}});};
 const service=comparison.create({directory:dir,meetingService:{get:id=>id===meeting.id?meeting:null},sendAgent:send,connectionReady:()=>true});
 const r=await service.compare(meeting.id,{approval:'AUTHORISE FOUR RETROSPECTIVE HERMES CALLS'});
 assert.equal(calls,4);assert.equal(r.status,'complete');assert.equal(r.metrics.singleAgentValid,1);assert.equal(r.metrics.smallPanelValid,3);assert.equal(r.metrics.predictiveAdvantage,'NOT_ESTABLISHED');
 const reopened=comparison.create({directory:dir,meetingService:{get:()=>meeting},connectionReady:()=>false});assert.equal(reopened.get(r.id).results.length,4);
 await assert.rejects(reopened.compare(meeting.id,{approval:'AUTHORISE FOUR RETROSPECTIVE HERMES CALLS'}),/HERMES_GATEWAY_NOT_READY/);
});
test('proactive research queues durable sourced follow-ups without any automatic additional model cost',async()=>{
 const dir=tmp(),clock=Date.parse(stamp);let calls=0;
 const service=proactive.create({directory:dir,now:()=>clock,gather:async()=>({status:'covered',at:stamp,items:evidence}),respond:async(name,prompt,emit)=>{calls++;emit({type:'start'});emit({type:'done',message:{id:'receipt'+calls,status:'complete',content:'OBSERVATION: [LIVE-1] Monitor this issue.\nMARKET: SPY\nINVESTMENT QUESTION: What changed in macro expectations?\nPEER REVIEWER: NONE\nPEER CHALLENGE: NONE\nLEARNING CANDIDATE: NONE\nEVIDENCE LIMITATION: More high-quality independent source evidence is required before confidence rises.'}});},ready:()=>true,autoTimer:false});
 service.configure({enabled:true,approval:'AUTHORISE PROACTIVE HERMES RESEARCH',intervalHours:1,agentsPerCycle:1,maxDailyCalls:5,maxDailySources:5,peerReviewEnabled:false});
 await service.tick({force:true});assert.equal(calls,1);assert.equal(service.db.followUps.length,1);assert.equal(service.db.followUps[0].status,'pending');assert(Date.parse(service.db.followUps[0].dueAt)>clock);
 const restored=proactive.create({directory:dir,now:()=>clock,ready:()=>true,autoTimer:false});assert.equal(restored.status().enabled,false);assert.equal(restored.db.followUps[0].status,'pending');
});
test('core UI and backend exposes decision provenance and paper verification routes',()=>{
 const base=path.join(__dirname,'..');const server=fs.readFileSync(path.join(base,'server.js'),'utf8');const page=fs.readFileSync(path.join(base,'public','decision-audit-v68.html'),'utf8');
 for(const m of ['decisionAuditV65','paperVerificationV66','researchComparisonV67'])assert(server.includes(m));
 assert(page.includes('Decision register'));assert(page.includes('Hourly Meeting'));assert(page.includes('Trading Desk'));
});
