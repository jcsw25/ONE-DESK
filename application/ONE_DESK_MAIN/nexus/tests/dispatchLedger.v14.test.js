'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const os=require('node:os');const path=require('node:path');const crypto=require('node:crypto');
const {create,STATE}=require('../institution/dispatchLedger');
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'ld-step3-dispatch-'));
const args={proposalId:'LD-CR-11111111-1111-1111-1111-111111111111',agentId:'alpha',profileName:'Alpha',requestId:'idem_1234567890123456',approvalAuditId:'owner-approval-record',dispatchAuditId:'dispatch-intent-record'};
const receipt={responseText:'Research draft is limited by available data.',messageId:'hermes-abc',evidenceType:'hermes_messenger_model_response',verification:'unverified_model_text'};
receipt.responseSha256=crypto.createHash('sha256').update(receipt.responseText).digest('hex');
test('initial state is empty, trading off and no auto retry',()=>{const d=create({directory:temp()});assert.deepEqual(d.list(),[]);assert.equal(d.status().trading,'OFF');assert.equal(d.status().autoRetry,false);});
test('durably stores accepted gateway event and model response, then loads after restart',()=>{
 const dir=temp(),d=create({directory:dir});const x=d.reserve(args).attempt;
 assert.equal(d.get(x.attemptId).state,STATE.RESERVED);
 d.markAdmitted(x.attemptId,{profileName:'Alpha',receiptType:'hermes_prompt_admitted'});
 d.capture(x.attemptId,receipt);
 const saved=create({directory:dir}).get(x.attemptId);
 assert.equal(saved.state,STATE.CAPTURED);assert.equal(saved.response.text,receipt.responseText);assert.equal(saved.response.researchValidated,false);
});
test('restart before gateway response leaves uncertain state and prevents retry',()=>{
 const dir=temp(),a=create({directory:dir});const x=a.reserve(args).attempt;
 const b=create({directory:dir});assert.equal(b.get(x.attemptId).state,STATE.RESTART);
 assert.throws(()=>b.reserve({...args,requestId:'idem_another_123456789'}),/WORKER_ALREADY_DISPATCHED_OR_UNCERTAIN/);
 assert.throws(()=>b.markAdmitted(x.attemptId,{profileName:'Alpha',receiptType:'hermes_prompt_admitted'}));
});
test('restart after admission also remains uncertain',()=>{
 const dir=temp(),a=create({directory:dir});const x=a.reserve(args).attempt;
 a.markAdmitted(x.attemptId,{profileName:'Alpha',receiptType:'hermes_prompt_admitted'});
 assert.equal(create({directory:dir}).get(x.attemptId).state,STATE.RESTART);
});
test('idempotent retry returns identical record, not a second send',()=>{
 const d=create({directory:temp()});const first=d.reserve(args);const second=d.reserve(args);assert.equal(first.reused,false);assert.equal(second.reused,true);assert.equal(first.attempt.attemptId,second.attempt.attemptId);assert.equal(d.list().length,1);
});
test('same request ID for different agent or proposal is forbidden',()=>{
 const d=create({directory:temp()});d.reserve(args);
 assert.throws(()=>d.reserve({...args,agentId:'sigma',profileName:'Sigma'}),/IDEMPOTENCY_CONFLICT/);
 assert.throws(()=>d.reserve({...args,proposalId:'LD-CR-22222222-2222-2222-2222-222222222222'}),/IDEMPOTENCY_CONFLICT/);
});
test('same workstream with different request ID is never double-sent',()=>{
 const d=create({directory:temp()});d.reserve(args);
 assert.throws(()=>d.reserve({...args,requestId:'idem_another_123456789'}),/WORKER_ALREADY_DISPATCHED_OR_UNCERTAIN/);
});
test('a second different approved worker can have a distinct attempt',()=>{
 const d=create({directory:temp()});d.reserve(args);d.reserve({...args,agentId:'sigma',profileName:'Sigma',requestId:'idem_sigma_123456789012'});assert.equal(d.list().length,2);
});
test('rejects response without prior admission, wrong worker, wrong digest and forged proof',()=>{
 const d=create({directory:temp()});const x=d.reserve(args).attempt;
 assert.throws(()=>d.capture(x.attemptId,receipt));assert.throws(()=>d.markAdmitted(x.attemptId,{profileName:'Sigma',receiptType:'hermes_prompt_admitted'}));
 d.markAdmitted(x.attemptId,{profileName:'Alpha',receiptType:'hermes_prompt_admitted'});
 assert.throws(()=>d.capture(x.attemptId,{...receipt,responseSha256:'x'}));
 assert.throws(()=>d.capture(x.attemptId,{...receipt,verification:'verified'}));
});
test('failed before admission is distinct from admitted uncertain outcome',()=>{
 const d=create({directory:temp()});const x=d.reserve(args).attempt;
 d.fail(x.attemptId,{code:'NO_SEND',admitted:false});assert.equal(d.get(x.attemptId).state,STATE.FAILED);
 const y=d.reserve({...args,agentId:'sigma',profileName:'Sigma',requestId:'idem_sigma_123456789012'}).attempt;
 d.markAdmitted(y.attemptId,{profileName:'Sigma',receiptType:'hermes_prompt_admitted'});
 d.fail(y.attemptId,{code:'GATEWAY_DISCONNECTED',admitted:false});assert.equal(d.get(y.attemptId).state,STATE.UNCERTAIN);
});
test('corrupted hash chain fails closed and preserves the original bytes',()=>{
 const dir=temp(),d=create({directory:dir});d.reserve(args);const f=path.join(dir,'collaboration-dispatch-v1.json'),before=fs.readFileSync(f,'utf8');
 fs.writeFileSync(f,before.replace('Alpha','Evil'));
 assert.throws(()=>create({directory:dir}),/DISPATCH_DIGEST_MISMATCH/);assert.match(fs.readFileSync(f,'utf8'),/Evil/);
});
test('unknown agent identities never enter journal',()=>{
 const d=create({directory:temp()});assert.throws(()=>d.reserve({...args,agentId:'hale'}));assert.equal(d.list().length,0);
});
test('captured responses cannot be changed a second time',()=>{
 const d=create({directory:temp()}),x=d.reserve(args).attempt;d.markAdmitted(x.attemptId,{profileName:'Alpha',receiptType:'hermes_prompt_admitted'});d.capture(x.attemptId,receipt);
 assert.throws(()=>d.capture(x.attemptId,receipt));assert.throws(()=>d.fail(x.attemptId,{code:'FAIL'}));
});
