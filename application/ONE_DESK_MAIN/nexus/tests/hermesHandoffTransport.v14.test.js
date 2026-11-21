'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createHandoffTransport,verifyOrder,MAX_PROMPT}=require('../institution/hermesHandoffTransport');
const {sha256}=require('../institution/researchBriefs');
const sigmaPrompt='LUNA DESK INTERNAL RESEARCH HANDOFF — SIGMA_INDEPENDENT_REVIEW\n\nBEGIN_UNTRUSTED_RESEARCH_JSON\n{"alphaEvidence":"unverified"}\nEND_UNTRUSTED_RESEARCH_JSON';
const rachelPrompt='LUNA DESK INTERNAL RESEARCH HANDOFF — RACHEL_CIO_SYNTHESIS\n\nBEGIN_UNTRUSTED_RESEARCH_JSON\n{"sigmaEvidence":"unverified"}\nEND_UNTRUSTED_RESEARCH_JSON';
const brief=(kind,prompt)=>({kind,prompt,sha256:sha256(prompt),trading:'OFF'});
const proposalId='LD-CR-11111111-1111-1111-1111-111111111111';
const packetId='LD-RP-22222222-2222-2222-2222-222222222222';
const attemptId='LD-CD-33333333-3333-3333-3333-333333333333';
const order={agentId:'sigma',proposalId,packetId,attemptId,alphaResponseSha256:'a'.repeat(64),brief:brief('SIGMA_INDEPENDENT_REVIEW',sigmaPrompt)};
const rachel={agentId:'rachel',proposalId,packetId,brief:brief('RACHEL_CIO_SYNTHESIS',rachelPrompt)};
const make=(converse,extra={})=>createHandoffTransport({enabled:true,converse,appendSignedAdmission:()=>({id:'signed-admission-0001'}),storageDirectory:'C:/PrivateTasks',...extra});
const success=async(name,prompt,files,emit,options)=>{assert.deepEqual(files,[]);assert.equal(options.storageDirectory,'C:/PrivateTasks');emit({type:'start'});emit({type:'done',message:{id:'hermes-msg-0001',status:'complete',content:'A model-only note: no data executed.'}});};
test('task handoff is inactive by default',async()=>assert.rejects(createHandoffTransport().deliver(order),/HANDOFF_TRANSPORT_DISABLED/));
test('live mode requires signed attestation and a distinct private task store',()=>{
 assert.throws(()=>createHandoffTransport({enabled:true,converse:success,storageDirectory:'C:/PrivateTasks'}));
 assert.throws(()=>createHandoffTransport({enabled:true,converse:success,appendSignedAdmission:()=>({})}));
});
test('Sigma uses exact registered profile and cryptographically bound brief',async()=>{
 let name,prompt,accepted;
 const t=make(async(n,p,files,emit,options)=>{name=n;prompt=p;await success(n,p,files,emit,options);});
 const result=await t.deliver(order,{onAdmitted:r=>accepted=r});
 assert.equal(name,'Sigma');assert.equal(prompt,sigmaPrompt);assert.equal(accepted.inputSha256,sha256(sigmaPrompt));
 assert.equal(accepted.alphaResponseSha256,order.alphaResponseSha256);assert.equal(accepted.messageId,'signed-admission-0001');
 assert.equal(result.responseSha256,sha256(result.responseText));assert.equal(result.researchValidated,false);
});
test('Rachel uses exact profile and no worker attempt ID',async()=>{
 let name;const t=make(async(n,p,files,emit,options)=>{name=n;await success(n,p,files,emit,options);});
 const result=await t.deliver(rachel);assert.equal(name,'Rachel');assert.equal(result.admissionReceipt.agentId,'rachel');
});
for(const id of ['alpha','hale','Elon','sigma ','invalid'])test('rejects disallowed handoff agent '+id,()=>assert.throws(()=>verifyOrder({...order,agentId:id})));
test('refuses modified content with unchanged digest',()=>assert.throws(()=>verifyOrder({...order,brief:{...order.brief,prompt:order.brief.prompt+'\nmore'}}),/DIGEST_MISMATCH/));
test('refuses unsupported role/brief pair',()=>assert.throws(()=>verifyOrder({...order,brief:brief('RACHEL_CIO_SYNTHESIS',sigmaPrompt)}),/DIGEST_MISMATCH/));
test('rejects input longer than real Hermes 6000 character limit without truncation',()=>{
 const p=sigmaPrompt+'z'.repeat(MAX_PROMPT);
 assert.throws(()=>verifyOrder({...order,brief:brief('SIGMA_INDEPENDENT_REVIEW',p)}),/PROMPT_LIMIT/);
});
test('rejects fake stage brief lacking research evidence markers',()=>{
 const p='Research synopsis only';assert.throws(()=>verifyOrder({...order,brief:brief('SIGMA_INDEPENDENT_REVIEW',p)}),/NOT_EVIDENCE_BOUND/);
});
for(const [name,converse] of Object.entries({
 missingAdmission:async()=>{},
 missingCompletion:async(n,p,f,emit)=>emit({type:'start'}),
 completionFirst:async(n,p,f,emit)=>emit({type:'done',message:{id:'m1',status:'complete',content:'result'}}),
 duplicateAdmission:async(n,p,f,emit)=>{emit({type:'start'});emit({type:'start'});},
 fakeCompletion:async(n,p,f,emit)=>{emit({type:'start'});emit({type:'done',message:{id:'m1',status:'pending',content:'result'}});},
 interrupted:async(n,p,f,emit)=>{emit({type:'start'});throw new Error('Connection lost');}
}))test('does not invent completion in '+name,async()=>assert.rejects(make(converse).deliver(order)));
test('requires signed admission and rejects callback failure',async()=>{
 const bad=make(success,{appendSignedAdmission:()=>null});await assert.rejects(bad.deliver(order),/SIGNED_HANDOFF_ADMISSION_UNAVAILABLE/);
 const callback=make(success);await assert.rejects(callback.deliver(order,{onAdmitted:()=>{throw new Error('Unable to persist admission');}}),/Unable to persist admission/);
});
test('no trading or independent tool claim in result',async()=>{
 const r=await make(success).deliver(order);assert.equal(r.trading,'OFF');assert.equal(r.verification,'unverified_model_text');
});
