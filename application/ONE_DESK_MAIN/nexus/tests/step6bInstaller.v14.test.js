'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),{spawnSync}=require('node:child_process');
// Self-contained baseline fixture; never depend on a neighbouring Step 6A-R4 folder.
const stage=path.join(__dirname,'fixtures','legacy-releases','step6b'),baseline=path.join(stage,'baseline');
const installer=require(path.join(stage,'scripts','install-step6b.js'));
const digest=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function fakeInstalled(t){const target=path.join(t,'LunaDesk_MAIN'),nex=path.join(target,'nexus');
 for(const rel of [...installer.manifest.touchedFiles,'server.js']){
  const original=path.join(baseline,rel);
  if(installer.manifest.baselineSha256[rel]) assert.equal(digest(original),installer.manifest.baselineSha256[rel], 'Reviewed baseline fixture mismatch: '+rel);
  fs.mkdirSync(path.dirname(path.join(nex,rel)),{recursive:true});fs.copyFileSync(original,path.join(nex,rel));}
 fs.mkdirSync(path.join(nex,'.owner','governance'),{recursive:true});fs.writeFileSync(path.join(nex,'.owner','governance','credentials.json'),'TEST_DUMMY_NOT_A_SECRET');
 return target;}
test('fails closed if deployed Mission Control source deviates from reviewed baseline',()=>{
 const t=fs.mkdtempSync(path.join(os.tmpdir(),'luna-install-test-'));
 try{const target=fakeInstalled(t),js=path.join(target,'nexus','public','mission-control.js');
  fs.appendFileSync(js,'\n// local user change');assert.throws(()=>installer.verifyTarget(target),/changed from reviewed/);
  assert.equal(fs.existsSync(path.join(target,'nexus','institution','researchHandoffsViewer.js')),false);
 }finally{fs.rmSync(t,{recursive:true,force:true});}
});
test('opt-in controlled installer changes only seven approved source files and gives verifiable rollback',()=>{
 const t=fs.mkdtempSync(path.join(os.tmpdir(),'luna-install-test-'));
 try{
  const target=fakeInstalled(t),nex=path.join(target,'nexus');
  const privateBefore=fs.readFileSync(path.join(nex,'.owner','governance','credentials.json'));
  const {backup,installed}=installer.install(target);
  assert.equal(installed.length,7);assert.equal(fs.existsSync(path.join(backup,'RUN_STEP6B_ROLLBACK.bat')),true);
  assert.deepEqual(fs.readFileSync(path.join(nex,'.owner','governance','credentials.json')),privateBefore);
  for(const [rel,hash] of Object.entries(installer.manifest.finalSha256))assert.equal(digest(path.join(nex,rel)),hash);
  const rollback=spawnSync(process.execPath,[path.join(backup,'rollback-step6b.js')],{encoding:'utf8',timeout:10000});
  assert.equal(rollback.status,0,rollback.stderr+rollback.stdout);
  for(const [rel,hash] of Object.entries(installer.manifest.baselineSha256))assert.equal(digest(path.join(nex,rel)),hash);
  for(const rel of installer.manifest.newFiles)assert.equal(fs.existsSync(path.join(nex,rel)),false);
 }finally{fs.rmSync(t,{recursive:true,force:true});}
});

test('self-contained installer fixtures exist and match reviewed baseline without adjacent staging folders',()=>{
 for(const [rel,hash] of Object.entries(installer.manifest.baselineSha256)){
  assert.equal(digest(path.join(baseline,rel)),hash,'Baseline fixture must match baseline hash for '+rel);
 }
});


test('deploy smoke loads viewer from shipped files alone, without step5Readiness',()=>{
 const {smoke}=require(path.join(stage,'scripts','smoke-step6b-installed.js'));
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'luna-r2-smoke-fixture-'));
 try{
  const src=path.join(temp,'nexus');
  for(const rel of installer.manifest.newFiles){
   const from=path.join(stage,'nexus',rel),to=path.join(src,rel);
   fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);
  }
  assert.equal(fs.existsSync(path.join(src,'institution','step5Readiness.js')),false);
  assert.equal(smoke({sourceRoot:src,expectedHashes:installer.manifest.finalSha256}).passed,true);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
});

test('deploy smoke fails closed if viewer depends on unshipped module',()=>{
 const {smoke}=require(path.join(stage,'scripts','smoke-step6b-installed.js'));
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'luna-r2-smoke-negative-'));
 try{
  const src=path.join(temp,'nexus');
  for(const rel of ['institution/researchHandoffsViewer.js','institution/researchRecords/LD-R4-20261117.json']){
   const from=path.join(stage,'nexus',rel),to=path.join(src,rel);
   fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);
  }
  const file=path.join(src,'institution','researchHandoffsViewer.js');
  fs.writeFileSync(file,fs.readFileSync(file,'utf8')+"\nrequire('./unshipped-private-module');\n");
  const hashes={...installer.manifest.finalSha256,['institution/researchHandoffsViewer.js']:digest(file)};
  assert.throws(()=>smoke({sourceRoot:src,expectedHashes:hashes}),/Cannot find module/);
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
});
