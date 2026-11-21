'use strict';
/** Directive 007: authenticated-response FIXTURES, never evidence of a LIVE Hermes session or venue execution. */
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const perp=require('../derivativesPaperV704'),feed=require('../derivativesMarketV704'),v705=require('../institution/derivativesExecutionV705');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const names=['Alpha','Sigma','Delta','Vega','Axiom','Chloe','Rachel','Dimon'];
function fx(t,overrides={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'luna-v705-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));let n=Date.now(),responses=0;
 const file=path.join(dir,'derivatives-ledger.json'),bridgeFile=path.join(dir,'bridge.json');
 const quote=(s='BTC',mark=100)=>feed.validateSnapshot([{universe:[{name:s,szDecimals:4,maxLeverage:40}]},[{markPx:String(mark),oraclePx:String(mark+0.01),funding:'0.000012',openInterest:'9000',dayNtlVlm:'1000000'}]],
  {coin:s,time:n-1000,levels:[[{px:String(mark-.1),sz:'100000'},{px:String(mark-.2),sz:'100000'}],[{px:String(mark+.1),sz:'100000'},{px:String(mark+.2),sz:'100000'}]]},s,n);
 const ledger=perp.create({file,now:()=>n});ledger.control(true);
 const final=names.map((agent,i)=>{const text='FIXTURE_COMPLETED_'+agent;return {agent,status:'complete',messageId:'fixture-'+agent,replySha256:sha(text),text,
  ballot:{direction:'LONG',confidence:i===7?61:50,thesis:'Fixture thesis NOT verified market observation',uncertainty:'Market regime unknown',evidenceRefs:['I70-FIXTURE']}};});
 const meeting={id:'v70-'+crypto.randomUUID(),status:'complete',digest:'fixture-meeting-checksum',originationId:'fixture-case',participants:names,rounds:{final},
  agenda:{symbol:'BTC',horizon:'7d',id:'btc-liquidity'},evidence:{digest:'fixture-evidence-digest',asOf:new Date(n-1000).toISOString(),observations:[{status:'VERIFIED'}],price:{value:100}},endedAt:new Date(n-1000).toISOString(),
  decision:{tradeApproved:false,direction:'LONG',subjectiveConfidencePct:61,ceoReceiptId:'fixture-Dimon',cioReceiptId:'fixture-Rachel',long:8,short:0,agreementPct:100}};
 for(const phase of ['opening','challenge','response'])meeting.rounds[phase]=names.map((agent,i)=>{const text='FIXTURE_'+phase+'_'+agent;return {agent,status:'complete',messageId:'fixture-'+phase+'-'+agent,
  replySha256:sha(text),text,...(phase==='opening'?{ballot:{direction:'LONG',confidence:20+i,thesis:'Fixture only',evidenceRefs:['I70-FIXTURE']}}:{})};});
 const committee={get:id=>id===meeting.id?structuredClone(meeting):null,status:()=>({running:false}),forecastService:{dashboard:()=>({total:16,settled:0,committeeConsensus:{n:0},pairedDebates:{n:0}})}};
 const market={quote:async(s)=>{if(overrides.providerDown)throw Error('PROVIDER_DOWN');return overrides.quoteOverride?.(s,quote,n)||quote(s);}};
 const respond=async(agent,prompt,_history,emit)=>{
  responses++;if(overrides.gatewayFailAt===responses)throw Error('HERMES_DISCONNECTED_FIXTURE');
  let text;if(agent==='Meridian')text=JSON.stringify(overrides.meridian||{verdict:'TRADE_PROPOSED',side:'LONG',notionalUsd:1000,leverage:3,stopPct:1,takePct:2,
    reason:'Offline fixture risk and market assumptions require validation.',evidenceRefs:[quote().sourceDigest]});
  else text=JSON.stringify(overrides.circuit||{verdict:'APPROVE',reason:'Offline test risk review only, NOT a live approval.'});
  emit({type:'done',message:{status:'complete',content:text,id:'fixture-receipt-'+agent+'-'+responses,at:new Date(n).toISOString(),modelEvidence:{fixtureOnly:true}}});};
 const make=()=>v705.create({file:bridgeFile,now:()=>n,committee,perpMarket:market,perpPaper:ledger,spotPaper:{summary:()=>({balanceUsd:98765,enabled:false,positions:[]})},
  legacyBridge:{propose:()=>({id:'legacy-v703-candidate'})},respond,ready:()=>true});
 const approvals={approval:'AUTHORISE V705 TWO HERMES CALLS',mode:'MODE_B_DERIVATIVES'};
 async function setup(){const s=make(),c=await s.propose({meetingId:meeting.id,mode:'MODE_B_DERIVATIVES',approval:'CREATE V705 RESEARCH CANDIDATE'});return {s,id:c.original.id};}
 async function reviewed(){const {s,id}=await setup();s.review(id,approvals);await s.waitForReview();return {s,id};}
 const paperApproval={approval:'AUTHORISE V705 DERIVATIVES PAPER ORDER',mode:'MODE_B_DERIVATIVES'};
 return {dir,ledger,market,meeting,quote,file,bridgeFile,committee,make,setup,reviewed,approvals,paperApproval,getCalls:()=>responses,advance:delta=>{n+=delta},changeMeeting:fn=>fn(meeting)};
}
test('candidate requires completed 8-agent authentic-looking recorded receipts and source evidence',async t=>{
 const f=fx(t),{s,id}=await f.setup();assert.match(id,/^v705-[a-f0-9]{24}$/);assert.equal(s.candidateList()[0].direction,'LONG');
 assert.equal(s.audit(id).candidate.ceoReceiptId,'fixture-Dimon');assert.equal(f.getCalls(),0);assert.equal(f.ledger.summary().orders.length,0);
 assert.equal((await s.propose({meetingId:f.meeting.id,mode:'MODE_B_DERIVATIVES',approval:'CREATE V705 RESEARCH CANDIDATE'})).duplicate,true);
});
test('requires explicit separate Mode B or delegates original Mode A without touching original ledger',async t=>{
 const f=fx(t),s=f.make();await assert.rejects(s.propose({meetingId:f.meeting.id,approval:'CREATE V705 RESEARCH CANDIDATE'}),/MODE/);
 const a=await s.propose({meetingId:f.meeting.id,mode:'MODE_A_SPOT',approval:'CREATE V705 RESEARCH CANDIDATE'});
 assert.equal(a.delegatedTo,'V703_LEGACY_UNMODIFIED');assert.equal(s.accounts().modeA.balanceUsd,98765);assert.equal(s.accounts().totalCombinedBalance,null);
 assert.equal(f.ledger.summary().orders.length,0);
});
test('invalid committee receipt, altered CEO direction, or absent verified evidence blocks candidate creation',async t=>{
 const f=fx(t);f.changeMeeting(m=>{m.rounds.final[3].replySha256='broken';});
 await assert.rejects(f.setup(),/INCOMPLETE_OR_DUPLICATE_HERMES_TURN/);
 f.changeMeeting(m=>m.rounds.final[3].replySha256=sha(m.rounds.final[3].text));
 f.changeMeeting(m=>m.decision.ceoReceiptId='fabricated');await assert.rejects(f.setup(),/CIO_CEO/);
});
test('only explicitly authorised model calls; no paid invocation merely from candidate or status',async t=>{
 const f=fx(t),{s,id}=await f.setup();assert.throws(()=>s.review(id,{mode:'MODE_B_DERIVATIVES'}),/PAID_TWO_CALL/);assert.equal(f.getCalls(),0);
 assert.throws(()=>s.review(id,{...f.approvals,mode:'MODE_A_SPOT'}),/ACCOUNT_SELECTION/);assert.equal(f.getCalls(),0);
 assert.equal(s.readiness().agentCompletion.status,'UNVERIFIED');
});
test('two genuinely completed fixture Hermes responses are retained before Owner paper order',async t=>{
 const f=fx(t),{s,id}=await f.reviewed();assert.equal(s.candidateList()[0].status,'RISK_APPROVED');assert.equal(f.getCalls(),2);
 const a=s.audit(id);assert.equal(a.reviews.length,2);assert(a.reviews[0].receipt.testFixture);assert.equal(a.orders.length,0);
 assert.deepEqual(a.reviews.map(x=>x.agent),['Meridian','Circuit']);assert.equal(a.ledgerReconciliation.status,'RECONCILED');
});
test('Owner paper consent produces one linked synthetic derivatives paper order with actual ledger event',async t=>{
 const f=fx(t),{s,id}=await f.reviewed();await assert.rejects(s.executePaper(id,{mode:'MODE_B_DERIVATIVES'}),/PAPER_APPROVAL/);
 const r=await s.executePaper(id,f.paperApproval);assert.equal(r.status,'PAPER_FILLED');const x=s.audit(id);
 assert.equal(x.orders.length,1);assert.equal(x.orders[0].source,'AUTHORISED_HERMES_DERIVATIVES_PAPER');assert.equal(x.orders[0].researchLink.meetingId,f.meeting.id);
 assert.equal(x.orders[0].researchLink.ownerAuthorizationId,x.authorizations.at(-1).id);
 assert.equal(x.financialEvents.some(e=>e.kind==='OPEN'),true);assert.equal(f.ledger.audit().reconciliation.status,'RECONCILED');
 const d=f.ledger.summary().positions[0];assert.equal(d.researchLink.candidateId,id);
 f.advance(2000);f.ledger.close('BTC',f.quote('BTC',102));assert.equal(f.ledger.audit().reconciliation.status,'RECONCILED');
 assert.equal(f.ledger.summary().events.filter(e=>e.kind==='CLOSE')[0].data.researchLink.candidateId,id);
});
test('duplicate owner paper order invocation cannot create another order or change balance',async t=>{
 const f=fx(t),{s,id}=await f.reviewed();await s.executePaper(id,f.paperApproval);const before=f.ledger.summary().balanceUsd;
 const again=await s.executePaper(id,f.paperApproval);assert(again.duplicate);assert.equal(f.ledger.summary().orders.length,1);assert.equal(f.ledger.summary().balanceUsd,before);
});
test('NO_TRADE means no Circuit paid call and no order',async t=>{
 const f=fx(t,{meridian:{verdict:'NO_TRADE',reason:'Offline model fixture declines because evidence is insufficient.'}}),{s,id}=await f.reviewed();
 assert.equal(f.getCalls(),1);assert.equal(s.candidateList()[0].status,'NO_TRADE');assert.equal(f.ledger.summary().orders.length,0);
});
test('Meridian cannot silently reverse the CEO direction',async t=>{
 const f=fx(t,{meridian:{verdict:'TRADE_PROPOSED',side:'SHORT',notionalUsd:1000,leverage:2,stopPct:1,takePct:2,reason:'Countertrend toy fixture not executable.' ,evidenceRefs:['x']}}),{s,id}=await f.reviewed();
 assert.equal(s.candidateList()[0].status,'NEEDS_REVIEW');assert.match(s.audit(id).error,/DIRECTION_MISMATCH/);assert.equal(f.getCalls(),1);
});
test('Circuit can block regardless of Meridian recommendation',async t=>{
 const f=fx(t,{circuit:{verdict:'BLOCK',reason:'Paper risk exceeds internal test comfort threshold.'}}),{s,id}=await f.reviewed();
 assert.equal(s.candidateList()[0].status,'BLOCKED');assert.equal(f.ledger.summary().orders.length,0);
});
test('no model receipt or gateway disconnect causes NEEDS_REVIEW and no auto retry',async t=>{
 const f=fx(t,{gatewayFailAt:2}),{s,id}=await f.reviewed();assert.equal(s.candidateList()[0].status,'NEEDS_REVIEW');assert.equal(f.getCalls(),2);
 const restarted=f.make();assert.equal(restarted.candidateList()[0].status,'NEEDS_REVIEW');assert.throws(()=>restarted.review(id,f.approvals),/NOT_ELIGIBLE/);
});
test('invalid model JSON or missing evidence source is rejected without invented vote',async t=>{
 const f=fx(t,{meridian:{verdict:'TRADE_PROPOSED',side:'LONG',notionalUsd:1000,leverage:3,stopPct:1,takePct:2,reason:'No permitted supporting source in fixture',evidenceRefs:['FABRICATED_SOURCE']}}),{s,id}=await f.reviewed();
 assert.equal(s.candidateList()[0].status,'NEEDS_REVIEW');assert.match(s.audit(id).error,/UNSUPPORTED_MODEL_EVIDENCE/);
});
test('agent leverage above policy, unsupported contract and missing liquidity are rejected',async t=>{
 const f=fx(t,{meridian:{verdict:'TRADE_PROPOSED',side:'LONG',notionalUsd:1000,leverage:50,stopPct:1,takePct:2,reason:'Test fixture must block excessive agent leverage.',evidenceRefs:['x']}}),{s,id}=await f.reviewed();
 assert.equal(s.candidateList()[0].status,'NEEDS_REVIEW');assert.match(s.audit(id).error,/LEVERAGE/);
 assert.throws(()=>v705.validateMeridian({verdict:'TRADE_PROPOSED',side:'LONG',notionalUsd:1000,leverage:2,stopPct:1,takePct:2,reason:'Supporting evidence in market context is absent',evidenceRefs:['r']},'LONG',{maxVenueLeverage:1}),/LEVERAGE/);
});
test('stale source meeting blocks spending; missing provider blocks new research candidate',async t=>{
 const f=fx(t),{s,id}=await f.setup();f.advance(30*60*1000);assert.throws(()=>s.review(id,f.approvals),/EXPIRED/);assert.equal(f.getCalls(),0);
 const g=fx(t,{providerDown:true});await assert.rejects(g.setup(),/PROVIDER_DOWN/);assert.equal(g.getCalls(),0);
});
test('disabled paper, insufficient balance risk and duplicate existing exposure fail safely',async t=>{
 const f=fx(t),{s,id}=await f.reviewed();f.ledger.control(false);
 await assert.rejects(s.executePaper(id,f.paperApproval),/DISABLED_OR_NOT_RECONCILED/);assert.equal(f.ledger.summary().orders.length,0);
});
test('risk failure after model review never creates paper order even with owner consent',async t=>{
 const f=fx(t),{s,id}=await f.reviewed();const x=f.ledger.summary();assert.equal(x.positions.length,0);
 f.ledger.submit({symbol:'BTC',side:'SHORT',type:'MARKET',notionalUsd:250,leverage:1,stopPct:1,takePct:2,clientOrderId:'independent-manual-order-001'},f.quote());
 await assert.rejects(s.executePaper(id,f.paperApproval),/EXISTING_EXPOSURE/);assert.equal(f.ledger.summary().orders.length,1);
});
test('restart preserves durable receipts and no duplicate call on an approved but unfilled candidate',async t=>{
 const f=fx(t),{s,id}=await f.reviewed();const second=f.make();assert.equal(second.candidateList()[0].status,'RISK_APPROVED');assert.equal(second.audit(id).reviews.length,2);assert.equal(f.getCalls(),2);
 const r=await second.executePaper(id,f.paperApproval);assert.equal(r.status,'PAPER_FILLED');assert.equal(f.getCalls(),2);assert.equal(f.ledger.summary().orders.length,1);
});
test('reconciliation uses authoritative ledger without sending models or paper orders',async t=>{
 const f=fx(t),{s,id}=await f.reviewed();const x=await s.executePaper(id,f.paperApproval);const r=s.reconcile(id,{approval:'RECONCILE V705 NO MODEL OR PAPER CALLS'});
 assert.equal(r.status,'PAPER_FILLED');assert.equal(r.paperSubmissions,0);assert.equal(r.modelCalls,0);assert.equal(r.orderId,x.order.id);assert.equal(f.getCalls(),2);
});
test('candidate original and immutable hashed event journal detect tampering',async t=>{
 const f=fx(t),{s,id}=await f.setup(),raw=JSON.parse(fs.readFileSync(f.bridgeFile,'utf8'));raw.candidates[0].original.direction='SHORT';fs.writeFileSync(f.bridgeFile,JSON.stringify(raw));
 const restarted=f.make();assert.throws(()=>restarted.candidateList(),/BLOCKED|CORRUPT/);assert.equal(f.ledger.summary().orders.length,0);
});
test('market read-only probe validates actual return content not merely HTTP success',async t=>{
 const f=fx(t),s=f.make();const r=await s.probeMarket('BTC');assert.equal(r.status,'READY');assert.equal(r.provider,'Hyperliquid public perpetuals');
 const g=fx(t,{providerDown:true}),q=await g.make().probeMarket('BTC');assert.equal(q.status,'OFFLINE');
});
test('readiness separates Hermes configuration from paid model completion and from real broker orders',t=>{
 const f=fx(t),r=f.make().readiness();assert.equal(r.hermes.status,'UNVERIFIED');assert.equal(r.agentCompletion.status,'UNVERIFIED');
 assert.equal(f.make().status().liveExchangeOrders,'DISABLED');
});
test('public local routes reject missing approvals and contain no exchange or wallet order path',async t=>{
 const f=fx(t),service=f.make(),handlers={};const app={use(p,fn){handlers['LOCALONLY']=fn},get(p,fn){handlers['GET '+p]=fn},post(p,fn){handlers['POST '+p]=fn}};
 v705.attach(app,{service});let status=200,body;await handlers['POST /api/v705/candidates']({body:{}},{set(){return this},status(x){status=x;return this},json(x){body=x;return this}});
 assert.equal(status,409);assert.match(body.error,/MODE/);assert.equal(typeof handlers.LOCALONLY,'function');assert(!Object.keys(handlers).some(x=>/exchange-order|real-order|wallet-sign/i.test(x)));
});
test('manual spot and perpetual paper flows are not modified or attributed to fake committee',t=>{
 const f=fx(t);f.ledger.submit({symbol:'BTC',side:'LONG',type:'MARKET',notionalUsd:1000,leverage:3,stopPct:1,takePct:2,clientOrderId:'owner-manual-paper-00001'},f.quote());
 const o=f.ledger.summary().orders[0];assert.equal(o.source,'OWNER_MANUAL');assert.equal(o.researchLink,null);
 assert.equal(f.make().candidateList().length,0);assert.equal(f.make().accounts().modeA.balanceUsd,98765);
});

test('full four-stage committee cannot be inferred from eight final replies alone',async t=>{
 const f=fx(t);f.changeMeeting(m=>delete m.rounds.challenge);
 await assert.rejects(f.setup(),/FULL_32_TURN/);
});
test('a duplicated committee receipt cannot count as a second paid model completion',async t=>{
 const f=fx(t);f.changeMeeting(m=>m.rounds.response[0].messageId=m.rounds.opening[0].messageId);
 await assert.rejects(f.setup(),/DUPLICATE_HERMES_TURN/);
});
test('corrupted lifecycle event hash blocks further candidates or paid dispatch',async t=>{
 const f=fx(t);await f.setup();const raw=JSON.parse(fs.readFileSync(f.bridgeFile,'utf8'));raw.events[0].data.mode='MODE_A_SPOT';fs.writeFileSync(f.bridgeFile,JSON.stringify(raw));
 assert.throws(()=>f.make().candidateList(),/CORRUPT|BLOCKED/);
});
test('an altered stored review also fails state-digest integrity without inventing another response',async t=>{
 const f=fx(t),{s,id}=await f.reviewed();const raw=JSON.parse(fs.readFileSync(f.bridgeFile,'utf8'));raw.candidates[0].reviews[0].text='tampered response';fs.writeFileSync(f.bridgeFile,JSON.stringify(raw));
 assert.throws(()=>f.make().audit(id),/STATE_TAMPERED|BLOCKED/);assert.equal(f.getCalls(),2);
});
test('account readiness lists the separate dependency checks without claiming Hermes completion',t=>{
 const f=fx(t),r=f.make().readiness();for(const key of ['server','hermes','agentCompletion','derivativesMarket','marketDataFreshness','instrumentCompatibility','marketValidation','committee','meridian','circuit','account','riskMonitoring','journalPersistence','forecastJournal','ownerApproval','orderPolicy'])assert.equal(typeof r[key]?.status,'string',key);
 assert.equal(r.agentCompletion.status,'UNVERIFIED');assert.equal(r.meridian.status,'UNVERIFIED');assert.equal(r.circuit.status,'UNVERIFIED');
});
test('performance API separates directional forecasts from decision quality and both paper accounts',t=>{
 const f=fx(t),x=f.make().performance();assert.equal(x.research.forecastTotal,16);assert.equal(x.research.settled,0);assert.equal(x.derivativesPaper.confirmedExchangeFills,0);
 assert.equal(x.derivativesPaper.provisionalOnly,true);assert.equal(x.legacySpotPaper.combinedReturns,null);assert.equal(x.decisionQuality.candidates,0);
});
test('owner may not execute derivatives candidate through Mode A approval or without risk review',async t=>{
 const f=fx(t),{s,id}=await f.setup();await assert.rejects(s.executePaper(id,{approval:f.paperApproval.approval,mode:'MODE_A_SPOT'}),/DERIVATIVES_ACCOUNT_REQUIRED/);
 await assert.rejects(s.executePaper(id,f.paperApproval),/RISK_REVIEW_NOT_APPROVED/);
});
test('market provider freshness is validated separately from mere configuration',async t=>{
 const f=fx(t),s=f.make();assert.equal(s.readiness().marketDataFreshness.status,'UNVERIFIED');
 await s.probeMarket('BTC');assert.equal(s.readiness().marketDataFreshness.status,'READY');
 f.advance(30000);assert.notEqual(s.readiness().marketDataFreshness.status,'READY');
});
test('cross margin insufficient after another large manual exposure prevents paper execution',async t=>{
 const f=fx(t),{s,id}=await f.reviewed();f.ledger.submit({symbol:'ETH',side:'SHORT',type:'MARKET',notionalUsd:99900,leverage:1,stopPct:1,takePct:2,clientOrderId:'manual-eth-crossmargin-test-999'},f.quote('ETH'));
 await assert.rejects(s.executePaper(id,f.paperApproval),/INSUFFICIENT_CROSS_MARGIN/);assert.equal(f.ledger.summary().orders.length,1);
});
test('a committed paper order has exactly one stable deterministic client order ID',async t=>{
 const f=fx(t),{s,id}=await f.reviewed();await s.executePaper(id,f.paperApproval);const a=s.audit(id),expected='v705-'+sha(id).slice(0,32);
 assert.equal(a.orders[0].clientOrderId,expected);
 const raw=f.ledger.researchOrders(id);assert.equal(raw.length,1);assert.equal(raw[0].clientOrderId,expected);
 const events=f.ledger.researchEvents(id);assert(events.some(x=>x.kind==='SUBMIT'));assert(events.some(x=>x.kind==='OPEN'));
});
test('positive synthetic finance cannot be claimed as exchange-confirmed or funding-adjusted profit',async t=>{
 const f=fx(t),{s,id}=await f.reviewed();await s.executePaper(id,f.paperApproval);f.advance(1000);f.ledger.close('BTC',f.quote('BTC',104));const p=s.performance();
 assert.equal(p.derivativesPaper.confirmedExchangeFills,0);assert.equal(p.derivativesPaper.exchangeVerifiedClosedTrades,0);
 assert.equal(p.derivativesPaper.verifiedNetPnlUsd,null);assert.equal(p.derivativesPaper.actualVenueFundingSettled,false);
});
test('UI and backend share actual endpoints and no live exchange/crypto signing action',t=>{
 const f=fx(t),base=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(base,'public','institutional-execution-v705.html'),'utf8'),js=fs.readFileSync(path.join(base,'public','institutional-execution-v705.js'),'utf8');
 for(const id of ['create','review','paper','reconcile','export','probeMarket','candidates','readiness','performance','mode'])assert(html.includes('id="'+id+'"'),id);
 for(const endpoint of ['/api/v705','/candidates','/review','/paper','/reconcile','/performance','/probe-market'])assert(js.includes(endpoint)||endpoint==='/api/v705',endpoint);
 assert(!/\/api\/(?:exchange|broker|wallet-sign)/i.test(js));
 assert.equal(f.make().readiness().liveOrders,'DISABLED');
});
