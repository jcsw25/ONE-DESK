'use strict';
const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const os=require('node:os');const cp=require('node:child_process');
const evo=require('../institution/evolutionV850');
let temp=[];
function git(root,...args){const r=cp.spawnSync('git',['-C',root,...args],{encoding:'utf8',timeout:16000});if(r.status!==0)throw Error(r.stderr);return r.stdout.trim();}
function setup(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'od-evo-test-'));temp.push(root);const f=path.join(root,'nexus/evolution/fixture');fs.mkdirSync(f,{recursive:true});const original=path.resolve(__dirname,'../evolution/fixture');for(const file of ['math.js','math.test.js'])fs.copyFileSync(path.join(original,file),path.join(f,file));git(root,'init','-q');git(root,'add','.');git(root,'-c','user.name=Test','-c','user.email=test@local','commit','-qm','snapshot');let now=Date.UTC(2026,10,20,12);const store=path.join(root,'nexus/data/evo');return {root,store,now:()=>now,advance(ms){now+=ms;},make(){return evo.create({root,directory:store,now:()=>now,autoTimer:false});}};}
test.after(()=>{for(const p of temp)fs.rmSync(p,{recursive:true,force:true});});
function permit(svc,t){svc.mandate({enabled:true,approval:'AUTHORISE ISOLATED DEVELOPMENT ONLY',maxCycles:20,expiresAt:new Date(t.now()+3600000).toISOString()});}
test('release baseline source: restricted paths block financial engines and credentials',()=>{
 for(const f of ['nexus/derivativesPaperV704.js','nexus/terminalPaperV691.js','nexus/data/private.json','nexus/../owner.json','C:\\foo','nexus/public/../../nexus/server.js','.git/config','nexus/tests/evolutionV850.test.js'])assert.throws(()=>evo.safePath(f),/RESTRICTED|ALLOWED/);
 assert.equal(evo.safePath('nexus/public/one-desk-v840.css'),'nexus/public/one-desk-v840.css');
});
test('no model calls, no trade authority, no work when mandate absent; read-only source observation',()=>{
 const a=setup(),s=a.make();assert.equal(s.status().enabled,false);assert.equal(s.tick().active,false);
 assert.throws(()=>s.observeTests({files:[]}),/NOT_APPROVED/);
});
test('controlled defect is actually detected, repaired, independently tested, committed, and learned',()=>{
 const a=setup(),s=a.make();const task=s.seedControlledDefect();assert.equal(task.results[0].passed,false);
 const main=fs.readFileSync(path.join(a.root,'nexus/evolution/fixture/math.js'),'utf8');
 assert.match(main,/return a \+ b/);
 assert.throws(()=>s.approve(task.id,{approval:'yes'}),/APPROVAL/);
 s.approve(task.id,{approval:'APPROVE ISOLATED EVOLUTION TASK'});permit(s,a);
 let j;for(let i=0;i<8;i++){j=s.tick();if(j.task?.state==='DONE')break;}
 assert.equal(s.detail(task.id).state,'DONE');assert.equal(s.detail(task.id).results.at(-1).passed,true);
 assert.equal(s.status().lessons.length,1);assert.equal(s.detail(task.id).review.productionApplied,false);
 assert.match(fs.readFileSync(path.join(a.root,'nexus/evolution/fixture/math.js'),'utf8'),/return a \+ b/);
 assert.notEqual(s.detail(task.id).review.verifiedCommit,s.detail(task.id).baseCommit);
 s.integrity();
 const after=s.rollback(task.id);assert.equal(after.productionChanged,false);
});
test('failed first attempt is recorded and corrected on second pass, within bounded attempts',()=>{
 const a=setup(),s=a.make();const t=s.seedControlledDefect();s.approve(t.id,{approval:'APPROVE ISOLATED EVOLUTION TASK'});permit(s,a);
 s.tick();s.tick();s.tick();s.tick();assert.equal(s.detail(t.id).state,'VERIFY');
 const p=path.join(s.detail(t.id).workspace,evo.DEMO_FILE);fs.writeFileSync(p,fs.readFileSync(p,'utf8').replace('return a + b;','return a - b;'));
 assert.equal(s.tick().task.state,'RESEARCH');assert.equal(s.detail(t.id).attempts,1);
 for(let i=0;i<8&&s.detail(t.id).state!=='DONE';i++)s.tick();
 assert.equal(s.detail(t.id).state,'DONE');assert.ok(s.detail(t.id).results.some(x=>x.stage==='INDEPENDENT_RETEST'&&x.passed===false));
});
test('restart pauses mandate, reconciles workspace without duplicate source edit',()=>{
 const a=setup(),s=a.make(),t=s.seedControlledDefect();s.approve(t.id,{approval:'APPROVE ISOLATED EVOLUTION TASK'});permit(s,a);
 for(let i=0;i<4;i++)s.tick();assert.equal(s.detail(t.id).state,'VERIFY');s.stop();
 const r=a.make();assert.equal(r.status().enabled,false);assert.equal(r.detail(t.id).state,'NEEDS_REVIEW');
 assert.equal(r.detail(t.id).review,null);assert.equal(r.tick().active,false);
 assert.throws(()=>r.resume(t.id,{approval:'wrong'}),/REVIEW/);
 r.resume(t.id,{approval:'RECONCILE ISOLATED WORKSPACE'});assert.equal(r.detail(t.id).state,'CRITIC');permit(r,a);
 r.tick();r.tick();assert.equal(r.detail(t.id).state,'DONE');
});
test('owner decision, expiry and cycles prevent unrestricted execution',()=>{
 const a=setup(),s=a.make(),t=s.seedControlledDefect();s.approve(t.id,{approval:'APPROVE ISOLATED EVOLUTION TASK'});
 assert.throws(()=>s.mandate({enabled:true,approval:'bad',maxCycles:2,expiresAt:new Date(a.now()+3600000).toISOString()}),/APPROVAL/);
 s.mandate({enabled:true,approval:'AUTHORISE ISOLATED DEVELOPMENT ONLY',maxCycles:1,expiresAt:new Date(a.now()+1000).toISOString()});s.tick();assert.equal(s.tick().active,false);
 a.advance(2000);assert.equal(s.status().enabled,false);
});
test('real regression scan yields source-backed observation and no invented successful fix',()=>{
 const a=setup(),s=a.make();const o=s.observeTests();assert.equal(o.source,'ACTUAL_NODE_TEST_RUN');
 assert.equal(typeof o.result.outputHash,'string');assert.equal(s.status().observations.length,1);
 assert.equal(s.status().tasks.some(x=>x.origin==='AUTONOMOUS_TEST_OBSERVATION'),!o.result.passed);
});
test('tampering with persisted registry fails closed',()=>{
 const a=setup(),s=a.make();s.propose({title:'Investigation',problem:'Need actual evidence of regression failure',kind:'REVIEW_ONLY'});
 const db=JSON.parse(fs.readFileSync(s.file,'utf8'));db.tasks[0].title='pretend tests passed';fs.writeFileSync(s.file,JSON.stringify(db));
 assert.throws(()=>s.integrity(),/CONCURRENT_WRITER/);
 assert.throws(()=>a.make(),/STATE_HASH/);
});
test('task creation and failure review do not grant financial authority',()=>{
 const a=setup(),s=a.make();const t=s.propose({title:'Review current source',problem:'Inspect failing historic dependency test',kind:'REVIEW_ONLY',origin:'AUTONOMOUS_TEST_OBSERVATION'});
 s.approve(t.id,{approval:'APPROVE ISOLATED EVOLUTION TASK'});permit(s,a);
 assert.equal(s.tick().task.state,'AWAITING_APPROVAL');assert.equal(s.status().paperTradingAuthority,false);
 assert.equal(s.status().liveTradingAuthority,false);assert.equal(s.status().modelCallsUsed,0);
 assert.equal(s.reject(t.id).state,'REJECTED');
});
