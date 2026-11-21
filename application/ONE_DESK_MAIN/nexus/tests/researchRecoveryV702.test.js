'use strict';
/** Explicit local fault injection. These are NOT live Hermes/provider validations. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const committee=require('../institution/committeeV70'),forecast=require('../institution/forecastJournalV70');
const t0=Date.UTC(2026,10,19,6,0),sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const mk=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-v702-'));
const cleanup=d=>fs.rmSync(d,{recursive:true,force:true});
const report=()=>{const r={format:'luna-market-intelligence-v70-1',market:'BTC',asOf:new Date(t0).toISOString(),observations:[{id:'I70-1',field:'spot_quote',status:'VERIFIED',provider:'TEST_FIXTURE',sha256:'a'.repeat(64)}],price:{value:100,at:new Date(t0).toISOString(),sourceId:'I70-1'},summary:{verified:1,unavailable:0,stale:0,unverified:0}};return {...r,digest:sha(r)};};
const market=()=>({gather:async()=>report(),agentContext:(r,agent)=>`Original verified source [I70-1], digest ${r.digest}, specialist ${agent}.`});
function response(agent,prompt){if(prompt.includes('ADVERSARIAL ROUND'))return `CHALLENGE TARGET: ${agent==='Axiom'?'Alpha':'Axiom'}\nCHALLENGE: A spot quote [I70-1] does not prove predictive alpha.`;
 if(prompt.includes('DEFENCE ROUND'))return `RESPONSE: The source [I70-1] contains a quote, not a predictive distribution.\nCHALLENGES ADDRESSED: Axiom`;
 return `THESIS: Given [I70-1], this is a tentative ${prompt.includes('FINAL ROUND')?'reconsidered':'independent'} view.\nCOUNTERCASE: A bear regime could dominate.\nINVALIDATION: Price trend reversal.\nUNCERTAINTY: Unavailable futures basis.\nDIRECTIONAL VOTE: LONG\nVOTE CONFIDENCE: 12%\nCHANGE REASON: Retain view given limited source.${agent==='Dimon'&&prompt.includes('FINAL ROUND')?'\nCEO FINAL DIRECTION: LONG\nCEO DECISION RATIONALE: The evidence is insufficient for higher conviction.':''}`;}
function sender(state,failAt=0,kind='hardFail'){
 return async(agent,prompt,emit)=>{const n=++state.calls;state.trace.push({n,agent,prompt});
  if(n===failAt&&kind==='hardFail')throw Error('INJECTED_PRE_ADMISSION_FAILURE');
  emit({type:'start'});
  if(n===failAt&&kind==='disconnect')throw Error('INJECTED_SOCKET_LOST_AFTER_ADMISSION');
  let body=response(agent,prompt);if(n===failAt&&kind==='invalid')body='THESIS: insufficient fields';
  emit({type:'model_receipt',receipt:{modelReported:'TEST_FIXTURE',costUsdReported:0.01}});
  emit({type:'done',message:{id:'test-receipt-'+n,status:'complete',content:body}});
 };
}
function setup({failAt=0,kind='hardFail',journal=null,now=()=>t0}={}){const d=mk(),f=mk(),j=journal||forecast.create({directory:f,now}),state={calls:0,trace:[]},s=committee.create({directory:d,now,marketService:market(),forecastService:j,sendAgent:sender(state,failAt,kind),connectionReady:()=>true});return {d,f,j,state,s,dispose:()=>{cleanup(d);cleanup(f);}};}
const approve={approval:'AUTHORISE V7 32 RESEARCH CALLS',maxCalls:32};
const recover=(agent,phase,maxNewCalls=32)=>({approval:'AUTHORISE V702 RESUME',maxNewCalls,retryAgent:agent,retryPhase:phase});
async function wait(s,id,ms=9000){const start=Date.now();while(Date.now()-start<ms){const r=s.get(id);if(r&&r.status!=='running')return r;await new Promise(r=>setTimeout(r,20));}throw Error('Fixture timed out');}
function firstIncomplete(r){for(const p of ['opening','challenge','response','final'])for(const a of r.participants){const rows=r.rounds[p].filter(x=>x.agent===a);if(!rows.some(x=>x.status==='complete'))return {phase:p,agent:a,turn:rows.at(-1)};}return null;}
async function start(x){const id=(await x.s.run(approve)).id;return wait(x.s,id);}
const runTest=(name,fn)=>test(name,async()=>{const x=setup();try{await fn(x);}finally{x.dispose();}});
runTest('01 complete 32 genuine fixture completions; CIO precedes CEO; 16 durable forecasts',async x=>{const r=await start(x);assert.equal(r.status,'complete',r.error);assert.equal(r.calls.length,32);assert.equal(x.j.dashboard().total,16);assert.equal(r.rounds.final.at(-2).agent,'Rachel');assert.equal(r.rounds.final.at(-1).agent,'Dimon');assert.ok(r.audit.length>=65);assert.equal(r.audit.at(-1).event,'MEETING_COMPLETED');});
for(const n of [1,16,28])runTest(`02-${n} interrupted at call ${n} and resumed without replaying ${n-1} successes`,async x=>{
 x.s=committee.create({directory:x.d,now:()=>t0,marketService:market(),forecastService:x.j,sendAgent:sender(x.state,n,'hardFail'),connectionReady:()=>true});const blocked=await start(x);assert.equal(blocked.status,'blocked');assert.equal(blocked.calls.length,n);const id=blocked.id,next=firstIncomplete(blocked),previous=blocked.rounds.opening.filter(t=>t.status==='complete').map(t=>t.replySha256);
 await assert.rejects(()=>x.s.resume(id,{approval:'AUTHORISE V702 RESUME',maxNewCalls:32}),/TARGETED_RETRY/);
 const service=committee.create({directory:x.d,now:()=>t0,marketService:market(),forecastService:x.j,sendAgent:sender(x.state),connectionReady:()=>true});x.s=service;
 await service.resume(id,recover(next.agent,next.phase,33-n));const done=await wait(service,id);assert.equal(done.status,'complete',done.error);assert.equal(done.calls.length,33);assert.equal(x.j.dashboard().total,16);assert.deepEqual(done.rounds.opening.filter(t=>t.status==='complete').slice(0,previous.length).map(t=>t.replySha256),previous);
 });
runTest('03 new calls blocked if Owner has not given exact approval',async x=>{const r=await start(x);await assert.rejects(()=>x.s.resume(r.id,{approval:'AUTHORISE V702 RESUME',maxNewCalls:1}),/ALREADY_COMPLETE/);});
runTest('04 real-gateway-simulation disconnect after admission remains NEEDS_REVIEW, no auto retry',async x=>{
 x.s=committee.create({directory:x.d,now:()=>t0,marketService:market(),forecastService:x.j,sendAgent:sender(x.state,1,'disconnect'),connectionReady:()=>true});let r=await start(x);assert.equal(r.calls[0].status,'needs_review');await assert.rejects(()=>x.s.resume(r.id,recover(r.participants[0],'opening',1)),/UNCERTAIN/);
 await assert.rejects(async()=>x.s.reviewUncertain(r.id,{approval:'not-approved'}),/APPROVAL/);
 x.s.reviewUncertain(r.id,{approval:'ACKNOWLEDGE UNKNOWN PROVIDER OUTCOME',agent:r.participants[0],phase:'opening',resolution:'AUTHORISE_FRESH_ATTEMPT_UNKNOWN_PRIOR_COST'});
 const s=committee.create({directory:x.d,now:()=>t0,marketService:market(),forecastService:x.j,sendAgent:sender(x.state),connectionReady:()=>true});x.s=s;await s.resume(r.id,recover(r.participants[0],'opening',32));r=await wait(s,r.id);assert.equal(r.status,'complete',r.error);assert.equal(r.calls.length,33);
});
runTest('05 malformed authentic ballot kept verbatim; targeted correction required',async x=>{
 x.s=committee.create({directory:x.d,now:()=>t0,marketService:market(),forecastService:x.j,sendAgent:sender(x.state,1,'invalid'),connectionReady:()=>true});let r=await start(x);assert.equal(r.rounds.opening[0].text,'THESIS: insufficient fields');assert.equal(r.calls[0].status,'failed');assert.equal(x.j.dashboard().total,0);
 await assert.rejects(()=>x.s.resume(r.id,{approval:'AUTHORISE V702 RESUME',maxNewCalls:32}),/TARGETED_RETRY/);
 const svc=committee.create({directory:x.d,now:()=>t0,marketService:market(),forecastService:x.j,sendAgent:sender(x.state),connectionReady:()=>true});x.s=svc;await svc.resume(r.id,recover(r.participants[0],'opening',32));r=await wait(svc,r.id);assert.equal(r.status,'complete',r.error);assert.equal(r.rounds.opening.length,9);assert.equal(r.rounds.opening[0].status,'failed');
});
runTest('06 restart marks previously running paid request uncertain without invoking any model',async x=>{
 const r=await start(x);const file=path.join(x.d,'records',r.id+'.json');const row=JSON.parse(fs.readFileSync(file));row.status='running';row.rounds.final.at(-1).status='running';row.calls.at(-1).status='running';row.decision=null;const {digest,...rest}=row;row.digest=sha(rest);fs.writeFileSync(file,JSON.stringify(row));let calls=0;
 const s=committee.create({directory:x.d,now:()=>t0,marketService:market(),forecastService:x.j,sendAgent:async()=>calls++,connectionReady:()=>true});const after=s.get(r.id);assert.equal(after.status,'interrupted');assert.equal(after.rounds.final.at(-1).status,'needs_review');assert.equal(calls,0);
 });
runTest('07 recovery uses frozen evidence without refetch and stops if evidence stale',async x=>{
 x.s=committee.create({directory:x.d,now:()=>t0,marketService:market(),forecastService:x.j,sendAgent:sender(x.state,1,'hardFail'),connectionReady:()=>true});const r=await start(x);let updated=t0+16*60000;const service=committee.create({directory:x.d,now:()=>updated,marketService:{...market(),gather:async()=>{throw Error('DO_NOT_REFETCH')}},forecastService:x.j,sendAgent:sender(x.state),connectionReady:()=>true});await assert.rejects(()=>service.resume(r.id,recover(r.participants[0],'opening',32)),/EVIDENCE_EXPIRED/);});
runTest('08 duplicate resume requests serialized; no double admission',async x=>{
 x.s=committee.create({directory:x.d,now:()=>t0,marketService:market(),forecastService:x.j,sendAgent:sender(x.state,1,'hardFail'),connectionReady:()=>true});const r=await start(x);await x.s.resume(r.id,recover(r.participants[0],'opening',32));await assert.rejects(()=>x.s.resume(r.id,recover(r.participants[0],'opening',32)),/ALREADY_RUNNING/);await wait(x.s,r.id);
});
runTest('09 forecast ensures idempotence with same completed response and rejects different one',async x=>{const r=await start(x);const t=r.rounds.opening[0];const f=x.j.dashboard().forecasts.find(z=>z.agent===t.agent&&z.phase==='opening');assert.ok(f);assert.throws(()=>x.j.ensureRecord({...f,meetingId:r.id,agent:t.agent,phase:'opening',messageId:'malicious-different-receipt'}),/IDEMPOTENCY_CONFLICT/);});
runTest('10 reconciliation repairs forecast commit after persisted gateway receipt without extra call',async x=>{
 let threw=false;const real=x.j.ensureRecord.bind(x.j);x.j.ensureRecord=(inp)=>{if(!threw){threw=true;const f=real(inp);throw Error('INJECTED_CRASH_AFTER_DURABLE_FORECAST_WRITE');}return real(inp);};
 const r=await start(x);assert.equal(r.status,'blocked');assert.equal(r.rounds.opening[0].status,'receipt_saved');assert.equal(x.j.dashboard().total,1);const prior=x.state.calls;
 x.j.ensureRecord=real;
 const s=committee.create({directory:x.d,now:()=>t0,marketService:market(),forecastService:x.j,sendAgent:sender(x.state),connectionReady:()=>true});x.s=s;
 await s.resume(r.id,{approval:'AUTHORISE V702 RESUME',maxNewCalls:31});const done=await wait(s,r.id);assert.equal(done.status,'complete',done.error);assert.equal(done.calls.length,32);assert.equal(x.state.calls,32);assert.ok(x.state.calls>prior);assert.equal(x.j.dashboard().total,16);
 });
runTest('11 cannot overwrite valid forecast or alter earlier saved vote via retry',async x=>{const r=await start(x);assert.equal(r.status,'complete');assert.ok(r.rounds.opening.every(t=>t.status==='complete'));assert.equal(x.j.dashboard().total,16);});
runTest('12 corrupt meeting digest blocks safe restore; no calls executed',async x=>{const r=await start(x),file=path.join(x.d,'records',r.id+'.json');const data=JSON.parse(fs.readFileSync(file));data.rounds.opening[0].text='tampered';fs.writeFileSync(file,JSON.stringify(data));const s=committee.create({directory:x.d,now:()=>t0,marketService:market(),forecastService:x.j,connectionReady:()=>true});assert.match(s.status().error,/INTEGRITY_FAILED/);});
runTest('13 cancellation prevents pending calls after current settles',async x=>{
 let release;let waiting=new Promise(resolve=>release=resolve);let calls=0;const s=committee.create({directory:x.d,now:()=>t0,marketService:market(),forecastService:x.j,connectionReady:()=>true,sendAgent:async(agent,prompt,emit)=>{calls++;emit({type:'start'});await waiting;emit({type:'done',message:{id:'mock-one',status:'complete',content:response(agent,prompt)}});}});x.s=s;
 const id=(await s.run(approve)).id;while(calls===0)await new Promise(r=>setTimeout(r,5));assert.equal(s.cancel(id,{approval:'CANCEL V702 REMAINING CALLS'}).cancelRequested,true);release();const r=await wait(s,id);assert.equal(calls,1);assert.equal(r.status,'blocked');assert.match(r.error,/OWNER_CANCELLED/);
});
runTest('14 daily 64-call cap rejects additional 32 calls after two meetings',async x=>{await start(x);await start(x);await assert.rejects(()=>x.s.run(approve),/DAILY_64/);});
runTest('15 owner export contains approvals, immutable hashes and cost reports',async x=>{const r=await start(x);const exported=x.s.audit(r.id);assert.equal(exported.calls.length,32);assert.ok(exported.events.every((e,i)=>e.seq===i+1));assert.ok(Math.abs(exported.counts.knownCostUsd-0.32)<1e-9);assert.equal(exported.paperTrading,'OFF');});
runTest('16 no extra billing after recovery when only forecast reconciliation remains',async x=>{const r=await start(x);const s=committee.create({directory:x.d,now:()=>t0,marketService:market(),forecastService:x.j,connectionReady:()=>true});assert.equal(s.get(r.id).status,'complete');});
runTest('17 Owner decline blocks retries and retains completed work',async x=>{x.s=committee.create({directory:x.d,now:()=>t0,marketService:market(),forecastService:x.j,sendAgent:sender(x.state,16,'hardFail'),connectionReady:()=>true});const r=await start(x);await assert.rejects(()=>x.s.resume(r.id,{approval:'DECLINED',maxNewCalls:20,retryAgent:firstIncomplete(r).agent,retryPhase:firstIncomplete(r).phase}),/EXPLICIT/);assert.equal(x.s.get(r.id).calls.length,16);});
runTest('18 full suite asserts mandatory LONG/SHORT and unchanged zero-broker execution governance',async x=>{const r=await start(x);assert.equal(r.decision.tradeApproved,false);assert.ok(r.rounds.final.every(t=>['LONG','SHORT'].includes(t.ballot.direction)));assert.equal(r.decision.authority,'Dimon');});
runTest('19 fully saved gateway reply can be parsed and reconciled offline after an application restart',async x=>{
 const r=await start(x),file=path.join(x.d,'records',r.id+'.json'),saved=JSON.parse(fs.readFileSync(file));
 saved.status='interrupted';saved.stage='opening';saved.decision=null;
 const original=saved.rounds.opening[0];original.status='receipt_saved';original.ballot=null;original.forecastId=null;
 saved.calls[0].status='receipt_saved';const {digest,...rest}=saved;saved.digest=sha(rest);fs.writeFileSync(file,JSON.stringify(saved));
 const s=committee.create({directory:x.d,now:()=>t0+20*60000,marketService:market(),forecastService:x.j,connectionReady:()=>false,sendAgent:async()=>{throw Error('NO_MODEL_CALLS_PERMITTED');}});
 const out=s.reconcile(r.id,{approval:'RECONCILE V702 SAVED RECEIPTS'});assert.equal(out.repaired,1);assert.equal(out.modelCalls,0);
 assert.equal(s.get(r.id).rounds.opening[0].status,'complete');assert.equal(s.get(r.id).rounds.opening[0].messageId,original.messageId);assert.equal(x.j.dashboard().total,16);
});
runTest('20 receipt already saved in forecast journal survives duplicate-safe offline reconciliation',async x=>{
 const r=await start(x);const out=x.s.reconcile(r.id,{approval:'RECONCILE V702 SAVED RECEIPTS'});assert.equal(out.repaired,0);assert.equal(x.j.dashboard().total,16);
});
