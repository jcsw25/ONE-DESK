'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createLoop,stagePrompt,sha256,ROLES,MAX_INPUT,MAX_OUTPUT}=require('../institution/supervisedHermesResearchLoop');
const Q='Design a falsifiable, data-free study of BTC volatility persistence.';
const fake=async({name,phase,prompt,inputSha256})=>({sessionId:`session-${name}`,receiptId:'local-event-12345678-1234-4123-8123-123456789abc',receiptType:'local_message_complete_observed',text:`${name}/${phase} hypothesis; data and tools not used`,promptSha256:inputSha256});
test('fixed four-stage Rachel → Alpha → Sigma → Rachel sequence',async()=>{
 const order=[],loop=createLoop({exchange:async x=>{order.push(x);return fake(x)}});const out=await loop.run(Q);
 assert.deepEqual(order.map(x=>x.name),ROLES);assert.equal(out.stages.length,4);
 assert.equal(out.state,'completed_unverified_research');assert.equal(out.trading,'OFF');assert.equal(out.ownerSigned,false);
 assert.match(order[2].prompt,/Alpha\/research hypothesis/);assert.match(order[3].prompt,/Sigma\/critique hypothesis/);
 assert.match(order[3].prompt,new RegExp(sha256(out.stages[2].text)));
 assert.equal(out.stages[3].name,'Rachel');
});
test('no job replay after success',async()=>{const l=createLoop({exchange:fake});await l.run(Q);await assert.rejects(l.run(Q),/PILOT_REPLAY_DISABLED/);});
test('no job replay after uncertain Hermes disconnect',async()=>{
 let n=0;const l=createLoop({exchange:async x=>{n++;if(n===2)throw Error('WebSocket closed');return fake(x)}});
 await assert.rejects(l.run(Q),e=>e.partialRecord?.stages.length===1&&e.partialRecord?.state==='interrupted_do_not_retry');
 await assert.rejects(l.run(Q),/PILOT_REPLAY_DISABLED/);
});
test('rejects invalid question',async()=>{const l=createLoop({exchange:fake});await assert.rejects(l.run(''),/INVALID_RESEARCH_QUESTION/);});
test('no continuation from overlength model text; do not truncate evidence',async()=>{
 const l=createLoop({exchange:async x=>({...await fake(x),text:'a'.repeat(5600)})});
 await assert.rejects(l.run(Q),e=>e.code==='AGENT_RESPONSE_TOO_LARGE_FOR_SAFE_HANDOFF'&&e.partialRecord?.stages.length===0);
});
test('all prompts restrict trading and give independent agent role',()=>{
 const r={rachelCharter:{sha256:sha256('a'),text:'a'},alpha:{sha256:sha256('b'),text:'b'},sigma:{sha256:sha256('c'),text:'c'}};
 for(const name of ROLES){const s=stagePrompt(name,Q,r);assert.match(s,/TRADING: OFF/);assert.match(s,/NO tools/);assert.ok(s.length<=MAX_INPUT);}
});
test('rejects handoffs missing the locally observed completion receipt',async()=>{
 const l=createLoop({exchange:async x=>({...await fake(x),receiptId:undefined})});
 await assert.rejects(l.run(Q),e=>e.code==='GATEWAY_EVIDENCE_REQUIRED');
});
test('rejects a fake gateway message ID in place of local event evidence',async()=>{
 const l=createLoop({exchange:async x=>({sessionId:'fake-session',messageId:'made-up-id',text:'Looks plausible'})});
 await assert.rejects(l.run(Q),e=>e.code==='GATEWAY_EVIDENCE_REQUIRED');
});
test('rejects an event receipt of the wrong type',async()=>{
 const l=createLoop({exchange:async x=>({...await fake(x),receiptType:'gateway_signed'})});
 await assert.rejects(l.run(Q),e=>e.code==='GATEWAY_EVIDENCE_REQUIRED');
});

test('R4 retains full mid-sized replies and hands all four stages through without truncation',async()=>{
 const initial='ANALYSIS\n'+'hypothesis and control, '.repeat(145);
 assert.ok(initial.length>1600&&initial.length<MAX_OUTPUT);
 const calls=[];const loop=createLoop({exchange:async x=>{calls.push(x);return {...await fake(x),text:initial};}});
 const out=await loop.run(Q);
 assert.equal(out.stages.length,4);
 assert.equal(out.state,'completed_unverified_research');
 assert.equal(out.stages.every(s=>s.text===initial&&s.sha256===sha256(initial)),true);
 assert.ok(calls[3].prompt.length<=MAX_INPUT);
 assert.match(calls[3].prompt,new RegExp(sha256(initial)));
});
test('R4 records true length when a reply exceeds remaining safety ceiling; no truncation',async()=>{
 const l=createLoop({exchange:async x=>({...await fake(x),text:'L'.repeat(MAX_OUTPUT+1)})});
 await assert.rejects(l.run(Q),e=>e.code==='AGENT_RESPONSE_TOO_LARGE_FOR_SAFE_HANDOFF' &&
   e.replyCharacters===MAX_OUTPUT+1 && e.maxReplyCharacters===MAX_OUTPUT && e.partialRecord?.stages.length===0);
});
