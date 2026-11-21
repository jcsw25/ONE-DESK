'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const {runner,sourceAllowed}=require('../institution/sandboxRunnerV020');
const staging=require('../institution/candidateStagingV020');
const tools=require('../institution/genesisToolsV900');
const IMAGE='node:22-bookworm-slim@sha256:'+'a'.repeat(64),ID='sha256:'+'b'.repeat(64);
function fixture(){const parent=fs.mkdtempSync(path.join(os.tmpdir(),'gd02-fixture-')),root=path.join(parent,'source');fs.mkdirSync(root);
 for(const d of ['nexus/public','nexus/tests','nexus/data'])fs.mkdirSync(path.join(root,d),{recursive:true});
 fs.writeFileSync(path.join(root,'nexus/public/app.css'),'body{color:red}\n');
 fs.writeFileSync(path.join(root,'nexus/tests/app.test.js'),`const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');test('css',()=>assert.match(fs.readFileSync('nexus/public/app.css','utf8'),/blue/));\n`);
 fs.writeFileSync(path.join(root,'nexus/data/private-token.txt'),'SECRET');
 const git=(...args)=>{const p=cp.spawnSync('git',['-C',root,...args],{encoding:'utf8'});if(p.status!==0)throw Error(p.stderr);return p.stdout.trim()};
 git('init','-q');git('add','.');git('-c','user.name=Test','-c','user.email=fixture@invalid.test','commit','-qm','baseline');
 return {root,git,close:()=>fs.rmSync(parent,{recursive:true,force:true})};
}
test('unconfigured, unpinned, unavailable Docker is BLOCKED; nothing is pulled or executed',()=>{
 let calls=0;const fail=()=>{calls++;throw Error('no docker allowed')};
 assert.equal(runner({image:'node:latest',exec:fail}).readiness().ready,false);
 assert.equal(runner({image:'',exec:fail}).readiness().ready,false);
 assert.equal(calls,0);
 assert.throws(()=>runner({image:'node:latest',exec:fail}).execute('/tmp',{files:['nexus/tests/app.test.js']}),/SANDBOX_BLOCKED/);
});
test('pinned mock Docker invocation forbids network/capabilities, mounts only immutable read-only filtered snapshot and cleans it',()=>{
 const f=fixture();let runArgs,probeCount=0,snapshotPath;
 const fakeDocker=(_exe,args)=>{
  if(args[0]==='image'){probeCount++;return {status:0,stdout:ID+'\n',stderr:''};}
  if(args.includes('-e'))return {status:0,stdout:'GD02_ISOLATION_PASS',stderr:''};
  runArgs=args;const mount=args[args.indexOf('--mount')+1];snapshotPath=mount.match(/^type=bind,src=(.*),dst=\/work,readonly$/)[1];
  assert.equal(fs.existsSync(path.join(snapshotPath,'nexus/data/private-token.txt')),false);
  assert.equal(fs.existsSync(path.join(snapshotPath,'nexus/tests/app.test.js')),true);
  return {status:0,stdout:'fixture image says all tests passed',stderr:''};
 };
 try{
  const s=runner({image:IMAGE,exec:fakeDocker});assert.equal(s.readiness().ready,true);
  const r=s.execute(f.root,{files:['nexus/tests/app.test.js']});
  assert.equal(r.exitCode,0);assert.equal(r.boundary,'DOCKER_READONLY_NETWORK_OFF_NO_CAPS');
  for(const flag of ['--network=none','--read-only','--cap-drop=ALL','--user','--pids-limit','--memory','--cpus','--tmpfs','--pull=never'])assert.ok(runArgs.includes(flag),flag);
  assert.ok(!runArgs.some(x=>/docker\.sock|\/nexus\/data\//.test(x)));
  assert.equal(fs.existsSync(snapshotPath),false);assert.equal(probeCount,1);
  assert.throws(()=>s.execute(f.root,{files:['../../secrets.test.js']}),/TEST_PLAN_NOT_ALLOWED/);
 }finally{f.close();}
});
test('trusted tracked source cannot smuggle symlink or private data into sandbox',()=>{
 const f=fixture();try{
  assert.equal(sourceAllowed('nexus/data/private-token.txt'),false);
  assert.equal(sourceAllowed('nexus/public/../../secret.txt'),false);
  assert.equal(sourceAllowed('nexus/public/app.css'),true);
  const s=runner({image:IMAGE,exec:(_exe,args)=>args[0]==='image'?{status:0,stdout:ID+'\n'}:{status:0,stdout:''}});
  const snap=s.makeSnapshot(f.root);assert.equal(fs.existsSync(path.join(snap.path,'nexus/data/private-token.txt')),false);fs.rmSync(snap.path,{recursive:true,force:true});
 }finally{f.close();}
});
test('verified Genesis candidate is staged with a real Git commit, frozen scope, owner gate and idempotence (fixture verifier)',()=>{
 const f=fixture();try{
  const baseline=f.git('rev-parse','HEAD');const candidateWork=path.join(f.root,'work-candidate');f.git('worktree','add','--detach',candidateWork,baseline);
  fs.writeFileSync(path.join(candidateWork,'nexus/public/app.css'),'body{color:blue}\n');
  tools.git(candidateWork,['add','--','nexus/public/app.css']);
  tools.git(candidateWork,['-c','user.name=Fixture','-c','user.email=fixture@invalid.test','commit','-qm','candidate']);
  const commit=tools.git(candidateWork,['rev-parse','HEAD']).stdout.trim();let runs=0;
  const sandbox={readiness:()=>({ready:true}),execute:(root,plan)=>{runs++;assert.equal(plan.files[0],'nexus/tests/app.test.js');assert.match(fs.readFileSync(path.join(root,'nexus/public/app.css'),'utf8'),/blue/);return {exitCode:0,timedOut:false,outputHash:'fixture-hash',sourceHash:'fixture-source'};}};
  const s=staging.create({root:f.root,directory:path.join(f.root,'nexus/data/stages'),sandbox});
  const task={id:'33333333-3333-4333-8333-333333333333',state:'REVIEW_READY',baseCommit:baseline,allowedPaths:['nexus/public/app.css'],independentTests:['nexus/tests/app.test.js'],review:{accepted:true,productionApplied:false,candidateCommit:commit,changedFiles:['nexus/public/app.css']}};
  const first=s.stage(task);assert.equal(first.status,'STAGING_READY');assert.equal(first.record.stage,'OWNER_APPROVAL_REQUIRED');assert.equal(first.record.productionApplied,false);
  assert.equal(first.record.sourceCommit,baseline);assert.equal(f.git('rev-parse','HEAD'),baseline);
  assert.equal(s.stage(task).status,'ALREADY_STAGED');assert.equal(runs,1);
  assert.throws(()=>s.stage({...task,id:'44444444-4444-4444-8444-444444444444',allowedPaths:['nexus/public/other.css']}),/SCOPE_DENIED/);
 }finally{f.close();}
});
test('integrated JARVIS tick advances Genesis source patch through constrained verifier and staging, never production (fixture model and fixture isolation only)',async()=>{
 const f=fixture();let jarvis,genesis;
 try{
  const G=require('../institution/genesisV900'),J=require('../institution/jarvisAutoLoopV019');
  fs.writeFileSync(path.join(f.root,'nexus/institution.placeholder.js'),'module.exports=1;\n');
  fs.writeFileSync(path.join(f.root,'nexus/public/calc.js'),'module.exports=x=>x+1;\n');
  fs.writeFileSync(path.join(f.root,'nexus/tests/calc.test.js'),`const {test}=require('node:test'),assert=require('node:assert/strict');test('identity calculation',()=>assert.equal(require('../public/calc')(3),3));\n`);
  f.git('add','.');f.git('-c','user.name=Fixture','-c','user.email=fixture@invalid.test','commit','-qm','trusted test baseline');
  const base=f.git('rev-parse','HEAD');const patch='diff --git a/nexus/public/calc.js b/nexus/public/calc.js\n--- a/nexus/public/calc.js\n+++ b/nexus/public/calc.js\n@@ -1 +1 @@\n-module.exports=x=>x+1;\n+module.exports=x=>x;\n';
  let calls=0;const model=async()=>({receiptId:'FIXTURE_NOT_HERMES_'+(++calls),content:JSON.stringify(calls===1?{role:'ARCHITECT',tool:'read_file',args:{file:'nexus/public/calc.js'},note:'Read actual source'}:calls===2?{role:'DEVELOPER',tool:'apply_patch',args:{unifiedDiff:patch},note:'Source correction'}:calls===3?{role:'TESTER',tool:'run_tests',args:{files:['nexus/tests/calc.test.js']},note:'Test corrected code'}:{role:'CRITIC',tool:'finish',args:{},note:'Request verification'})});
  let containerTests=0;const fakeBoundary={readiness:()=>({ready:true,reason:null}),execute:(root,{type,files})=>{
   assert.match(fs.readFileSync(path.join(root,'nexus/public/calc.js'),'utf8'),/=>x;/);
   containerTests++;return {exitCode:0,timedOut:false,boundary:'FAKE_CONTAINER_TEST_ONLY',outputHash:'fixture-output-hash-'+containerTests,sourceHash:'fixture-source-hash'};
  }};
  let t=Date.UTC(2026,10,20,6);const now=()=>t;
  genesis=G.create({root:f.root,directory:path.join(f.root,'nexus/data/genesis'),model,now,sandbox:fakeBoundary});
  genesis.mandate({enabled:true,approval:'AUTHORISE GENESIS ISOLATED ENGINEERING',expiresAt:'2026-11-20T09:00:00Z',maxSteps:20,maxModelCalls:5,allowedPrefixes:['nexus/public/']});
  const task=genesis.propose({origin:'JARVIS_STRATEGY',objective:'Fix identity bug',problem:'Trusted test shows off-by-one',allowedPaths:['nexus/public/calc.js'],tests:['nexus/tests/calc.test.js']});
  genesis.approve(task.id,{approval:'APPROVE GENESIS DEVELOPMENT TASK'});
  const backing=path.resolve(f.root,'..','ONE_DESK_DIRECTIVE_018_IMMUTABLE_BASELINE.zip');
  // Need a sibling backup path independent of the fixture root; avoid collision.
  const archivePath=path.join(path.dirname(f.root),'ONE_DESK_DIRECTIVE_018_IMMUTABLE_BASELINE.zip');
  const preexists=fs.existsSync(archivePath);const original=preexists?fs.readFileSync(archivePath):null;
  fs.writeFileSync(archivePath,'fixture protected backup');
  const crypto=require('node:crypto');fs.writeFileSync(path.join(f.root,'BASELINE_V018_BACKUP_SHA256.json'),JSON.stringify({file:'ONE_DESK_DIRECTIVE_018_IMMUTABLE_BASELINE.zip',sha256:crypto.createHash('sha256').update('fixture protected backup').digest('hex')}));
  const strategy={tick:async()=>({status:'NOOP'}),status:()=>({cycles:[],mandateActive:true,engineeringMandate:{enabled:true}})};
  try{
   jarvis=J.create({root:f.root,directory:path.join(f.root,'nexus/data/loop'),genesis,strategy,sandbox:fakeBoundary,now});
   jarvis.arm({enabled:true,approval:'AUTHORISE JARVIS BACKED UP AUTONOMOUS DEVELOPMENT',expiresAt:'2026-11-20T09:00:00Z',maxNewCycles:1});
   for(let i=0;i<8;i++)await jarvis.tick();
   const d=genesis.detail(task.id);assert.equal(d.state,'REVIEW_READY');assert.equal(d.review.sandboxVerified,true);
   assert.equal(jarvis.status().gd02.stagedTasks.length,1);assert.equal(jarvis.status().gd02.stagedTasks[0].stage,'OWNER_APPROVAL_REQUIRED');
   assert.equal(fs.readFileSync(path.join(f.root,'nexus/public/calc.js'),'utf8'),'module.exports=x=>x+1;\n');
   assert.equal(f.git('rev-parse','HEAD'),base);assert.ok(containerTests>=3);
   assert.equal(jarvis.status().enabled,true);
  }finally{
   if(preexists)fs.writeFileSync(archivePath,original);else fs.rmSync(archivePath,{force:true});
  }
 }finally{jarvis?.stop();genesis?.stop();f.close();}
});
test('blocked generated JS tests remain manual-only until real sandbox preflight becomes ready, then resume without paid retry (fixture)',async()=>{
 const f=fixture();let genesis;
 try{
  const G=require('../institution/genesisV900');
  fs.writeFileSync(path.join(f.root,'nexus/public/fixture.js'),'module.exports=1;\n');
  f.git('add','.');f.git('-c','user.name=Fixture','-c','user.email=fixture@invalid.test','commit','-qm','trusted baseline');
  let ready=false,executed=0,modelCalls=0;
  const fakeSandbox={readiness:()=>({ready}),execute:()=>{executed++;return {exitCode:0,boundary:'FIXTURE_ONLY',stdout:'fixture',stderr:'',outputHash:'h'};}};
  const diff='diff --git a/nexus/public/fixture.js b/nexus/public/fixture.js\n--- a/nexus/public/fixture.js\n+++ b/nexus/public/fixture.js\n@@ -1 +1 @@\n-module.exports=1;\n+module.exports=2;\n';
  const actions=[{tool:'apply_patch',args:{unifiedDiff:diff},note:'source-only patch'},{tool:'run_tests',args:{files:['nexus/tests/app.test.js']},note:'independent bounded test'},{tool:'finish',args:{},note:'request verification'}];
  genesis=G.create({root:f.root,directory:path.join(f.root,'nexus/data/genesis'),sandbox:fakeSandbox,model:async()=>({receiptId:'FIXTURE_'+(++modelCalls),content:JSON.stringify({...actions[modelCalls-1],role:'DEVELOPER'})}),now:()=>Date.UTC(2026,10,20,5)});
  genesis.mandate({enabled:true,approval:'AUTHORISE GENESIS ISOLATED ENGINEERING',expiresAt:'2026-11-20T10:00:00Z',maxSteps:12,maxModelCalls:3,allowedPrefixes:['nexus/public/']});
  const t=genesis.propose({objective:'Fix fixture code',problem:'Reproduce stable reported problem',allowedPaths:['nexus/public/fixture.js'],tests:['nexus/tests/app.test.js']});genesis.approve(t.id,{approval:'APPROVE GENESIS DEVELOPMENT TASK'});
  for(let i=0;i<4;i++)await genesis.tick();
  assert.equal(genesis.detail(t.id).state,'TEST_APPROVAL_REQUIRED');assert.equal(executed,0);
  assert.equal((await genesis.tick()).status,'IDLE_NO_JUSTIFIED_WORK');
  ready=true;const recovered=await genesis.tick();assert.equal(recovered.status,'ADVANCED');assert.equal(genesis.detail(t.id).state,'RUNNING');
  assert.equal(genesis.detail(t.id).testApproved,false);assert.equal(executed,1);
  await genesis.tick();assert.equal(genesis.detail(t.id).state,'VERIFY_PENDING');assert.equal(modelCalls,3);
  const result=genesis.verify(t.id,{approval:'VERIFY ISOLATED RELEASE CANDIDATE'});assert.equal(result.state,'REVIEW_READY');
  assert.equal(result.review.sandboxVerified,true);assert.ok(executed>=3);
 }finally{genesis?.stop();f.close();}
});
