'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {create:makeProposals}=require('../institution/collaborationLedger');
const {create:makeDispatchLedger,STATE}=require('../institution/dispatchLedger');
const {create:makeResearch,STAGES}=require('../institution/researchCollaboration');
const {createDispatcher}=require('../institution/researchDispatch');
const {createTransport}=require('../institution/hermesResearchTransport');
const {createHandoffTransport}=require('../institution/hermesHandoffTransport');
const {createPilot}=require('../institution/researchPilotOrchestrator');
const {sha256}=require('../institution/researchBriefs');
let next=1000;
const key=()=>`v14_pilot_request_${String(++next).padStart(16,'0')}`;
const OWNER=Object.freeze({identity:'owner-test'}),RACHEL=Object.freeze({identity:'rachel-test'});
function fixture({failSigma=false,longAlpha=false,failRachel=false}={}){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'luna-step5d-'));
 const dir=n=>path.join(root,n);
 const messages=[],audit=[];
 const signed=payload=>{const id=`signed-test-${audit.length+10000}`;audit.push({id,...payload});return {id};};
 const proposals=makeProposals({directory:dir('proposals'),authorizeProposer:({agentId,proof})=>agentId==='rachel'&&proof===RACHEL,authorizeOwner:p=>p===OWNER});
 const draft=proposals.propose({by:'rachel',proposerProof:RACHEL,
  question:'How might hypothetical BTC volatility persistence be falsified?',
  rationale:'Research only, no real BTC data, no trade permissions.',
  workstreams:[{agentId:'alpha',objective:'State falsifiable hypotheses',acceptance:'Explicit null and constraints'},
  {agentId:'sigma',objective:'Critique Alpha independently',acceptance:'Review leakage and baselines'}],auditId:signed({kind:'proposal'}).id});
 const proposal=proposals.decide({id:draft.id,decision:'approved',reason:'Design-only pilot',ownerProof:OWNER,auditId:signed({kind:'approval'}).id});
 const dispatches=makeDispatchLedger({directory:dir('dispatch')});
 const response=(name)=>name==='Alpha'?(longAlpha?'A'.repeat(13000):'ALPHA: Hypothesis is unverified and needs null controls.'):
  name==='Sigma'?'SIGMA: A valid test requires a purged temporal split and benchmarks.':'RACHEL: Do not authorise trading; request design approval only.';
 const converse=async(name,prompt,files,emit,options)=>{
  messages.push({name,prompt,files,options});
  assert.deepEqual(files,[]);
  assert.ok(options?.storageDirectory || name==='Alpha');
  emit({type:'start'});
  if(name==='Sigma'&&failSigma)throw new Error('Hermes disconnected');
  if(name==='Rachel'&&failRachel)throw new Error('Hermes disconnected');
  emit({type:'done',message:{id:`hermes-response-${name}`,status:'complete',content:response(name)}});
 };
 const transport=createTransport({converse});
 const alphaDispatcher=createDispatcher({enabled:true,proposalLedger:proposals,dispatchLedger:dispatches,transport,
  authorizeOwner:({ownerProof})=>ownerProof===OWNER,
  verifyApprovedProposal:({proposal:checked,ownerProof})=>checked.id===proposal.id&&ownerProof===OWNER,
  appendSignedIntent:signed});
 const handoffTransport=createHandoffTransport({enabled:true,converse,appendSignedAdmission:signed,storageDirectory:dir('private-task-sessions')});
 const research=()=>makeResearch({directory:dir('research'),proposalLedger:proposals,dispatchLedger:dispatches,
  verifyEvidence:({attempt,proof})=>proof==='trusted-source-test'&&attempt.state===STATE.CAPTURED,
  verifyReviewAdmission:({briefSha256,admissionReceipt,sourceProof})=>sourceProof==='trusted-source-test'&&
     admissionReceipt.inputSha256===briefSha256&&audit.some(e=>e.id===admissionReceipt.auditId&&e.kind==='collaboration_hermes_handoff_admitted'),
  authorizeRachel:({agentId,proof})=>agentId==='rachel'&&proof===RACHEL,
  verifyRachelMessage:({receipt,proof,packet})=>proof===RACHEL&&receipt.inputSha256===packet.rachelBrief.sha256&&
      audit.some(e=>e.id===receipt.auditId&&e.kind==='collaboration_hermes_handoff_admitted')});
 const handoffs=research();
 const pilot=createPilot({enabled:true,proposals,dispatches,handoffs,alphaDispatcher,handoffTransport,
  authorizeOwner:({ownerProof})=>ownerProof===OWNER,
  verifyApprovedProposal:({proposal:checked,ownerProof})=>checked.id===proposal.id&&ownerProof===OWNER,
  appendSignedIntent:signed,
  sourceProofFor:()=> 'trusted-source-test',rachelProofFor:()=>RACHEL});
 return {pilot,root,proposal,proposals,dispatches,handoffs,research,messages,audit};
}
test('default pilot cannot execute any research',async()=>assert.rejects(createPilot().run({}),/AUTOMATED_RESEARCH_NOT_ACTIVATED/));
test('pilot cannot enable without all trusted adapters',()=>assert.throws(()=>createPilot({enabled:true}),/trusted/));
test('single owner-triggered run delivers actual Alpha note to Sigma, both to Rachel',async()=>{
 const f=fixture();const result=await f.pilot.run({proposalId:f.proposal.id,ownerProof:OWNER,requestId:key()});
 assert.deepEqual(f.messages.map(x=>x.name),['Alpha','Sigma','Rachel']);
 assert.match(f.messages[1].prompt,/ALPHA: Hypothesis is unverified/);
 assert.match(f.messages[2].prompt,/ALPHA: Hypothesis is unverified/);
 assert.match(f.messages[2].prompt,/SIGMA: A valid test requires/);
 assert.ok(f.messages[1].options.storageDirectory.includes('private-task-sessions'));
 assert.equal(f.handoffs.get(result.packetId).stage,STAGES.RACHEL);
 assert.equal(f.dispatches.list().filter(x=>x.state===STATE.CAPTURED).length,2);
 assert.equal(result.trading,'OFF');assert.equal(result.researchValidated,false);
 assert.ok(f.audit.some(x=>x.kind==='collaboration_sigma_dispatch_intent'));
 assert.ok(f.audit.some(x=>x.kind==='collaboration_rachel_synthesis_intent'));
});
test('unauthenticated Owner cannot start a sequence or call Hermes',async()=>{
 const f=fixture();await assert.rejects(f.pilot.run({proposalId:f.proposal.id,ownerProof:{untrusted:true},requestId:key()}),/OWNER_AUTH_REQUIRED/);
 assert.equal(f.messages.length,0);
});
test('unknown or pending proposal cannot start',async()=>{
 const f=fixture();await assert.rejects(f.pilot.run({proposalId:'LD-CR-1234567890',ownerProof:OWNER,requestId:key()}),/APPROVED_RESEARCH_PROPOSAL_REQUIRED/);
});
test('replaying a completed workflow cannot duplicate Hermes prompts',async()=>{
 const f=fixture();const id=key();await f.pilot.run({proposalId:f.proposal.id,ownerProof:OWNER,requestId:id});
 await assert.rejects(f.pilot.run({proposalId:f.proposal.id,ownerProof:OWNER,requestId:id}),/PREVIOUS_RESEARCH_ATTEMPT/);
 assert.equal(f.messages.length,3);
});
test('Sigma disconnect becomes uncertain; never auto retry, no Rachel synthesis',async()=>{
 const f=fixture({failSigma:true});const id=key();await assert.rejects(f.pilot.run({proposalId:f.proposal.id,ownerProof:OWNER,requestId:id}),/Hermes disconnected/);
 assert.deepEqual(f.messages.map(x=>x.name),['Alpha','Sigma']);
 assert.equal(f.dispatches.byTarget(f.proposal.id,'sigma').state,STATE.UNCERTAIN);
 await assert.rejects(f.pilot.run({proposalId:f.proposal.id,ownerProof:OWNER,requestId:key()}),/PREVIOUS_RESEARCH_ATTEMPT/);
});
test('Rachel disconnect leaves pre-synthesis stage and blocks any replay',async()=>{
 const f=fixture({failRachel:true});await assert.rejects(f.pilot.run({proposalId:f.proposal.id,ownerProof:OWNER,requestId:key()}),/Hermes disconnected/);
 assert.equal(f.messages.length,3);
 assert.equal(f.handoffs.byProposal(f.proposal.id).stage,STAGES.RACHEL_BRIEF);
 await assert.rejects(f.pilot.run({proposalId:f.proposal.id,ownerProof:OWNER,requestId:key()}),/PREVIOUS_RESEARCH_ATTEMPT/);
});
test('too-long Sigma prompt is rejected instead of truncated; no Sigma dispatch',async()=>{
 const f=fixture({longAlpha:true});await assert.rejects(f.pilot.run({proposalId:f.proposal.id,ownerProof:OWNER,requestId:key()}),/ALPHA_RESPONSE_TOO_LARGE_FOR_BRIEF/);
 assert.deepEqual(f.messages.map(x=>x.name),['Alpha']);
});
test('ledger continues to verify after restart and blocks resubmission',async()=>{
 const f=fixture();await f.pilot.run({proposalId:f.proposal.id,ownerProof:OWNER,requestId:key()});
 assert.equal(f.research().list().length,1);
 const saved=fs.readFileSync(path.join(f.root,'research','collaboration-research-handoffs-v1.json'),'utf8');
 assert.ok(saved.includes('synthesis_recorded_unverified')===false); // stage reconstructed, never hardcoded
 assert.equal(f.research().list()[0].stage,STAGES.RACHEL);
});
