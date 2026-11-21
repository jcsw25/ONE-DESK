'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const os=require('node:os');const path=require('node:path');
const {create:proposals,STATES}=require('../institution/collaborationLedger');
const {create:dispatches,STATE}=require('../institution/dispatchLedger');
const {createDispatcher}=require('../institution/researchDispatch');
const {createTransport}=require('../institution/hermesResearchTransport');
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'ld-step3-service-'));
const OWNER={verified:true},RACHEL={verified:true},QUESTION='Compare a falsifiable hypothesis about spread changes';
let id=0;
function setup(overrides={}){
 const dir=temp(),proposalLedger=proposals({directory:path.join(dir,'proposals'),authorizeProposer:p=>p.proof===RACHEL,authorizeOwner:p=>p===OWNER});
 const proposal=proposalLedger.propose({by:'rachel',proposerProof:RACHEL,question:QUESTION,rationale:'Our lab needs controlled research.',workstreams:[{agentId:'alpha',objective:'Propose hypothesis',acceptance:'State evidence needed'},{agentId:'sigma',objective:'Challenge hypothesis',acceptance:'List validation limitations'}],auditId:'signed-proposal-record'});
 proposalLedger.decide({id:proposal.id,decision:'approved',reason:'Research only',ownerProof:OWNER,auditId:'signed-owner-approval-record'});
 const dispatchLedger=dispatches({directory:path.join(dir,'dispatch')});
 let calls=0,audits=0,transportCalls=0;
 const transport=overrides.transport||createTransport({converse:async(name,prompt,files,emit)=>{transportCalls++;assert.match(prompt,/RESEARCH-ONLY/);assert.equal(files.length,0);emit({type:'start'});emit({type:'done',message:{id:`hermes-message-${transportCalls}`,status:'complete',content:`${name} produced a model research note, not a verified backtest.`}});}});
 const config={enabled:true,proposalLedger,dispatchLedger,transport,authorizeOwner:p=>p.ownerProof===OWNER,verifyApprovedProposal:()=>true,appendSignedIntent:()=>{audits++;return {id:`signed-dispatch-${audits}`};},...overrides};
 const dispatcher=createDispatcher(config),requestId=()=>`research_request_${String(++id).padStart(8,'0')}`;
 return {dir,proposalLedger,proposal,dispatchLedger,dispatcher,requestId,get calls(){return calls},get audits(){return audits},get transportCalls(){return transportCalls}};
}
test('disabled dispatcher is fail closed and never calls transport',async()=>{const d=createDispatcher();assert.equal(d.status().enabled,false);await assert.rejects(d.deliver({}),/DISPATCH_NOT_ACTIVATED/);});
test('enabled dispatcher refuses missing trusted dependencies',()=>assert.throws(()=>createDispatcher({enabled:true}),/Trusted Step 3 adapters/));
test('approved Owner dispatch to Alpha generates durable model-text proof',async()=>{
 const f=setup(),out=await f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId:f.requestId()});
 assert.equal(out.attempt.state,STATE.CAPTURED);assert.equal(out.attempt.agentId,'alpha');assert.match(out.attempt.response.text,/Alpha produced/);
 assert.equal(out.attempt.response.verification,'unverified_model_text');assert.equal(out.attempt.response.researchValidated,false);
 assert.equal(f.transportCalls,1);assert.equal(f.audits,1);
 const fromDisk=dispatches({directory:path.join(f.dir,'dispatch')}).list();assert.equal(fromDisk.length,1);assert.equal(fromDisk[0].state,STATE.CAPTURED);
});
test('explicit Sigma dispatch goes to Sigma and does not impersonate Alpha',async()=>{
 const f=setup(),out=await f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'sigma',ownerProof:OWNER,requestId:f.requestId()});
 assert.equal(out.attempt.agentId,'sigma');assert.match(out.attempt.response.text,/Sigma produced/);
});
test('Owner authentication required before any signed audit or task creation',async()=>{
 const f=setup();await assert.rejects(f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:{verified:true},requestId:f.requestId()}),/OWNER_DISPATCH_AUTH_REQUIRED/);
 assert.equal(f.dispatchLedger.list().length,0);assert.equal(f.audits,0);
});
for(const who of ['hale','rachel','Delta','unknown'])test('worker '+who+' cannot be dispatched',async()=>{
 const f=setup();await assert.rejects(f.dispatcher.deliver({proposalId:f.proposal.id,agentId:who,ownerProof:OWNER,requestId:f.requestId()}));assert.equal(f.dispatchLedger.list().length,0);
});
test('rejected or pending proposal never creates a dispatch',async()=>{
 const f=setup();const pending=f.proposalLedger.propose({by:'rachel',proposerProof:RACHEL,question:QUESTION,rationale:'Other question',workstreams:f.proposal.workstreams,auditId:'signed-proposal-record'});
 await assert.rejects(f.dispatcher.deliver({proposalId:pending.id,agentId:'alpha',ownerProof:OWNER,requestId:f.requestId()}),/UNAPPROVED_RESEARCH_CHARTER/);
 f.proposalLedger.decide({id:pending.id,decision:'rejected',reason:'Reject',ownerProof:OWNER,auditId:'signed-owner-approval-record'});
 await assert.rejects(f.dispatcher.deliver({proposalId:pending.id,agentId:'alpha',ownerProof:OWNER,requestId:f.requestId()}),/UNAPPROVED_RESEARCH_CHARTER/);
 assert.equal(f.dispatchLedger.list().length,0);
});
test('signed approval must be verified externally and cannot be faked by status',async()=>{
 const f=setup({verifyApprovedProposal:()=>false});await assert.rejects(f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId:f.requestId()}),/SIGNED_APPROVAL_NOT_VERIFIED/);
 assert.equal(f.dispatchLedger.list().length,0);
});
test('unavailable signed dispatch audit prevents Hermes operation',async()=>{
 const f=setup({appendSignedIntent:()=>null});await assert.rejects(f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId:f.requestId()}),/SIGNED_DISPATCH_AUDIT_UNAVAILABLE/);
 assert.equal(f.dispatchLedger.list().length,0);
});
test('idempotent same request ID never prompts Hermes twice',async()=>{
 const f=setup(),requestId=f.requestId();const first=await f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId});
 const second=await f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId});
 assert.equal(second.reused,true);assert.equal(first.attempt.attemptId,second.attempt.attemptId);assert.equal(f.transportCalls,1);assert.equal(f.audits,1);
});
test('a different idempotency request never double-sends the same workstream',async()=>{
 const f=setup();await f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId:f.requestId()});
 await assert.rejects(f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId:f.requestId()}),/WORKER_ALREADY_DISPATCHED_OR_UNCERTAIN/);
 assert.equal(f.transportCalls,1);
});
test('gateway rejection after a possible send produces UNCERTAIN and no auto retry',async()=>{
 let calls=0;
 const f=setup({transport:{deliver:async({onAdmitted})=>{calls++;throw Error('Lost socket before admission evidence');}}});
 await assert.rejects(f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId:f.requestId()}),/Lost socket/);
 assert.equal(f.dispatchLedger.list()[0].state,STATE.UNCERTAIN);
 await assert.rejects(f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId:f.requestId()}));assert.equal(calls,1);
});
test('gateway accepted then broke: outcome uncertain and still not re-sent',async()=>{
 const f=setup({transport:{deliver:async({onAdmitted,task})=>{onAdmitted({agentId:task.agentId,profileName:'Alpha',receiptType:'hermes_prompt_admitted'});throw Error('Socket closed after admission');}}});
 await assert.rejects(f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId:f.requestId()}));
 assert.equal(f.dispatchLedger.list()[0].state,STATE.UNCERTAIN);
});
test('fabricated worker receipt is never recorded as completed research',async()=>{
 const f=setup({transport:{deliver:async({onAdmitted,task})=>{onAdmitted({agentId:task.agentId,profileName:'Alpha',receiptType:'hermes_prompt_admitted'});return {agentId:'alpha',profileName:'Alpha',gatewayAdmitted:true,researchValidated:true,trading:'OFF'};}}});
 await assert.rejects(f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId:f.requestId()}),/INVALID_WORKER_RECEIPT/);
 assert.equal(f.dispatchLedger.list()[0].state,STATE.UNCERTAIN);
});
test('multiple workers can be independently dispatched only by separate Owner calls',async()=>{
 const f=setup();await f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId:f.requestId()});
 assert.equal(f.dispatchLedger.list().length,1);
 await f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'sigma',ownerProof:OWNER,requestId:f.requestId()});
 assert.equal(f.dispatchLedger.list().length,2);assert.equal(f.transportCalls,2);
});
test('same worker cannot be raced by two requests',async()=>{
 let release;
 const gate=new Promise(resolve=>{release=resolve;});
 const f=setup({transport:{deliver:async({task,onAdmitted})=>{onAdmitted({agentId:task.agentId,profileName:'Alpha',receiptType:'hermes_prompt_admitted'});await gate;return {agentId:'alpha',profileName:'Alpha',messageId:'hermes-msg',responseText:'Note',responseSha256:require('crypto').createHash('sha256').update('Note').digest('hex'),evidenceType:'hermes_messenger_model_response',verification:'unverified_model_text',gatewayAdmitted:true,researchValidated:false,trading:'OFF'};}}});
 const a=f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId:f.requestId()});
 await assert.rejects(f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId:f.requestId()}),/WORKER_ALREADY_DISPATCHED_OR_UNCERTAIN|WORKER_BUSY/);
 release();await a;assert.equal(f.dispatchLedger.list().length,1);
});
test('invalid request key does not create a journal attempt',async()=>{
 const f=setup();await assert.rejects(f.dispatcher.deliver({proposalId:f.proposal.id,agentId:'alpha',ownerProof:OWNER,requestId:'short'}),/INVALID_IDEMPOTENCY_KEY/);assert.equal(f.dispatchLedger.list().length,0);
});
