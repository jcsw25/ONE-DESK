'use strict';
/** Offline acceptance only: fixture engine actions are not genuine Hermes calls. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process');
const A=require('../institution/jarvisAutoLoopV019');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const git=(root,...args)=>cp.execFileSync('git',['-C',root,...args],{encoding:'utf8',stdio:'pipe'}).trim();
function fixture({missingBackup=false}={}){
 const base=fs.mkdtempSync(path.join(os.tmpdir(),'jarvis019-')),root=path.join(base,'ONE_DESK_MAIN'),data=path.join(root,'nexus/data/auto');fs.mkdirSync(path.join(root,'nexus/public'),{recursive:true});
 fs.writeFileSync(path.join(root,'nexus/public/app.css'),'html { color: teal; }\n');
 git(root,'init');git(root,'add','.');git(root,'-c','user.name=Jarvis Fixture','-c','user.email=fixture@example.invalid','commit','-m','Directive 018 baseline');
 if(!missingBackup){const backup=Buffer.from('IMMUTABLE DIRECTIVE 018 BASELINE ZIP TEST FIXTURE');fs.writeFileSync(path.join(base,A.STABLE_BACKUP),backup);fs.writeFileSync(path.join(root,A.BACKUP_MANIFEST),JSON.stringify({file:A.STABLE_BACKUP,sha256:hash(backup)}));}
 let now=Date.parse('2026-11-20T06:00:00Z'),calls=0,worktree=null;
 const strategy={enabled:false,coding:false,cycles:[],initCycle(a){const c={id:'JS-AUTO-NEXT',phase:'RESEARCHING',objective:a.objective};this.cycles.unshift(c);return c;},mandate(a){this.enabled=!!a.enabled;return this.status();},engineeringMandate(a){this.coding=!!a.enabled;return this.status();},status(){return {mandateActive:this.enabled,engineeringMandate:{enabled:this.coding},cycles:this.cycles};},
 async tick(){calls++;if(calls===1){const c={id:'JS-FIXTURE',phase:'RESEARCHING'};this.cycles=[c];return {status:'NEW_CYCLE',cycle:c};}
 if(calls===2){this.cycles[0].phase='MASTER_PROMPT_DRAFTED';return {status:'ADVANCED'};}
 if(calls===3){this.cycles[0].phase='AWAITING_APPROVAL';return {status:'ADVANCED'};}
 this.cycles[0].phase='DEVELOPMENT_QUEUED';if(calls===4)return {status:'LOW_RISK_GENESIS_TASK_QUEUED',cycleId:'JS-FIXTURE'};return {status:'NO_NEW_STRATEGIC_CYCLE_DUE'};}};
 const genesis={enabled:false,tasks:[],mandate(a){this.enabled=!!a.enabled;return this.status();},status(){return {enabled:this.enabled,tasks:this.tasks};},async tick(){
  if(calls<4)return {status:'IDLE'};
  if(worktree)return {status:'WAITING_FOR_OWNER_TEST_APPROVAL'};
  const destination=path.join(base,'detached-genesis-task');git(root,'worktree','add','--detach',destination,'HEAD');
  fs.writeFileSync(path.join(destination,'nexus/public/app.css'),'html { color: gold; }\n');
  this.tasks.push({id:'G-FIXTURE',state:'VERIFY_PENDING',origin:'JARVIS_STRATEGY',objective:'Fixture change',changedFiles:['nexus/public/app.css']});
  worktree=destination;return {status:'ISOLATED_PATCH_APPLIED',task:this.tasks[0]};}};
 return {root,base,data,strategy,genesis,now:x=>{if(x!==undefined)now=x;return now;},make:()=>A.create({root,directory:data,strategy,genesis,now:()=>now,autoTimer:false}),
 calls:()=>calls,worktree:()=>worktree,close:()=>fs.rmSync(base,{recursive:true,force:true})};
}
const auth='AUTHORISE JARVIS BACKED UP AUTONOMOUS DEVELOPMENT';
test('backup is immutable, cryptographically verified and mandatory',()=>{const f=fixture();try{const s=f.make();assert.equal(s.status().backup.verified,true);fs.writeFileSync(path.join(f.base,A.STABLE_BACKUP),'TAMPERED');assert.equal(s.backup().verified,false);f.strategy.enabled=true;f.strategy.coding=true;f.genesis.enabled=true;assert.throws(()=>s.arm({enabled:true,approval:auth,expiresAt:'2026-11-20T10:00:00Z'}),/BACKUP_REQUIRED/);s.stop();}finally{f.close();}});
test('absent Directive 018 archive prevents autonomy',()=>{const f=fixture({missingBackup:true});try{const s=f.make();assert.equal(s.backup().verified,false);f.strategy.enabled=true;f.strategy.coding=true;f.genesis.enabled=true;assert.throws(()=>s.arm({enabled:true,approval:auth,expiresAt:'2026-11-20T10:00:00Z'}),/BACKUP_REQUIRED/);s.stop();}finally{f.close();}});
test('requires three independent standing mandates and exact authorization, limits duration and cycles',()=>{const f=fixture();try{const s=f.make();assert.throws(()=>s.arm({enabled:true,approval:'AUTO',expiresAt:'2026-11-20T10:00:00Z'}),/APPROVAL_REQUIRED/);assert.throws(()=>s.arm({enabled:true,approval:auth,expiresAt:'2026-11-20T10:00:00Z'}),/STRATEGIC_MODEL/);f.strategy.enabled=true;assert.throws(()=>s.arm({enabled:true,approval:auth,expiresAt:'2026-11-20T10:00:00Z'}),/CODING_MANDATE/);f.strategy.coding=true;assert.throws(()=>s.arm({enabled:true,approval:auth,expiresAt:'2026-11-20T10:00:00Z'}),/GENESIS_ENGINEERING/);f.genesis.enabled=true;assert.throws(()=>s.arm({enabled:true,approval:auth,expiresAt:'2026-11-20T10:00:00Z',maxNewCycles:21}),/APPROVAL_REQUIRED/);assert.equal(s.arm({enabled:true,approval:auth,expiresAt:'2026-11-20T10:00:00Z',maxNewCycles:2}).enabled,true);s.stop();}finally{f.close();}});
test('autonomous loop executes distinct stages and writes ONLY to detached Git worktree',async()=>{const f=fixture();try{const s=f.make();f.strategy.enabled=true;f.strategy.coding=true;f.genesis.enabled=true;
 s.arm({enabled:true,approval:auth,expiresAt:'2026-11-20T10:00:00Z',maxNewCycles:1});
 for(let i=0;i<4;i++)await s.tick();
 assert.equal(f.calls(),4);assert.equal(fs.readFileSync(path.join(f.root,'nexus/public/app.css'),'utf8'),'html { color: teal; }\n');
 assert.equal(fs.readFileSync(path.join(f.worktree(),'nexus/public/app.css'),'utf8'),'html { color: gold; }\n');
 assert.equal(s.status().pendingOwnerReview[0].state,'VERIFY_PENDING');
 assert.equal(s.status().createdCycles,1);assert.equal(s.status().stepsExecuted,4);
 assert.equal(s.status().enabled,true);const action=await s.tick();assert.equal(action.strategicStatus,'NEW_CYCLE_BUDGET_EXHAUSTED');
 assert.equal(f.calls(),4);assert.equal(s.status().pendingOwnerReview.length,1);s.stop();
 }finally{f.close();}});
test('bounded autonomous follow-up starts a new distinct cycle after fifteen minutes without waiting a full day',async()=>{
 const f=fixture();try{const s=f.make();f.strategy.enabled=true;f.strategy.coding=true;f.genesis.enabled=true;
 s.arm({enabled:true,approval:auth,expiresAt:'2026-11-20T10:00:00Z',maxNewCycles:2});
 for(let i=0;i<4;i++)await s.tick();
 const early=await s.tick();assert.equal(early.strategicStatus,'NO_NEW_STRATEGIC_CYCLE_DUE');
 f.now(Date.parse('2026-11-20T06:16:00Z'));
 const next=await s.tick();assert.equal(next.strategicStatus,'NEW_CYCLE');assert.equal(s.status().createdCycles,2);
 assert.match(f.strategy.cycles[0].objective,/nonduplicative/);s.stop();
 }finally{f.close();}
});
test('pauses if independent paid mandates expire, and on restart',async()=>{const f=fixture();try{const s=f.make();f.strategy.enabled=true;f.strategy.coding=true;f.genesis.enabled=true;s.arm({enabled:true,approval:auth,expiresAt:'2026-11-20T10:00:00Z'});await s.tick();f.strategy.enabled=false;assert.equal((await s.tick()).status,'PAUSED_MISSING_MANDATE');assert.equal(s.status().configured,false);s.stop();
 f.strategy.enabled=true;const next=f.make();assert.equal(next.status().enabled,false);next.arm({enabled:true,approval:auth,expiresAt:'2026-11-20T10:00:00Z'});next.stop();const after=f.make();assert.equal(after.status().enabled,false);after.stop();}finally{f.close();}});

test('one-click explicit capped mandates authorize paid strategy and isolated coding; pause revokes all',async()=>{
 const f=fixture();try{const s=f.make();assert.throws(()=>s.armAll({approval:'wrong'}),/COMPLETE_MANDATE/);
 assert.equal(s.armAll({approval:'AUTHORISE COMPLETE BACKED UP JARVIS AUTO LOOP',hours:2,strategicCalls:6,genesisModelCalls:5,codingTasks:1,newCycles:1}).enabled,true);
 assert.equal(f.strategy.enabled,true);assert.equal(f.strategy.coding,true);assert.equal(f.genesis.enabled,true);
 assert.equal((await s.tick()).strategicStatus,'NEW_CYCLE');
 const paused=s.pauseAll();assert.equal(paused.enabled,false);assert.equal(f.strategy.enabled,false);assert.equal(f.strategy.coding,false);assert.equal(f.genesis.enabled,false);s.stop();}finally{f.close();}
});
test('source UI and server preserve both Messengers and original hourly meeting',()=>{const root=path.resolve(__dirname,'../..'),html=fs.readFileSync(path.join(root,'nexus/public/one-desk.html'),'utf8'),server=fs.readFileSync(path.join(root,'nexus/server.js'),'utf8');for(const item of ['href="#agents"','href="#messenger"','researchMeeting','committeeFrame','j019Loop','j019Enable','j019Queue','one-desk-jarvis-v019.js'])assert.ok(html.includes(item),item);assert.match(server,/jarvisAutoLoopV019\.attach/);assert.match(server,/genesis:genesisV900Service/);});

test('real Genesis tools: fixture coding model patches detached source, runs independent Node test, commits verified candidate; baseline remains untouched',async()=>{
 const G=require('../institution/genesisV900'),f=fixture();
 try{
  const testDir=path.join(f.root,'nexus/tests');fs.mkdirSync(testDir,{recursive:true});
  fs.writeFileSync(path.join(testDir,'contract.test.js'),`const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');test('real source CSS contract',()=>{assert.match(fs.readFileSync('nexus/public/app.css','utf8'),/gold/);});\n`);
  git(f.root,'add','nexus/tests/contract.test.js');git(f.root,'-c','user.name=Fixture','-c','user.email=fixture@invalid.test','commit','-m','baseline independent test');
  const original=git(f.root,'rev-parse','HEAD');
  const diff=['diff --git a/nexus/public/app.css b/nexus/public/app.css','--- a/nexus/public/app.css','+++ b/nexus/public/app.css','@@ -1 +1 @@','-html { color: teal; }','+html { color: gold; }',''].join('\n');
  const actions=[
   {role:'ARCHITECT',tool:'read_file',args:{file:'nexus/public/app.css'},note:'Read real baseline'},
   {role:'DEVELOPER',tool:'apply_patch',args:{unifiedDiff:diff},note:'Change fixture CSS in detached worktree'},
   {role:'TESTER',tool:'run_tests',args:{files:['nexus/tests/contract.test.js']},note:'Execute genuine independent Node test'},
   {role:'CRITIC',tool:'finish',args:{},note:'Request independent verification'}];
  let index=0;
  const model=async()=>({content:JSON.stringify(actions[index]),receiptId:'fixture-model-tool-receipt-'+(++index),modelEvidence:{model:'fixture-not-live-hermes'}});
  const genesis=G.create({root:f.root,directory:path.join(f.root,'nexus/data/genesis-v900'),now:f.now,model,autoTimer:false});
  genesis.mandate({enabled:true,approval:'AUTHORISE GENESIS ISOLATED ENGINEERING',expiresAt:'2026-11-20T10:00:00Z',maxSteps:14,maxModelCalls:4,allowedPrefixes:['nexus/public/']});
  const task=genesis.propose({origin:'JARVIS_STRATEGY',objective:'Apply test fixture contract to CSS',problem:'CSS does not meet trusted test',allowedPaths:['nexus/public/app.css'],tests:['nexus/tests/contract.test.js'],priority:90,masterPrompt:'Implement the tested fixture CSS contract. '.repeat(38)});
  genesis.approve(task.id,{approval:'APPROVE GENESIS DEVELOPMENT TASK'});
  for(let n=0;n<6;n++)await genesis.tick();
  let got=genesis.detail(task.id);assert.equal(got.state,'VERIFY_PENDING',JSON.stringify({lastError:got.lastError,state:got.state,steps:got.steps},null,2).slice(0,3000));
  assert.equal(git(f.root,'rev-parse','HEAD'),original);assert.match(fs.readFileSync(path.join(f.root,'nexus/public/app.css'),'utf8'),/teal/);
  assert.match(fs.readFileSync(path.join(got.worktree,'nexus/public/app.css'),'utf8'),/gold/);
  got=genesis.verify(task.id,{approval:'VERIFY ISOLATED RELEASE CANDIDATE'});
  assert.equal(got.state,'REVIEW_READY');assert.notEqual(got.review.candidateCommit,original);
  assert.equal(got.review.productionApplied,false);assert.equal(got.review.hermesVerified,false);
  genesis.stop();
 }finally{f.close();}
});

test('optional backend autonomy cannot modify Jarvis/Genesis privilege boundaries or trading risk',()=>{
 const tools=require('../institution/genesisToolsV900');
 for(const file of ['nexus/institution/jarvisStrategyV018.js','nexus/institution/jarvisAutoLoopV019.js','nexus/institution/genesisV900.js','nexus/institution/derivativesExecutionV705.js']){
  assert.throws(()=>tools.cleanPath(file,{write:true}),/GENESIS_PROTECTED_SOURCE/);
 }
 assert.equal(tools.cleanPath('nexus/institution/intelligenceMemoryV830.js',{write:true}),'nexus/institution/intelligenceMemoryV830.js');
});
