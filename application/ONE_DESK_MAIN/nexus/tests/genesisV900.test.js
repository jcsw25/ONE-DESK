'use strict';
const {test,after}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const engine=require('../institution/genesisV900'),tools=require('../institution/genesisToolsV900');
const cleanups=[];
function git(root,...args){const p=cp.spawnSync('git',['-C',root,...args],{encoding:'utf8'});if(p.status!==0)throw Error(p.stderr);return p.stdout.trim();}
function fixture(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'od-genesis-v900-test-'));cleanups.push(root);
 for(const folder of ['nexus/public','nexus/institution','nexus/tests'])fs.mkdirSync(path.join(root,folder),{recursive:true});
 fs.writeFileSync(path.join(root,'nexus/public/contract.css'),'.od-card { color: #fff; background: #fff; }\n');
 fs.writeFileSync(path.join(root,'nexus/institution/formatV1.js'),'module.exports = value => Number(value) + 1;\n');
 fs.writeFileSync(path.join(root,'nexus/tests/contract.test.js'),`const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');\nconst fn=require('../institution/formatV1');test('format return',()=>assert.equal(fn(3),3));test('dark contrast',()=>assert.match(fs.readFileSync(path.resolve(__dirname,'../public/contract.css'),'utf8'),/background: #102a36/));\n`);
 git(root,'init','-q');git(root,'add','.');git(root,'-c','user.name=Test','-c','user.email=test@local','commit','-qm','baseline');
 const store=path.join(root,'nexus/data/genesis');let now=Date.UTC(2026,10,20,1);
 return {root,store,now:()=>now,advance(ms){now+=ms},make(model){return engine.create({root,directory:store,now:()=>now,model,autoTimer:false})}};
}
after(()=>{for(const f of cleanups)fs.rmSync(f,{recursive:true,force:true});});
const paths=['nexus/public/contract.css','nexus/institution/formatV1.js'];
const tests=['nexus/tests/contract.test.js'];
function permit(s,a,modelCalls=12){return s.mandate({enabled:true,approval:'AUTHORISE GENESIS ISOLATED ENGINEERING',maxSteps:50,maxModelCalls:modelCalls,expiresAt:new Date(a.now()+3600000).toISOString()});}
function begin(s){const t=s.propose({objective:'Fix the current rendering and calculation contract',problem:'Two independent checks reproduce incorrect appearance and a one-off calculation error',allowedPaths:paths,tests});s.approve(t.id,{approval:'APPROVE GENESIS DEVELOPMENT TASK'});return t;}
function model({invalid=false,fail=false}={}){let count=0;const diff=`diff --git a/nexus/public/contract.css b/nexus/public/contract.css\n--- a/nexus/public/contract.css\n+++ b/nexus/public/contract.css\n@@ -1 +1 @@\n-.od-card { color: #fff; background: #fff; }\n+.od-card { color: #fff; background: #102a36; }\ndiff --git a/nexus/institution/formatV1.js b/nexus/institution/formatV1.js\n--- a/nexus/institution/formatV1.js\n+++ b/nexus/institution/formatV1.js\n@@ -1 +1 @@\n-module.exports = value => Number(value) + 1;\n+module.exports = value => Number(value);\n`;
 return async (agent,prompt,ctx)=>{count++;if(fail)throw Error('test gateway interrupted');
 const action=count===1?{tool:'list_files',args:{prefix:'nexus/institution/'},note:'Inspect actual tracked files'}:count===2?{tool:'read_file',args:{file:'nexus/institution/formatV1.js'},note:'Read real source'}:count===3?{tool:'apply_patch',args:{unifiedDiff:invalid?diff.replace('nexus/institution/formatV1.js','nexus/derivativesPaperV704.js'):diff},note:'Change two real modules'}:count===4?{tool:'run_tests',args:{files:tests},note:'Exercise independent tests'}:{tool:'finish',note:'Prepare independent review',args:{}};
 return {receiptId:'FIXTURE_MODEL_RESPONSE_'+count,content:JSON.stringify({role:count===1?'ARCHITECT':'DEVELOPER',...action})};};}
