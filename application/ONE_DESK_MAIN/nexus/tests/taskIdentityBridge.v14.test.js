'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const bridge=require('../institution/taskIdentityBridge');
const {document}=require('../institution/contextBuilder');
const mk=()=>fs.mkdtempSync(path.join(os.tmpdir(),'ld-identity-v14-'));
const fileAt=content=>{const p=path.join(mk(),'work-tasks.json');fs.writeFileSync(p,content);return p;};

test('approved 29-seat directory and legacy fourteen-seat roster coexist without replacement',()=>{
 const report=bridge.capabilityReport();
 assert.equal(report.registeredInstitutionalSeats,29);
 assert.equal(report.eligibleSharedSeats,28);
 assert.equal(report.legacyTaskSeats,14);
 assert.equal(report.legacyMigration,'none');
 assert.equal(report.taskWritesEnabled,false);
 assert.equal(report.hermesDispatchEnabled,false);
 assert.equal(report.trading,'OFF');
});
test('all 29 approved agent IDs resolve only through institutional namespace',()=>{
 for(const agent of document.agents){
  const found=bridge.resolveTaskIdentity({namespace:bridge.INSTITUTION_NAMESPACE,identityId:agent.agent_id});
  assert.equal(found.identityId,agent.agent_id);
  assert.equal(found.displayName,agent.display_name);
  assert.equal(found.dispatchAllowed,false);
 }
});
test('every historical profile remains resolvable under legacy namespace only',()=>{
 for(const p of require('../boardProfiles')){
  const found=bridge.resolveTaskIdentity({namespace:bridge.LEGACY_NAMESPACE,identityId:p.name});
  assert.equal(found.sourceOwner,undefined);
  assert.equal(found.identityId,p.name);
  assert.equal(found.historicalOnly,true);
  assert.equal(found.dispatchAllowed,false);
 }
});
test('old Elon and Dalio are never silently converted to newer advisers',()=>{
 assert.equal(bridge.legacyIdentity('Elon').displayName,'Elon');
 assert.equal(bridge.legacyIdentity('Dalio').displayName,'Dalio');
 assert.equal(bridge.institutionalIdentity('elon-musk').displayName,'Elon Musk');
 assert.equal(bridge.institutionalIdentity('ray-dalio').displayName,'Ray Dalio');
 assert.throws(()=>bridge.institutionalIdentity('Elon'),/Unknown/);
 assert.throws(()=>bridge.legacyIdentity('Elon Musk'),/Unknown/);
});
test('non-namespaced identities, UI names and aliases fail closed',()=>{
 for(const input of [undefined,{}, {identityId:'rachel'}, {namespace:'',identityId:'rachel'},{namespace:bridge.INSTITUTION_NAMESPACE,identityId:'Rachel'},{namespace:'inbox',identityId:'rachel'}, {namespace:bridge.INSTITUTION_NAMESPACE,identityId:'rachel '},{namespace:bridge.LEGACY_NAMESPACE,identityId:'rachel'}]){
  assert.throws(()=>bridge.resolveTaskIdentity(input));
 }
});
test('Hale remains registered but is not a shared research worker',()=>{
 const hale=bridge.institutionalIdentity('hale');
 assert.equal(hale.isolated,true);
 assert.equal(hale.eligibleForPilot,false);
 assert.throws(()=>bridge.pilotWorker('hale'));
 assert.throws(()=>bridge.pilotProposer('hale'));
});
test('Rachel is a proposer and not a pilot worker',()=>{
 assert.equal(bridge.pilotProposer('rachel').proposerOnly,true);
 assert.equal(bridge.pilotProposer('rachel').eligibleForPilot,false);
 assert.throws(()=>bridge.pilotWorker('rachel'));
});
test('only Alpha and Sigma are eligible for pilot work, no other seat gains dispatch',()=>{
 assert.deepEqual(bridge.assertPilotWorkstreams(['alpha','sigma']).map(x=>x.identityId),['alpha','sigma']);
 assert.deepEqual(bridge.assertPilotWorkstreams(['sigma','alpha']).map(x=>x.identityId),['sigma','alpha']);
 for(const id of ['dim on','dim on','rachel','elon-musk','ray-dalio','chairman','hale','victor','axiom','Alpha','Sigma']){
  assert.throws(()=>bridge.pilotWorker(id));
 }
 assert.equal(bridge.pilotWorker('alpha').dispatchAllowed,false);
 assert.equal(bridge.pilotWorker('sigma').dispatchAllowed,false);
});
test('invalid pilot worker lists are rejected',()=>{
 for(const values of [[],['alpha'],['alpha','alpha'],['alpha','hale'],['alpha','sigma','delta'],['Alpha','Sigma'],['rachel','sigma']]){
  assert.throws(()=>bridge.assertPilotWorkstreams(values));
 }
});
test('legacy task preview preserves exact IDs and original bytes; no conversion',()=>{
 const rows=[{id:'historic-1',owner:'Elon',status:'queued',objective:'Legacy research'},{id:'historic-2',owner:'Dalio',status:'blocked'},{id:'historic-3',owner:'Bobby',status:'completed'}];
 const p=fileAt(JSON.stringify(rows));const before=fs.readFileSync(p);const sha=crypto.createHash('sha256').update(before).digest('hex');
 const preview=bridge.previewLegacyTaskFile(p);
 assert.deepEqual([preview.total,preview.recognized,preview.quarantined],[3,3,0]);
 assert.deepEqual(preview.tasks.map(t=>t.sourceOwner),['Elon','Dalio','Bobby']);
 assert.deepEqual(preview.tasks.map(t=>t.id),rows.map(t=>t.id));
 assert.ok(preview.tasks.every(t=>t.dispatchAllowed===false&&t.migrationAction==='preserve_unchanged'));
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex'),sha);
 assert.equal(preview.changed,false);
});
test('unknown historical task owner is quarantined, not mapped to any v1.3 seat',()=>{
 const p=fileAt(JSON.stringify([{id:'old1',owner:'Alpha',status:'queued'},{id:'old2',owner:'Elon Musk',status:'queued'}]));
 const result=bridge.previewLegacyTaskFile(p);
 assert.equal(result.quarantined,2);
 assert.deepEqual(result.tasks.map(x=>x.identityId),[null,null]);
});
test('missing legacy task file returns empty read-only inventory',()=>{
 const result=bridge.previewLegacyTaskFile(path.join(mk(),'absent.json'));
 assert.equal(result.exists,false);assert.equal(result.total,0);assert.equal(result.changed,false);
});
test('malformed or duplicate-ID historical data fails without deletion or rewrite',()=>{
 for(const data of ['{invalid','{}','[null]',JSON.stringify([{id:'same',owner:'Bobby'},{id:'same',owner:'Elon'}])]){
  const p=fileAt(data),before=fs.readFileSync(p);
  assert.throws(()=>bridge.previewLegacyTaskFile(p));
  assert.deepEqual(fs.readFileSync(p),before);
 }
});
test('original task preview and identity records cannot be casually mutated',()=>{
 const p=fileAt(JSON.stringify([{id:'protected',owner:'Quinn',status:'queued'}]));
 const result=bridge.previewLegacyTaskFile(p);
 assert.equal(Object.isFrozen(result),true);
 assert.equal(Object.isFrozen(result.tasks),true);
 assert.equal(Object.isFrozen(result.tasks[0]),true);
 assert.throws(()=>{result.tasks[0].sourceOwner='Rachel';},TypeError);
 const identity=bridge.institutionalIdentity('alpha');
 assert.equal(Object.isFrozen(identity),true);
 assert.throws(()=>{identity.dispatchAllowed=true;},TypeError);
});
test('proposer-only and worker-only gates reject legacy identities regardless of matching names',()=>{
 assert.throws(()=>bridge.pilotProposer('Rhea'));
 assert.throws(()=>bridge.pilotProposer('Rachel'));
 assert.throws(()=>bridge.pilotWorker('Quinn'));
 assert.throws(()=>bridge.pilotWorker('Elon'));
});
