'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {create,STATES}=require('../institution/collaborationLedger');
const mk=()=>fs.mkdtempSync(path.join(os.tmpdir(),'ld-v14-proposal-'));
const charter=()=>({by:'rachel',proposerProof:'rachel-verified-test',question:'Does hypothetical infrastructure demand support risk-adjusted returns?',rationale:'Test financing and evidence limits.',workstreams:[{agentId:'alpha',objective:'Identify falsifiable hypotheses',acceptance:'Document evidence, sources and invalidation'},{agentId:'sigma',objective:'Define an independent numerical validation',acceptance:'Reproducible method and negative control'}]});
const configured=dir=>create({directory:dir,authorizeOwner:proof=>proof==='verified-in-test',authorizeProposer:({agentId,proof})=>agentId==='rachel'&&proof==='rachel-verified-test'});

test('Rachel can propose; no assignment or work is represented as performed',()=>{
 const ledger=configured(mk()),p=ledger.propose(charter());
 assert.equal(p.status,STATES.PENDING);
 assert.equal(p.executionAuthorised,false);
 assert.equal(ledger.status().dispatchEnabled,false);
 assert.equal(ledger.status().trading,'OFF');
 assert.equal(ledger.list().length,1);
});
test('Non-CIO proposals and unregistered or isolated identities are denied',()=>{
 const ledger=configured(mk());
 for(const by of ['dim on','Dimon','alpha','sigma','hale','ray-dalio','Owner'])assert.throws(()=>ledger.propose({...charter(),by}),/CIO pilot/);
});
test('Only exact Alpha and Sigma workstreams are accepted',()=>{
 const ledger=configured(mk()),base=charter();
 for(const agents of [['alpha','alpha'],['alpha','hale'],['alpha','elon-musk'],['alpha']]){
  const workstreams=agents.map(agentId=>({agentId,objective:'Task',acceptance:'Evidence'}));
  assert.throws(()=>ledger.propose({...base,workstreams}),/workstreams|Alpha and Sigma/);
 }
});
test('Missing or fabricated Owner auth cannot approve',()=>{
 const dir=mk(),ledger=create({directory:dir,authorizeProposer:({agentId,proof})=>agentId==='rachel'&&proof==='rachel-verified-test'}),p=ledger.propose(charter());
 assert.throws(()=>ledger.decide({id:p.id,decision:'approved',reason:'Yes',ownerProof:'text from chat'}),/Owner authorization/);
 const auth=configured(dir);
 assert.throws(()=>auth.decide({id:p.id,decision:'approved',reason:'Yes',ownerProof:'I am the Owner'}),/Owner authorization/);
 assert.equal(auth.get(p.id).status,STATES.PENDING);
});
test('Authenticated approval is a recorded decision, NOT a Hermes dispatch',()=>{
 const ledger=configured(mk()),p=ledger.propose(charter()),a=ledger.decide({id:p.id,decision:'approved',reason:'Authorize research charter only',ownerProof:'verified-in-test'});
 assert.equal(a.status,STATES.APPROVED);
 assert.equal(a.executionAuthorised,false);
 assert.equal(ledger.status().dispatchEnabled,false);
 assert.equal(a.ownerDisposition.reason,'Authorize research charter only');
 assert.throws(()=>ledger.decide({id:p.id,decision:'approved',reason:'Again',ownerProof:'verified-in-test'}),/already received/);
});
test('Authenticated rejection remains rejected across restart',()=>{
 const dir=mk(),first=configured(dir),p=first.propose(charter());
 first.decide({id:p.id,decision:'rejected',reason:'Not in scope',ownerProof:'verified-in-test'});
 const second=configured(dir);
 assert.equal(second.get(p.id).status,STATES.REJECTED);
 assert.equal(second.list().length,1);
});
test('Proposals and IDs survive restart without mutating the caller object',()=>{
 const dir=mk(),first=configured(dir),source=charter(),p=first.propose(source);
 source.workstreams[0].objective='Changed externally';
 assert.notEqual(first.get(p.id).workstreams[0].objective,source.workstreams[0].objective);
 assert.equal(configured(dir).get(p.id).question,p.question);
});
test('Damaged or altered journal refuses to load without replacing original bytes',()=>{
 const dir=mk(),ledger=configured(dir);ledger.propose(charter());
 const file=path.join(dir,'collaboration-proposals-v1.json');
 const contents=fs.readFileSync(file,'utf8'),altered=contents.replace('financing and evidence limits','financing and SECRET limits');
 assert.notEqual(contents,altered);fs.writeFileSync(file,altered);
 assert.throws(()=>configured(dir),/digest mismatch/);
 assert.equal(fs.readFileSync(file,'utf8'),altered);
});
test('Corrupt JSON is not silently reset to an empty ledger',()=>{
 const dir=mk();fs.writeFileSync(path.join(dir,'collaboration-proposals-v1.json'),'{oops');
 assert.throws(()=>configured(dir));
 assert.equal(fs.readFileSync(path.join(dir,'collaboration-proposals-v1.json'),'utf8'),'{oops');
});
test('Validation prevents empty fields or unauthorized workflow owners',()=>{
 const ledger=configured(mk());
 assert.throws(()=>ledger.propose({...charter(),question:''}),/Investment question/);
 assert.throws(()=>ledger.propose({...charter(),workstreams:charter().workstreams.map((w,i)=>i?{...w,acceptance:''}:w)}),/acceptance/);
 assert.equal(ledger.status().events,0);
});
test('Owner authorization proof is not written to disk',()=>{
 const dir=mk(),ledger=configured(dir),p=ledger.propose(charter());
 ledger.decide({id:p.id,decision:'approved',reason:'Evidence review authorized',ownerProof:'verified-in-test'});
 assert.ok(!fs.readFileSync(path.join(dir,'collaboration-proposals-v1.json'),'utf8').includes('verified-in-test'));
});
test('Multiple charters are isolated; disposition of one does not approve others',()=>{
 const ledger=configured(mk()),a=ledger.propose(charter()),b=ledger.propose({...charter(),question:'A separate study'});
 ledger.decide({id:a.id,decision:'approved',reason:'First study',ownerProof:'verified-in-test'});
 assert.equal(ledger.get(a.id).status,STATES.APPROVED);
 assert.equal(ledger.get(b.id).status,STATES.PENDING);
});

test('A claimed CIO name without an authenticated agent identity cannot submit proposals',()=>{
 const ledger=configured(mk());
 assert.throws(()=>ledger.propose({...charter(),proposerProof:'text from chat'}),/Verified Rachel identity/);
 const unconfigured=create({directory:mk()});
 assert.throws(()=>unconfigured.propose(charter()),/Verified Rachel identity/);
 assert.equal(ledger.list().length,0);
});

test('Neither agent identity proof nor Owner proof is persisted',()=>{
 const dir=mk(),ledger=configured(dir),p=ledger.propose(charter());
 ledger.decide({id:p.id,decision:'approved',reason:'Scoped research only',ownerProof:'verified-in-test'});
 const disk=fs.readFileSync(path.join(dir,'collaboration-proposals-v1.json'),'utf8');
 assert.ok(!disk.includes('rachel-verified-test'));
 assert.ok(!disk.includes('verified-in-test'));
});