test('tool boundary allows general app modules but denies ledgers, symlinks and traversal',()=>{
 assert.equal(tools.cleanPath('nexus/institution/exampleV1.js',{write:true}),'nexus/institution/exampleV1.js');
 for(const p of ['nexus/derivativesPaperV704.js','nexus/institution/portfolioSupervisionV709.js','nexus/data/secret','nexus/public/../../x.js','nexus/tests/../contract.test.js','nexus/institution/genesisV900.js'])assert.throws(()=>tools.cleanPath(p,{write:true}),/DENIED|PROTECTED|SCOPE/);
});
test('baseline observations are real failed commands and lead to source-backed backlog',()=>{const a=fixture(),s=a.make();const o=s.observe({tests});assert.equal(o.result.exitCode,1);assert.equal(o.source,'REAL_NODE_TEST_COMMAND');assert.equal(s.status().tasks[0].origin,'AUTONOMOUS_TEST_OBSERVATION');});
test('bounded multi-file source modification, genuine Git worktree, independent test and verified commit',async()=>{
 const a=fixture(),s=a.make(model()),task=begin(s);permit(s,a);assert.equal((await s.advance(task.id)).state,'INSPECTING');const baseline=await s.advance(task.id);assert.equal(baseline.results[0].exitCode,1);
 for(let i=0;i<3;i++)await s.advance(task.id);
 assert.deepEqual(new Set(s.detail(task.id).changes),new Set(paths));
 const waiting=await s.advance(task.id);assert.equal(waiting.state,'TEST_APPROVAL_REQUIRED');assert.equal(waiting.steps.length,4);
 assert.throws(()=>s.approveTesting(task.id,{approval:'wrong'}),/APPROVAL/);
 s.approveTesting(task.id,{approval:'AUTHORISE TEST EXECUTION OF ISOLATED CODE'});
 const resumed=await s.advance(task.id);assert.equal(resumed.steps.length,4);assert.equal(resumed.steps[3].success,true);
 assert.equal((await s.advance(task.id)).state,'VERIFY_PENDING');
 const verified=s.verify(task.id,{approval:'VERIFY ISOLATED RELEASE CANDIDATE'});assert.equal(verified.state,'REVIEW_READY');
 assert.equal(verified.review.productionApplied,false);assert.equal(verified.results.at(-1).exitCode,0);
 assert.equal(fs.readFileSync(path.join(a.root,'nexus/institution/formatV1.js'),'utf8'),'module.exports = value => Number(value) + 1;\n');
 assert.match(fs.readFileSync(path.join(verified.worktree,'nexus/public/contract.css'),'utf8'),/102a36/);
 assert.equal(git(verified.worktree,'rev-parse','HEAD'),verified.review.candidateCommit);
 assert.equal(s.status().lessons.length,1);s.validate();assert.equal(s.rollback(task.id).productionChanged,false);
});
test('without standing approval no calls or code modification occurs',async()=>{const a=fixture();let calls=0;const s=a.make(async()=>{calls++;throw Error('should not dispatch')});const t=begin(s);
 await assert.rejects(s.advance(t.id),/MANDATE/);assert.equal(calls,0);assert.equal(s.status().enabled,false);
});
test('model interruptions are persisted as uncertain and not silently retried',async()=>{const a=fixture(),s=a.make(model({fail:true})),t=begin(s);permit(s,a);await s.advance(t.id);await s.advance(t.id);assert.equal((await s.advance(t.id)).state,'NEEDS_REVIEW');assert.equal(s.status().mandate.modelCallsUsed,1);
 assert.equal((await s.tick()).status,'IDLE_NO_JUSTIFIED_WORK');s.stop();const r=a.make(model());assert.equal(r.status().enabled,false);assert.equal(r.detail(t.id).state,'NEEDS_REVIEW');
});
test('real unsupported tool/path is rejected; no out-of-scope patch written',async()=>{
 const a=fixture(),s=a.make(model({invalid:true})),t=begin(s);permit(s,a);await s.advance(t.id);await s.advance(t.id);for(let i=0;i<3;i++)await s.advance(t.id);
 assert.equal(s.detail(t.id).steps.at(-1).success,false);assert.equal(s.detail(t.id).changes.length,0);
});
test('experiment registry is explicitly inconclusive without real blinded held-out evidence',()=>{const a=fixture(),s=a.make();const exp=s.experiment({name:'Memory and no-memory comparison',heldoutTaskIds:['task-1'],baseline:{pass:3},enhanced:{pass:4}});assert.equal(exp.status,'INCONCLUSIVE');assert.equal(s.status().experiments.length,1);});
test('event journal detects external mutation and fails closed',()=>{const a=fixture(),s=a.make();s.propose({objective:'Read repository',problem:'Audit actual source tree',allowedPaths:[],tests});const data=JSON.parse(fs.readFileSync(s.file,'utf8'));data.tasks[0].objective='counterfeit successful task';fs.writeFileSync(s.file,JSON.stringify(data));assert.throws(()=>s.validate(),/CORRUPT/);});
test('valid tracked source path can be inspected and searched without modifying it',()=>{const a=fixture(),box=tools.createToolbox({root:a.root,allowedPaths:paths});assert.equal(box.execute('read_file',{file:paths[1]}).result.totalLines>0,true);assert.equal(box.execute('search_code',{query:'Number(value)',prefix:'nexus/institution/'}).result.matches.length,1);assert.deepEqual(box.execute('git_status').result.changed,[]);});
