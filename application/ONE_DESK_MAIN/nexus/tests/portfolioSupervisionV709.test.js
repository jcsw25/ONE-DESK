'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const derivFeed=require('../derivativesMarketV704'),derivPaper=require('../derivativesPaperV704');
const spotPaper=require('../terminalPaperV691'),supervisor=require('../institution/portfolioSupervisionV709');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function fixture(t,{verdict='REDUCE',fail=false,block=false,requiredSpec=false}={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'luna-v709-'));t.after(()=>fs.rmSync(dir,{force:true,recursive:true}));
 let n=Date.now(),receipt=0;const calls=[];
 function dq(s='BTC',price=100){const b={coin:s,time:n-600,levels:[[{px:String(price-.1),sz:'100000'},{px:String(price-.2),sz:'100000'}],[{px:String(price+.1),sz:'100000'},{px:String(price+.2),sz:'100000'}]]};
  const meta=[{universe:[{name:s,szDecimals:4,maxLeverage:40}]},[{markPx:String(price),oraclePx:String(price+.01),funding:'0.000012',openInterest:'9000',dayNtlVlm:'1000000'}]];
  return derivFeed.validateSnapshot(meta,b,s,n);}
 const sq=(s='BTC',price=100)=>({symbol:s,price,provider:'Coinbase Exchange public ticker',at:new Date(n-500).toISOString(),retrievedAt:new Date(n-500).toISOString(),bid:price-.1,ask:price+.1});
 const d=derivPaper.create({file:path.join(dir,'perp.json'),now:()=>n}),a=spotPaper.create({file:path.join(dir,'spot.json'),now:()=>n});d.control(true);a.toggle(true);
 const dp={quote:async s=>dq(s),candles:async()=>({bars:[]})},ap={quote:async s=>sq(s)};
 const responses=async(agent,prompt,_files,emit)=>{calls.push({agent,prompt});receipt++;if(fail)throw Error('FAKE_PROVIDER_DISCONNECT');
  let text;if(agent==='Dimon'){
   const id=d.summary().positions[0]?.id||a.summary().positions[0]?.id;
   const account=d.summary().positions.length?'MODE_B_DERIVATIVES':'MODE_A_SPOT_SYNTHETIC';
   text=JSON.stringify({action:verdict,account,positionId:id,reducePct:25,thesisStatus:'WEAKENED',rationale:'Insufficient confidence in the original thesis under the latest provisional market observation and rising downside risk.',risks:['Public paper observations do not establish exchange execution'],evidenceRefs:[]});
  }else text=JSON.stringify({verdict:block&&agent==='Circuit'?'BLOCK':'APPROVE',reason:'Specific paper risk assessment: synthetic mark data cannot ensure actual exchange executions.'});
  emit({type:'done',message:{status:'complete',content:text,id:'fixture-'+receipt,at:new Date(n).toISOString(),modelEvidence:{fixture:true}}});};
 const opts={perpPaper:d,perpMarket:dp,spotPaper:a,spotMarket:ap,converse:responses,ready:()=>true,now:()=>n,file:path.join(dir,'supervisor.json'),autoTimer:false};
 const s=supervisor.create(opts);
 const openPerp=()=>{d.submit({symbol:'BTC',side:'LONG',type:'MARKET',notionalUsd:1000,leverage:2,stopPct:2,takePct:5,clientOrderId:'paper-entry-709-1'},dq());return d.summary().positions[0];};
 const openSpot=()=>{a.submit({symbol:'BTC',side:'LONG',type:'MARKET',notionalUsd:1000,leverage:2,stopPct:2,takePct:5,clientOrderId:'spot-entry-709-1'},sq());return a.summary().positions[0];};
 const mandate=(p,account='MODE_B_DERIVATIVES',more={})=>s.createMandate({account,positionId:p.id,clientRequestId:'v709-'+crypto.randomUUID(),approval:'AUTHORISE BOUNDED PAPER SUPERVISION',maxCalls:5,ttlMinutes:60,maxAdjustmentPct:100,allowAutonomousActions:false,requireSpecialistReview:requiredSpec,...more});
 async function review(p,m,more={}){const r=s.review({clientRequestId:'v709-'+crypto.randomUUID(),account:m.account,positionId:p.id,mandateId:m.id,question:'Reevaluate this hypothetical trade and whether loss exposure is still appropriate',...more});
  for(let i=0;i<80;i++){const j=s.jobStatus(r.id);if(j.status!=='RUNNING')return j;await delay(5);}throw Error('V709_TEST_REVIEW_TIMEOUT');}
 return {d,a,s,opts,dq,sq,calls,openPerp,openSpot,mandate,review,advance:ms=>{n+=ms;},now:()=>n};
}
const near=(x,y,tol=.04)=>assert(Math.abs(x-y)<=tol,`${x} was not within ${tol} of ${y}`);
test('Dimon receives complete paper position and account context; raw manual origin preserved',t=>{
 const f=fixture(t);const p=f.openPerp();const c=f.s.context('MODE_B_DERIVATIVES',p.id);
 assert.equal(c.account,'MODE_B_DERIVATIVES');assert.equal(c.origin,'OWNER_MANUAL');assert.equal(c.position.id,p.id);
 assert.equal(c.accountState.balanceUsd,f.d.summary().balanceUsd);assert.equal(c.mark.price,100);
 assert.equal(f.s.state().accounts[0].account,'MODE_A_SPOT_SYNTHETIC');assert.equal(f.s.state().accounts[1].account,'MODE_B_DERIVATIVES');
});
test('Owner-bounded Dimon review is authenticated fixture only; no orders until separate action',async t=>{
 const f=fixture(t),p=f.openPerp(),m=f.mandate(p);const j=await f.review(p,m);
 assert.equal(j.status,'COMPLETE');const r=f.s.state().reviews[0];assert.equal(r.decision.action,'REDUCE');assert.equal(r.dimondReceiptId,'fixture-1');
 assert.equal(f.d.summary().positions[0].quantity,p.quantity);assert.equal(f.calls.length,1);assert.equal(f.s.state().mandates[0].callsUsed,1);
 assert.equal(f.s.state().reviews[0].receipts[0].source,'OFFLINE_INJECTED_RUNNER');
});
test('Dimon authorized paper REDUCE reconciles financial ledger, preserves provenance, and is idempotent',async t=>{
 const f=fixture(t),p=f.openPerp(),m=f.mandate(p);const j=await f.review(p,m),r=f.s.state().reviews[0];assert.equal(j.status,'COMPLETE');
 const outcome=await f.s.act({reviewId:r.id,mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'});
 assert.equal(outcome.status,'RECORDED');near(f.d.summary().positions[0].quantity,p.quantity*.75,1e-10);
 assert.equal(f.d.audit().reconciliation.status,'RECONCILED');assert(f.d.summary().events.some(e=>e.kind==='REDUCE'&&e.data.managementLink.actionId===outcome.id));
 const twice=await f.s.act({reviewId:r.id,mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'});assert.equal(twice.duplicate,true);
 assert.equal(f.d.summary().events.filter(e=>e.kind==='REDUCE').length,1);
});
test('Dimon CLOSE is a genuine existing paper-engine close, not merely a model recommendation',async t=>{
 const f=fixture(t,{verdict:'CLOSE'}),p=f.openPerp(),m=f.mandate(p);await f.review(p,m);const r=f.s.state().reviews[0];
 const done=await f.s.act({reviewId:r.id,mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'});
 assert.equal(done.status,'RECORDED');assert.equal(f.d.summary().positions.length,0);
 assert.equal(f.d.audit().reconciliation.status,'RECONCILED');assert(f.d.summary().events.some(e=>e.kind==='CLOSE'&&e.data.reason==='DIMON_SUPERVISED_CLOSE'));
});
test('HOLD review never places order, REDUCE requires permitted mandate and proof of review',async t=>{
 const f=fixture(t,{verdict:'HOLD'}),p=f.openPerp(),m=f.mandate(p);await f.review(p,m);const r=f.s.state().reviews[0];
 await assert.rejects(f.s.act({reviewId:r.id,mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'}),/NOT_A_POSITION_CHANGING/);
 assert.equal(f.d.summary().positions.length,1);
 await assert.rejects(f.s.act({reviewId:'fake',mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'}),/VALID_REVIEW_REQUIRED/);
});
test('Limited adjustment mandate fails closed against full close',async t=>{
 const f=fixture(t,{verdict:'CLOSE'}),p=f.openPerp(),m=f.mandate(p,'MODE_B_DERIVATIVES',{maxAdjustmentPct:25});await f.review(p,m);
 await assert.rejects(f.s.act({reviewId:f.s.state().reviews[0].id,mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'}),/FULL_CLOSE_EXCEEDS_MANDATE_CAP/);
 assert.equal(f.d.summary().positions.length,1);
});
test('Specialist Circuit BLOCK vetoes discretionary action while preserving model receipts',async t=>{
 const f=fixture(t,{verdict:'CLOSE',requiredSpec:true,block:true}),p=f.openPerp(),m=f.mandate(p);await f.review(p,m);
 const r=f.s.state().reviews[0];assert.equal(r.specialistReviews.length,2);assert.equal(r.specialistReviews[1].agent,'Circuit');
 await assert.rejects(f.s.act({reviewId:r.id,mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'}),/SPECIALIST_VETO/);
 assert.equal(f.d.summary().positions.length,1);assert.equal(f.s.state().mandates[0].callsUsed,3);
});
test('On demand Dimon review needs paid approval; an advisory completion has no execution mandate',async t=>{
 const f=fixture(t),p=f.openPerp();assert.throws(()=>f.s.review({clientRequestId:'review-abcdef0123',account:'MODE_B_DERIVATIVES',positionId:p.id}),/OWNER_HERMES_COST_APPROVAL/);
 const r=f.s.review({clientRequestId:'review-abcdef0123',account:'MODE_B_DERIVATIVES',positionId:p.id,approval:'AUTHORISE DIMON HERMES REVIEW',question:'Please evaluate the current risk and PnL for this position'});
 for(let i=0;i<60&&f.s.jobStatus(r.id).status==='RUNNING';i++)await delay(5);
 assert.equal(f.s.jobStatus(r.id).status,'COMPLETE');const review=f.s.state().reviews[0];assert.equal(review.mandateId,null);
 await assert.rejects(f.s.act({reviewId:review.id,mandateId:'no',authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'}),/MANDATE_INACTIVE/);
});
test('No model calls without Owner approval; revoked mandate prevents action; unknown model completion fails closed',async t=>{
 const f=fixture(t,{fail:true}),p=f.openPerp(),m=f.mandate(p);const j=await f.review(p,m);
 assert.equal(j.status,'NEEDS_REVIEW');assert.equal(f.s.state().reviews.length,0);assert.equal(f.d.summary().positions.length,1);
 assert.equal(f.s.state().mandates[0].callsUsed,1);
 f.s.revoke({mandateId:m.id,approval:'REVOKE PAPER SUPERVISION'});assert.throws(()=>f.s.review({clientRequestId:'review-next-01234',account:m.account,positionId:p.id,mandateId:m.id,question:'Reevaluate risk from current market conditions'}),/MANDATE_INACTIVE/);
});
test('On restart: mandates PAUSED, no model replay; Owner may explicitly rearm remaining budget',async t=>{
 const f=fixture(t),p=f.openPerp(),m=f.mandate(p);await f.review(p,m);const oldCalls=f.calls.length;
 const restarted=supervisor.create({...f.opts,converse:async()=>{throw Error('AUTO_RETRY_FORBIDDEN')},autoTimer:false});
 assert.equal(restarted.state().mandates[0].status,'PAUSED');assert.equal(restarted.state().reviews.length,1);assert.equal(f.calls.length,oldCalls);
 assert.throws(()=>restarted.review({clientRequestId:'review-next-12345',account:m.account,positionId:p.id,mandateId:m.id,question:'Please review this position again'}),/MANDATE_INACTIVE/);
 restarted.rearm({mandateId:m.id,approval:'REARM BOUNDED PAPER SUPERVISION'});assert.equal(restarted.state().mandates[0].status,'ACTIVE');
});
test('Loss event triggers only within fresh authorized mandate; no duplicate same event',async t=>{
 const f=fixture(t,{verdict:'HOLD'}),p=f.openSpot(),m=f.mandate(p,'MODE_A_SPOT_SYNTHETIC',{lossTriggerPct:.3});
 f.advance(1500);await f.a.monitor(async()=>f.sq('BTC',99));const before=f.s.state().mandates[0].callsUsed;
 const res=await f.s.tick();assert.equal(res.dispatched.length,1);
 for(let i=0;i<50&&f.s.jobStatus(res.dispatched[0]).status==='RUNNING';i++)await delay(5);
 assert.equal(f.s.state().mandates[0].callsUsed,before+1);const twice=await f.s.tick();assert.deepEqual(twice.dispatched,[]);
});
test('Original synthetic $100k account supports independent OWNER-bounded partial reduction',async t=>{
 const f=fixture(t),p=f.openSpot(),m=f.mandate(p,'MODE_A_SPOT_SYNTHETIC');await f.review(p,m);const r=f.s.state().reviews[0];
 assert.equal(r.account,'MODE_A_SPOT_SYNTHETIC');const a=await f.s.act({reviewId:r.id,mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'});
 assert.equal(a.status,'RECORDED');near(f.a.summary().positions[0].quantity,p.quantity*.75,1e-9);
 assert.equal(f.a.reconcile().status,'RECONCILED');assert.equal(f.d.summary().balanceUsd,100000);
});
test('Deterministic SL/TP does not require any model; prevents stale Dimon duplicate close',async t=>{
 const f=fixture(t,{verdict:'CLOSE'}),p=f.openPerp(),m=f.mandate(p);await f.review(p,m);
 f.advance(8000);await f.d.observe(async()=>f.dq('BTC',98));assert.equal(f.d.summary().positions.length,0);
 await assert.rejects(f.s.act({reviewId:f.s.state().reviews[0].id,mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'}),/POSITION_NOT_FOUND/);
 assert.equal(f.d.summary().events.filter(e=>e.kind==='CLOSE').length,1);
});
test('UI and route allow only local PAPER actions, with no direct live broker interface',()=>{
 const root=path.join(__dirname,'../public');const html=fs.readFileSync(path.join(root,'derivatives-terminal-v704.html'),'utf8'),ui=fs.readFileSync(path.join(root,'portfolio-supervision-v709.js'),'utf8'),server=fs.readFileSync(path.join(__dirname,'../server.js'),'utf8');
 assert.match(html,/portfolioSupervisorV709/);assert.match(html,/psReviewBtn/);assert.match(html,/psMandate/);assert.match(ui,/portfolio-supervision-v709/);
 assert.match(server,/portfolioSupervisionV709/);assert.doesNotMatch(ui,/api\/live-order|privateKey|walletSign/i);
});
test('Multiple reductions maintain original position identity and later full closure reconciles without double fees',t=>{
 const f=fixture(t),p=f.openPerp(),link={actionId:'v709-internal-finance-1'},q=f.dq();const original=f.d.summary().balanceUsd;
 const a=f.d.close('BTC',q,{reason:'DIMON_SUPERVISED_REDUCE',quantity:p.quantity*.2,managementLink:link});
 const b=f.d.close('BTC',q,{reason:'DIMON_SUPERVISED_REDUCE',quantity:p.quantity*.1,managementLink:{actionId:'v709-internal-finance-2'}});
 const live=f.d.summary().positions[0];near(live.quantity,p.quantity*.7,1e-10);
 const c=f.d.close('BTC',q,{reason:'DIMON_SUPERVISED_CLOSE',managementLink:{actionId:'v709-internal-finance-3'}});
 assert.equal(f.d.summary().positions.length,0);assert.equal(f.d.audit().reconciliation.status,'RECONCILED');
 near(f.d.summary().balanceUsd,original+a.netUsd+b.netUsd+c.netUsd,.01);assert.equal(f.d.summary().events.filter(e=>['REDUCE','CLOSE'].includes(e.kind)).length,3);
});
test('Simultaneous duplicate close requests produce exactly one underlying financial event',async t=>{
 const f=fixture(t,{verdict:'CLOSE'}),p=f.openPerp(),m=f.mandate(p);await f.review(p,m);const id=f.s.state().reviews[0].id;
 const [a,b]=await Promise.all([f.s.act({reviewId:id,mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'}),
  f.s.act({reviewId:id,mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'})]);
 assert.equal(a.id,b.id);assert(a.duplicate||b.duplicate);assert.equal(f.d.summary().events.filter(e=>e.kind==='CLOSE').length,1);
});
test('Stale Dimon review is blocked from adjusting the portfolio even if mandate still active',async t=>{
 const f=fixture(t,{verdict:'CLOSE'}),p=f.openPerp(),m=f.mandate(p,'MODE_B_DERIVATIVES',{ttlMinutes:120});
 await f.review(p,m);f.advance(301000);
 await assert.rejects(f.s.act({reviewId:f.s.state().reviews[0].id,mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'}),/REVIEW_TOO_OLD/);
 assert.equal(f.d.summary().positions.length,1);
});
test('Owner cannot rearm expired, active, or revoked supervision mandates',t=>{
 const f=fixture(t),p=f.openPerp(),m=f.mandate(p);
 assert.throws(()=>f.s.rearm({mandateId:m.id,approval:'REARM BOUNDED PAPER SUPERVISION'}),/PAUSED_MANDATE/);
 f.s.revoke({mandateId:m.id,approval:'REVOKE PAPER SUPERVISION'});
 assert.throws(()=>f.s.rearm({mandateId:m.id,approval:'REARM BOUNDED PAPER SUPERVISION'}),/PAUSED_MANDATE/);
});
test('No paper position may be increased, opened, or reversed under ordinary supervision mandate',async t=>{
 const f=fixture(t),p=f.openPerp(),m=f.mandate(p);
 assert.throws(()=>f.s.createMandate({account:m.account,positionId:p.id,actions:['OPEN'],clientRequestId:'mandate-rejected-open',approval:'AUTHORISE BOUNDED PAPER SUPERVISION'}),/ACTION_SCOPE_INVALID/);
 assert.throws(()=>f.s.createMandate({account:m.account,positionId:p.id,actions:['REVERSE'],clientRequestId:'mandate-reverse-open',approval:'AUTHORISE BOUNDED PAPER SUPERVISION'}),/ACTION_SCOPE_INVALID/);
 assert.equal(f.d.summary().orders.length,1);
});
test('Duplicate reviewed request ID cannot cause repeated paid Hermes calls',async t=>{
 const f=fixture(t),p=f.openPerp(),m=f.mandate(p),id='review-dedup-123456';const args={clientRequestId:id,account:m.account,positionId:p.id,mandateId:m.id,question:'Please assess the real current downside risk of this fictional position'};
 f.s.review(args);for(let i=0;i<80&&f.s.jobStatus(id).status==='RUNNING';i++)await delay(5);
 const again=f.s.review(args);assert.equal(again.duplicate,true);assert.equal(f.calls.length,1);
});
test('Review with three specialists requires explicit cost authorisation and captures all receipts',async t=>{
 const f=fixture(t),p=f.openPerp(),id='review-three-012345';assert.throws(()=>f.s.review({clientRequestId:id,account:'MODE_B_DERIVATIVES',positionId:p.id,
  question:'Please independently review the position and determine whether holding is defensible',requireSpecialists:true,approval:'AUTHORISE DIMON HERMES REVIEW'}),/THREE_AGENT_COST_APPROVAL/);
 f.s.review({clientRequestId:id,account:'MODE_B_DERIVATIVES',positionId:p.id,question:'Please independently review the position and determine whether holding is defensible',
  requireSpecialists:true,approval:'AUTHORISE THREE HERMES REVIEWS'});
 for(let i=0;i<80&&f.s.jobStatus(id).status==='RUNNING';i++)await delay(5);
 assert.equal(f.s.jobStatus(id).status,'COMPLETE');assert.equal(f.s.state().reviews[0].specialistReviews.length,2);assert.deepEqual(f.calls.map(c=>c.agent),['Dimon','Meridian','Circuit']);
});
test('An agent recommendation cannot alter old manual attribution',async t=>{
 const f=fixture(t,{verdict:'CLOSE'}),p=f.openSpot(),m=f.mandate(p,'MODE_A_SPOT_SYNTHETIC');await f.review(p,m);
 const x=f.s.state().reviews[0];assert.equal(x.context.origin,'OWNER_MANUAL');await f.s.act({reviewId:x.id,mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'});
 const closed=f.a.auditLedger().events.find(e=>e.kind==='CLOSE');assert(closed.data.managementLink);
 const order=f.a.summary().orders.find(o=>o.clientOrderId==='spot-entry-709-1');assert.equal(order.source,'OWNER_MANUAL');
});
test('Source remains non-exchange and respects both independent $100k seed ledgers',t=>{
 const f=fixture(t),initial=f.s.state();assert.equal(initial.accounts.length,2);assert(initial.accounts.every(x=>x.balanceUsd===100000));
 const source=fs.readFileSync(path.join(__dirname,'../institution/portfolioSupervisionV709.js'),'utf8');
 assert.doesNotMatch(source,/POST\s+https?:\/\/.*exchange.*order|wallet\.sign|private[_-]?key/i);
 assert.match(source,/localOnly/);assert.match(source,/PAPER/);
});
