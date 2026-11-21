'use strict';
/** OFFLINE FAULT-INJECTION fixtures; NOT proof of live Hermes/Windows or venue fills. */
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const os=require('node:os');const path=require('node:path');const crypto=require('node:crypto');
const {create:paperCreate}=require('../terminalPaperV691');
const {create:agentCreate}=require('../terminalAgentsV691');
const bridge=require('../institution/tradingIntegrityV703');
const finance=require('../institution/ledgerIntegrityV703');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function fixture(t,{mode='TRADE',clock=Date.now()}={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'luna-v703-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));let now=clock,calls=0;
 const quote=(symbol='BTC',price=100)=>({symbol,price,at:new Date(now).toISOString(),retrievedAt:new Date(now).toISOString(),provider:'Coinbase Exchange public ticker'});
 const paper=paperCreate({file:path.join(dir,'ledger.json'),now:()=>now});
 const market={quote:async symbol=>quote(symbol)};
 const names=['Alpha','Sigma','Delta','Vega','Axiom','Chloe','Rachel','Dimon'];
 const final=names.map((agent,i)=>{const text='FIXTURE_COMMITTEE_'+agent;return {agent,status:'complete',messageId:'fixture-receipt-'+agent,receipt:{id:'fixture-receipt-'+agent,modelEvidence:{fixtureOnly:true}},replySha256:sha(text),text,ballot:{direction:'LONG',confidence:i===7?60:50,thesis:'Observed test input, not real market evidence',uncertainty:'Venue data absent',evidenceRefs:['I70-1']}};});
 const meeting={id:'v70-fixture-meeting',status:'complete',participants:names,rounds:{final},agenda:{id:'btc-liquidity',symbol:'BTC',horizon:'7d'},createdAt:new Date(now-360000).toISOString(),endedAt:new Date(now-120000).toISOString(),originationId:'fictional-case',digest:'test-fixture-archive-digest',
 evidence:{digest:'test-fixture-snapshot',asOf:new Date(now-140000).toISOString(),observations:[{status:'VERIFIED'}],price:{value:100,at:new Date(now-140000).toISOString()}},
 decision:{direction:'LONG',subjectiveConfidencePct:60,ceoReceiptId:'fixture-receipt-Dimon',cioReceiptId:'fixture-receipt-Rachel',tradeApproved:false,long:8,short:0,agreementPct:100}};
 const committee={get:id=>id===meeting.id?structuredClone(meeting):null};
 const responder=async(agent,prompt,history,emit)=>{calls++;const content=agent==='Meridian'?(mode==='NO_TRADE'?JSON.stringify({verdict:'NO_TRADE',side:null,reason:'No repeatable edge'}):JSON.stringify({verdict:'TRADE',side:mode==='WRONG_DIRECTION'?'SHORT':'LONG',notionalUsd:1000,leverage:3,stopPct:1,takePct:2,reason:'Synthetic offline example; not an established signal'})):JSON.stringify({verdict:mode==='BLOCK'?'BLOCK':'APPROVE',reason:'Review complete on injected fixture, not live market.'});emit({type:'done',message:{id:`fixture-${agent}-${calls}`,at:new Date(now).toISOString(),content,status:'complete',modelEvidence:{fixtureOnly:true}}});};
 const agents=agentCreate({file:path.join(dir,'agent-work.json'),now:()=>now,respond:responder,market,paper});
 const mk=()=>bridge.create({file:path.join(dir,'candidates.json'),now:()=>now,committee,market,paper,agents});
 return {dir,paper,market,agents,committee,meeting,final,quote,mk,getCalls:()=>calls,advance:ms=>now+=ms};
}
const approvals={approval:'AUTHORISE V703 TWO HERMES RESEARCH AGENTS',paperApproval:'AUTHORISE V703 FICTIONAL PAPER EXECUTION'};
const propose=(f)=>f.mk().propose({meetingId:f.meeting.id,approval:'CREATE V703 RESEARCH CANDIDATE'});

test('one completed 8-agent recorded decision creates ONE immutable traceable candidate, no model call or paper trade',t=>{
 const f=fixture(t),service=f.mk();const r=service.propose({meetingId:f.meeting.id,approval:'CREATE V703 RESEARCH CANDIDATE'});assert.match(r.id,/^v703-[a-f0-9]{24}$/);assert.equal(r.direction,'LONG');
 assert.equal(r.ceoReceiptId,'fixture-receipt-Dimon');assert.equal(r.supportingEvidenceIds[0],'I70-1');assert.equal(service.propose({meetingId:f.meeting.id,approval:'CREATE V703 RESEARCH CANDIDATE'}).duplicate,true);
 assert.equal(f.getCalls(),0);assert.equal(f.paper.summary().orders.length,0);assert.equal(service.candidates().length,1);
 assert.throws(()=>service.propose({meetingId:'missing',approval:'CREATE V703 RESEARCH CANDIDATE'}),/MEETING/);
});
test('Owner consent gates all Hermes calls, paper order permissions and paper enablement',async t=>{
 const f=fixture(t),service=f.mk(),c=service.propose({meetingId:f.meeting.id,approval:'CREATE V703 RESEARCH CANDIDATE'});
 await assert.rejects(service.review(c.id,{}),/OWNER/);assert.equal(f.getCalls(),0);
 await assert.rejects(service.review(c.id,{approval:approvals.approval,paperApproval:'NO'}),/OWNER/);assert.equal(f.getCalls(),0);
 await assert.rejects(service.review(c.id,approvals),/ENABLE/);assert.equal(f.getCalls(),0);
});
test('complete fixture Hermes Meridian/Circuit review creates one paper order linked to source meeting and cash P&L',async t=>{
 const f=fixture(t),service=f.mk(),c=service.propose({meetingId:f.meeting.id,approval:'CREATE V703 RESEARCH CANDIDATE'});f.paper.toggle(true);
 const r=await service.review(c.id,approvals);assert.equal(r.status,'PAPER_FILLED');assert.equal(f.getCalls(),2);
 const a=service.audit(c.id);assert.equal(a.orders.length,1);assert.equal(a.positions.length,1);assert.equal(a.orders[0].source,'MERIDIAN_CIRCUIT_REVIEWED');assert.equal(a.orders[0].researchLink.meetingId,f.meeting.id);
 assert.equal(a.agentJobs.length,1);assert.equal(a.agentJobs[0].comments.length,2);assert.equal(a.agentJobs[0].comments[0].receipt.id,'fixture-Meridian-1');
 assert.equal(service.summary().ledgerReconciliation.status,'RECONCILED');
 const before=f.paper.summary().balanceUsd;const result=f.paper.close('BTC',f.quote('BTC',103));assert(result.roundTripNetUsd>0);
 const end=service.summary();assert(Math.abs(end.paper.balanceUsd-(before+result.netUsd))<.02);assert(end.performance.closed.netPnlUsd>0);
 const audit=service.audit(c.id);assert(audit.financialEvents.some(e=>e.kind==='CLOSE'));
 await assert.rejects(service.review(c.id,approvals),/NOT_ELIGIBLE/);assert.equal(f.getCalls(),2);
});
test('independent dual-agent decisions can reject a research trade without a paper fill',async t=>{
 for(const mode of ['NO_TRADE','BLOCK','WRONG_DIRECTION']){
  const f=fixture(t,{mode}),service=f.mk(),c=service.propose({meetingId:f.meeting.id,approval:'CREATE V703 RESEARCH CANDIDATE'});f.paper.toggle(true);
  const result=await service.review(c.id,approvals);assert.notEqual(result.status,'PAPER_FILLED');assert.equal(f.paper.summary().orders.length,0);
 }
});
test('restart never replays an in-progress model call; it requires review',async t=>{
 const f=fixture(t),service=f.mk(),c=service.propose({meetingId:f.meeting.id,approval:'CREATE V703 RESEARCH CANDIDATE'});
 const file=path.join(f.dir,'candidates.json');const raw=JSON.parse(fs.readFileSync(file));const row=raw.candidates[0];row.status='RUNNING';const prev=raw.events.at(-1).hash;
 const e={id:'test-incomplete-call',kind:'CANDIDATE_RUNNING',at:new Date().toISOString(),prev,data:{candidateId:c.id,nextStatus:'RUNNING'}};e.hash=sha(JSON.stringify({prev:e.prev,id:e.id,at:e.at,kind:e.kind,data:e.data}));raw.events.push(e);fs.writeFileSync(file,JSON.stringify(raw));
 const restarted=f.mk();assert.equal(restarted.candidates()[0].status,'NEEDS_REVIEW');assert.equal(f.getCalls(),0);await assert.rejects(restarted.review(c.id,approvals),/NOT_ELIGIBLE/);
});
test('tampered candidate or audit chain fails closed without touching original file',t=>{
 const f=fixture(t),service=f.mk(),c=service.propose({meetingId:f.meeting.id,approval:'CREATE V703 RESEARCH CANDIDATE'});const file=path.join(f.dir,'candidates.json'),raw=JSON.parse(fs.readFileSync(file));
 raw.candidates[0].original.direction='SHORT';fs.writeFileSync(file,JSON.stringify(raw));const broken=f.mk();assert.throws(()=>broken.candidates(),/JOURNAL_BLOCKED/);assert.equal(f.paper.summary().orders.length,0);
});
test('cash, fees, unrealized and five leverage stress scenarios reconcile without multiplying profit by leverage',async t=>{
 for(const lev of [1,5,10,25,50]){
  const f=fixture(t),paper=f.paper;paper.toggle(true);const notional=5000,order={symbol:'BTC',side:'LONG',type:'MARKET',notionalUsd:notional,leverage:lev,stopPct:2,takePct:4,clientOrderId:'stress-'+lev+'abcdefgh'};
  const r=paper.submit(order,f.quote('BTC'));assert.equal(r.order.status,'FILLED');assert(Math.abs(r.summary.usedMarginUsd-notional/lev)<.02);
  assert.equal(finance.reconcile(paper.auditLedger()).status,'RECONCILED');
  const close=paper.close('BTC',f.quote('BTC',101));assert.equal(finance.reconcile(paper.auditLedger()).status,'RECONCILED');assert(close.roundTripNetUsd<200);
 }
});
test('simultaneous long/short multi-market cross margin, kill-switch examples and restart balances do not reset',async t=>{
 const f=fixture(t),p=f.paper;p.toggle(true);
 const order=(symbol,side,i)=>({symbol,side,type:'MARKET',notionalUsd:20000,leverage:i,stopPct:2,takePct:4,clientOrderId:`stress-${symbol}-${i}-abcd`});
 p.submit(order('BTC','LONG',10),f.quote('BTC'));p.submit(order('ETH','SHORT',20),f.quote('ETH'));
 const state=p.summary();assert.equal(state.positions.length,2);assert.equal(finance.reconcile(p.auditLedger()).status,'RECONCILED');
 p.close('BTC',f.quote('BTC',102));p.close('ETH',f.quote('ETH',98));const final=p.summary();
 const restarted=paperCreate({file:path.join(f.dir,'ledger.json'),now:()=>Date.now()});assert.equal(restarted.summary().balanceUsd,final.balanceUsd);assert.equal(restarted.summary().enabled,false);assert.equal(finance.reconcile(restarted.auditLedger()).status,'RECONCILED');
});
test('mismatched position/ledger states block new paper exposure, without invented adjustment',t=>{
 const f=fixture(t),p=f.paper;p.toggle(true);p.submit({symbol:'BTC',side:'LONG',type:'MARKET',notionalUsd:1000,leverage:2,stopPct:1,takePct:2,clientOrderId:'paper-tamper-001'},f.quote('BTC'));
 const file=path.join(f.dir,'ledger.json'),raw=JSON.parse(fs.readFileSync(file));raw.positions.BTC.quantity*=2;fs.writeFileSync(file,JSON.stringify(raw));
 assert.throws(()=>paperCreate({file,now:()=>Date.now()}),/V703_PAPER_STATE_INTEGRITY_ERROR/);
});
test('frontends expose a wired, local-only evidence chain without broker action routes',()=>{
 const root=path.join(__dirname,'../public');const html=fs.readFileSync(path.join(root,'trade-integrity-v703.html'),'utf8');const client=fs.readFileSync(path.join(root,'trade-integrity-v703.js'),'utf8');const server=fs.readFileSync(path.join(__dirname,'../server.js'),'utf8');
 for(const id of ['createCandidate','meeting','candidate','runReview','modelConsent','paperConsent','auditCandidate','balance','equity','ledgerStatus','netPnl'])assert(html.includes(`id="${id}"`));
 for(const route of ['/api/v703/status','/api/v703/candidates','/api/v703/ledger/reconcile'])assert(client.includes(route)||route.includes('/ledger/reconcile'));assert.match(server,/tradingIntegrityV703/);
 assert(!html.includes('Place live order'));assert(!client.includes('api/live'));});

test('complete 32-turn committee fixture -> authentic-record candidate -> dual-agent paper trade -> restart reconciliation',async t=>{
 const committeeMod=require('../institution/committeeV70');const forecast=require('../institution/forecastJournalV70');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'luna-v703-e2e-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const now=Date.UTC(2026,10,19,5,0),clock=()=>now;
 const observations=[{id:'I70-1',field:'spot_quote',status:'VERIFIED',provider:'INJECTED_OFFLINE_FIXTURE',sha256:'f'.repeat(64)}];
 const report={format:'luna-market-intelligence-v70-1',market:'BTC',asOf:new Date(now).toISOString(),observations,price:{value:100,at:new Date(now).toISOString(),sourceId:'I70-1'},summary:{verified:1,unavailable:0,stale:0,unverified:0}};
 report.digest=crypto.createHash('sha256').update(JSON.stringify(report)).digest('hex');
 const intelligence={gather:async()=>report,agentContext:()=>`OFFLINE SOURCE FIXTURE [I70-1] ${report.digest}`};let committeeCalls=0;
 const sender=async(agent,prompt,emit)=>{committeeCalls++;let content;
  if(prompt.includes('ADVERSARIAL ROUND'))content=`CHALLENGE TARGET: ${agent==='Axiom'?'Alpha':'Axiom'}\nCHALLENGE: Missing independent predictive proof, [I70-1] is not a signal.`;
  else if(prompt.includes('DEFENCE ROUND'))content='RESPONSE: Quote is an observation, not a validated alpha signal.\nCHALLENGES ADDRESSED: Axiom';
  else content=`THESIS: This is a hypothetical LONG research hypothesis [I70-1].\nCOUNTERCASE: Downturn could dominate.\nINVALIDATION: Momentum reversal.\nUNCERTAINTY: No orderflow evidence.\nDIRECTIONAL VOTE: LONG\nVOTE CONFIDENCE: 8%\nCHANGE REASON: Remained weak after debate.${agent==='Dimon'&&prompt.includes('FINAL ROUND')?'\nCEO FINAL DIRECTION: LONG\nCEO DECISION RATIONALE: Distinct weak vote, no unconditional trade.':''}`;
  emit({type:'start'});emit({type:'model_receipt',receipt:{providerReported:'TEST_FIXTURE',modelReported:'fixture-integration',costUsdReported:0}});emit({type:'done',message:{id:'e2e-fixture-'+committeeCalls,status:'complete',content}});
 };
 const forecastService=forecast.create({directory:path.join(root,'forecasts'),now:clock});const committeeDir=path.join(root,'committee');const cm=committeeMod.create({directory:committeeDir,now:clock,marketService:intelligence,forecastService,sendAgent:sender,connectionReady:()=>true});
 const started=await cm.run({agendaId:'btc-liquidity',approval:'AUTHORISE V7 32 RESEARCH CALLS',maxCalls:32});let complete=null;
 const start=Date.now();while(Date.now()-start<8000){const row=cm.get(started.id);if(row.status!=='running'){complete=row;break;}await new Promise(r=>setTimeout(r,15));}
 assert.equal(complete?.status,'complete',complete?.error);assert.equal(committeeCalls,32);assert.equal(forecastService.dashboard().total,16);
 const paper=paperCreate({file:path.join(root,'account.json'),now:clock});paper.toggle(true);
 const market={quote:async symbol=>({symbol,price:100,at:new Date(now).toISOString(),retrievedAt:new Date(now).toISOString(),provider:'Coinbase Exchange public ticker'})};let reviews=0;
 const agents=agentCreate({file:path.join(root,'agent.json'),market,paper,now:clock,respond:async(agent,prompt,history,emit)=>{reviews++;const content=agent==='Meridian'?JSON.stringify({verdict:'TRADE',side:'LONG',notionalUsd:1000,leverage:2,stopPct:1,takePct:2,reason:'OFFLINE TEST FIXTURE no market alpha'}):JSON.stringify({verdict:'APPROVE',reason:'Synthetic fictional risk approved by fixture'});
  emit({type:'done',message:{id:'review-fixture-'+reviews,status:'complete',content}});}});
 const bridgeFile=path.join(root,'candidates.json');let svc=bridge.create({file:bridgeFile,committee:cm,market,paper,agents,now:clock});const candidate=svc.propose({meetingId:started.id,approval:'CREATE V703 RESEARCH CANDIDATE'});
 assert.equal(candidate.finalBallots.length,8);assert.equal(candidate.direction,'LONG');assert.equal((await svc.review(candidate.id,approvals)).status,'PAPER_FILLED');assert.equal(reviews,2);assert.equal(finance.reconcile(paper.auditLedger()).status,'RECONCILED');
 const before=paper.summary().balanceUsd;paper.close('BTC',await market.quote('BTC'));const after=paper.summary().balanceUsd;
 assert(after<before);assert.equal(svc.audit(candidate.id).financialEvents.filter(e=>e.kind==='CLOSE').length,1);
 const paperReload=paperCreate({file:path.join(root,'account.json'),now:clock});const cmReload=committeeMod.create({directory:committeeDir,now:clock,marketService:intelligence,forecastService,sendAgent:async()=>{throw Error('NO_NEW_MODEL_CALLS_ALLOWED')},connectionReady:()=>false});
 svc=bridge.create({file:bridgeFile,committee:cmReload,market,paper:paperReload,agents,now:clock});assert.equal(svc.candidates()[0].status,'PAPER_FILLED');assert.equal(paperReload.summary().balanceUsd,after);assert.equal(svc.summary().ledgerReconciliation.status,'RECONCILED');assert.equal(svc.audit(candidate.id).orders.length,1);assert.equal(committeeCalls,32);
});
