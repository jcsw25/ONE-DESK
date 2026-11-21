'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {create}=require('../officerCore');
const {create:governanceCreate}=require('../governance');
function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'hale-checkpoint-v2-'));
 const governDir=path.join(root,'data','governance'),privateDirectory=path.join(root,'.hale');
 const g=governanceCreate({directory:governDir,ownerDirectory:path.join(root,'.owner')});
 const ledgerPath=path.join(governDir,'ledger.sqlite');
 return {root,g,ledgerPath,privateDirectory,core:create({privateDirectory,ledgerPath}),cleanup(){g.close();fs.rmSync(root,{force:true,recursive:true});}};
}
test('v2 checkpoint signs its sequence to prevent rollback to older valid records',()=>{
 const f=fixture();try{
  f.core.scan();f.core.spotCheck();
  const lines=fs.readFileSync(path.join(f.privateDirectory,'officer-ledger.jsonl'),'utf8').trim().split('\n').map(JSON.parse);
  const checkpointPath=path.join(f.privateDirectory,'checkpoint.json');
  const cp=JSON.parse(fs.readFileSync(checkpointPath,'utf8'));
  assert.equal(cp.version,2);assert.equal(typeof cp.seal,'string');
  // Attacker knows all public record hashes/HMAC signatures but NOT the key.
  fs.writeFileSync(checkpointPath,JSON.stringify({...cp,seq:1,digest:lines[0].digest,seal:lines[0].signature}));
  fs.writeFileSync(path.join(f.privateDirectory,'officer-ledger.jsonl'),JSON.stringify(lines[0])+'\n');
  assert.throws(()=>create({privateDirectory:f.privateDirectory,ledgerPath:f.ledgerPath}),/seal failure/);
 }finally{f.cleanup();}
});
test('Removing the signed checkpoint entirely is treated as possible truncation',()=>{
 const f=fixture();try{
  f.core.scan();fs.rmSync(path.join(f.privateDirectory,'checkpoint.json'));
  assert.throws(()=>create({privateDirectory:f.privateDirectory,ledgerPath:f.ledgerPath}),/checkpoint missing/);
 }finally{f.cleanup();}
});
test('Legacy v1 checkpoints upgrade with explicit warning about unattestable earlier tail',()=>{
 const f=fixture();try{
  f.core.scan();const privateDir=f.privateDirectory;
  const row=JSON.parse(fs.readFileSync(path.join(privateDir,'officer-ledger.jsonl'),'utf8').trim());
  fs.writeFileSync(path.join(privateDir,'checkpoint.json'),JSON.stringify({seq:row.seq,digest:row.digest,signature:row.signature}));
  const recovery=create({privateDirectory:privateDir,ledgerPath:f.ledgerPath});
  assert.equal(recovery.status().checkpointIntegrity,'v2_with_legacy_prefix_unattested');
  assert.equal(JSON.parse(fs.readFileSync(path.join(privateDir,'checkpoint.json'),'utf8')).version,2);
  recovery.verifyLog();
  const onceMore=create({privateDirectory:privateDir,ledgerPath:f.ledgerPath});
  assert.equal(onceMore.status().checkpointIntegrity,'v2_with_legacy_prefix_unattested');
 }finally{f.cleanup();}
});
test('Hale detects a changed signed research cursor even with no new events',()=>{
 const f=fixture();try{
  f.g.append('message','Maya','shared',{text:'Original source claim'});
  assert.equal(f.core.scan().sourceStatus,'reading');
  f.g.close();
  const {DatabaseSync}=require('node:sqlite');
  const db=new DatabaseSync(f.ledgerPath);
  db.prepare('UPDATE events SET digest=? WHERE seq=1').run('ab'.repeat(32));db.close();
  const result=f.core.scan();
  assert.equal(result.sourceStatus,'critical');
  assert.match(result.error,/signed cursor|hash-chain inconsistency/);
  assert.equal(f.core.status().activeInvestigations,0);
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});
