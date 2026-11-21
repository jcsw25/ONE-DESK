 'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createLoop,stagePrompt,sha256,ROLES,MAX_INPUT,MAX_OUTPUT}=require('../institution/sixStageHermesDebateLoop');
const Q='Design and falsify BTC volatility persistence with chronological holdout and baselines.';
const receipt='local-event-12345678-1234-4123-8123-123456789abc';
const fake=async({name,phase})=>({sessionId:'session-'+name,receiptId:receipt,receiptType:'local_message_complete_observed',text:name+'/'+phase+' argument with falsifiable claims'});
test('six stages occur in fixed order with no tool or trading authorization',async()=>{
 const calls=[],out=await createLoop({exchange:async x=>{calls.push(x);return fake(x);}}).run(Q);
 assert.equal(out.stages.length,6);assert.equal(out.state,'completed_unverified_research');assert.equal(out.trading,'OFF');assert.equal(out.ownerSigned,false);
 assert.deepEqual(calls.map(x=>[x.name,x.phase]),ROLES.map(x=>[x.name,x.phase]));
 calls.forEach(x=>{assert.match(x.prompt,/NO tools/);assert.match(x.prompt,/TRADING: OFF/);assert.ok(x.prompt.length<MAX_INPUT);});
 assert.match(calls[3].prompt,/Sigma\/critique/);assert.match(calls[4].prompt,/Alpha\/rebuttal/);assert.match(calls[5].prompt,/Sigma\/reassessment/);
 assert.match(calls[5].prompt,new RegExp(sha256(out.stages[4].text)));
});
test('Alpha rebuttal addresses Sigma critique; Sigma reassessment reads rebuttal; final Rachel sees both',async()=>{
 const received=[];await createLoop({exchange:async x=>{received.push(x);return fake(x);}}).run(Q);
 assert.match(received[3].prompt,/SIGMA CRITIQUE/);assert.match(received[3].prompt,/ADDRESS EACH substantial/i);
 assert.match(received[4].prompt,/ALPHA REBUTTAL/);assert.match(received[5].prompt,/SIGMA REASSESSMENT/);
});
test('fail closed after uncertain gateway disconnect and forbid replay',async()=>{
 let n=0;const loop=createLoop({exchange:async x=>{if(++n===4)throw Error('socket lost');return fake(x);}});
 await assert.rejects(loop.run(Q),e=>e.partialRecord?.state==='interrupted_do_not_retry'&&e.partialRecord.stages.length===3);
 await assert.rejects(loop.run(Q),/PILOT_REPLAY_DISABLED/);
});
test('response length violation rejects without truncation',async()=>{
 const loop=createLoop({exchange:async x=>({...await fake(x),text:'X'.repeat(MAX_OUTPUT+1)})});
 await assert.rejects(loop.run(Q),e=>e.replyCharacters===MAX_OUTPUT+1&&e.partialRecord?.stages.length===0);
});
test('oversized final synthesis context stops before calling gateway; no truncation',async()=>{
 const rows=Array.from({length:5},(_,i)=>({sha256:sha256('x'+i),text:'x'.repeat(MAX_OUTPUT)}));
 assert.throws(()=>stagePrompt(5,Q,rows),/HANDOFF_PROMPT_TOO_LARGE_NO_TRUNCATION/);
});
test('all six accepted model text replies preserved full-length',async()=>{
 const reply='hypothesis claim, critique, evidence threshold; '.repeat(60);
 const calls=[];const out=await createLoop({exchange:async x=>{calls.push(x);return {...await fake(x),text:reply};}}).run(Q);
 assert.equal(out.stages.length,6);assert.ok(out.stages.every(s=>s.text===reply&&s.sha256===sha256(reply)));
 assert.ok(calls.at(-1).prompt.length<=MAX_INPUT);
});
test('missing completion evidence is never accepted',async()=>{
 const loop=createLoop({exchange:async x=>({...await fake(x),receiptId:undefined})});
 await assert.rejects(loop.run(Q),e=>e.code==='GATEWAY_EVIDENCE_REQUIRED');
});
test('bad role index is denied',()=>assert.throws(()=>stagePrompt(6,Q,Array(6)),/BAD_DEBATE_STAGE/));
