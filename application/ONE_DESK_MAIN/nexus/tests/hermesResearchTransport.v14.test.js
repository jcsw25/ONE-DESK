'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const {createTransport,resolveWorker,workOrder}=require('../institution/hermesResearchTransport');
const order={taskId:'LD-CD-11111111-1111-1111-1111-111111111111',proposalId:'LD-CR-22222222-2222-2222-2222-222222222222',agentId:'alpha',question:'Are costs significant?',objective:'Propose a falsifiable theory',acceptance:'List limitations and data requirements',approvalAuditId:'audit-reference-0001'};
test('registered Alpha and Sigma are resolved to exact Hermes names',()=>{assert.equal(resolveWorker('alpha').name,'Alpha');assert.equal(resolveWorker('sigma').name,'Sigma');});
for(const id of ['rachel','hale','Hale','Elon','unknown','alpha '])test('reject non-pilot worker '+id,()=>assert.throws(()=>resolveWorker(id)));
test('internal research prompt declares no trading or unverifiable tool evidence',()=>{
 const text=workOrder(order).prompt;assert.match(text,/Owner-approved RESEARCH-ONLY/);assert.match(text,/not a new human message/);assert.match(text,/Do not claim/);assert.match(text,/Alpha \(institution-v1.3\/alpha\)/);
});
test('rejects bad charter lengths and missing approval receipt',()=>{
 assert.throws(()=>workOrder({...order,question:'x'.repeat(1201)}));assert.throws(()=>workOrder({...order,approvalAuditId:''}));
});
test('records an admitted, actually completed Hermes Messenger response',async()=>{
 let profile,admission,reply='A proposed hypothesis; not validated';
 const transport=createTransport({converse:async(name,prompt,files,emit)=>{profile=name;assert.deepEqual(files,[]);assert.match(prompt,/hypothesis|falsifiable/i);emit({type:'start'});emit({type:'delta',text:'ignored as not completion'});emit({type:'done',message:{id:'hermes-msg-1',status:'complete',content:reply}});}});
 const result=await transport.deliver({task:order,onAdmitted:r=>{admission=r;}});
 assert.equal(profile,'Alpha');assert.equal(admission.agentId,'alpha');assert.equal(result.messageId,'hermes-msg-1');assert.equal(result.responseText,reply);assert.equal(result.responseSha256,crypto.createHash('sha256').update(reply).digest('hex'));assert.equal(result.researchValidated,false);
});
for(const [name,simulate] of Object.entries({
 noAdmit:async()=>{},
 noComplete:async(_,__,___,emit)=>{emit({type:'start'});},
 doneBeforeStart:async(_,__,___,emit)=>{emit({type:'done',message:{id:'x',status:'complete',content:'ok'}});},
 unsupportedStatus:async(_,__,___,emit)=>{emit({type:'start'});emit({type:'done',message:{id:'x',status:'pending',content:'ok'}});},
 blankReply:async(_,__,___,emit)=>{emit({type:'start'});emit({type:'done',message:{id:'x',status:'complete',content:'  '}});},
 duplicateAdmit:async(_,__,___,emit)=>{emit({type:'start'});emit({type:'start'});},
 gatewayError:async(_,__,___,emit)=>{emit({type:'start'});emit({type:'error'});},
 tooLong:async(_,__,___,emit)=>{emit({type:'start'});emit({type:'done',message:{id:'x',status:'complete',content:'x'.repeat(60001)}});}
}))test('fails closed for Hermes event pattern '+name,async()=>assert.rejects(createTransport({converse:simulate}).deliver({task:order})));
test('callback errors are safely returned as rejected promise, not thrown into Hermes event loop',async()=>{
 const t=createTransport({converse:async(_,__,___,emit)=>{emit({type:'start'});emit({type:'done',message:{id:'x',status:'complete',content:'ok'}});}});
 await assert.rejects(t.deliver({task:order,onAdmitted:()=>{throw Error('persist unavailable');}}),/persist unavailable/);
});
test('never dispatches to Sigma just because Alpha was requested',async()=>{
 let agent;await createTransport({converse:async(name,_,__,emit)=>{agent=name;emit({type:'start'});emit({type:'done',message:{id:'z',status:'complete',content:'Research note'}});}}).deliver({task:{...order,agentId:'sigma'}});
 assert.equal(agent,'Sigma');
});
