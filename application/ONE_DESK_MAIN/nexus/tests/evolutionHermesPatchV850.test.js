'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');const os=require('node:os');
const evo=require('../institution/evolutionV850');
const root=path.resolve(__dirname,'../..');
const target='nexus/public/one-desk-v840.css';
function fakeModel(){const content=fs.readFileSync(path.join(root,target),'utf8');const first=content.split('\n')[0];const diff=['diff --git a/'+target+' b/'+target,'--- a/'+target,'+++ b/'+target,'@@ -1,2 +1,2 @@','-'+first,'+'+first+' /* ISOLATED VERIFIED TEST ONLY */',' '+content.split('\n')[1],''].join('\n');
 return async()=>({content:JSON.stringify({unifiedDiff:diff,rationale:'Fixture-only style comment change; does not affect production'}),receiptId:'FIXTURE_COMPLETION_NOT_GENUINE_HERMES'});
}
test('model-assisted UI source proposal edits only isolated worktree, after bounded explicit approval and independent original regression tests',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'od-evolution-model-fixture-'));
 let service;try{service=evo.create({root,directory,model:fakeModel(),autoTimer:false});
 const origin=fs.readFileSync(path.join(root,target),'utf8');
 const task=service.propose({title:'Test safe UI source change',problem:'Review an isolated nonfinancial CSS documentation comment change',kind:'UI_PATCH_REVIEW',filePath:target});
 service.approve(task.id,{approval:'APPROVE ISOLATED EVOLUTION TASK'});
 service.mandate({enabled:true,approval:'AUTHORISE ISOLATED DEVELOPMENT ONLY',maxCycles:4,maxModelCalls:1,expiresAt:new Date(Date.now()+3600000).toISOString()});
 assert.equal(service.tick().task.state,'AWAITING_APPROVAL');
 await assert.rejects(service.requestModelPatch(task.id,{approval:'bad'}),/APPROVAL/);
 assert.equal((await service.requestModelPatch(task.id,{approval:'AUTHORISE ONE HERMES PATCH PROPOSAL'})).state,'PATCH_PROPOSED');
 assert.equal(service.status().modelCallsUsed,1);
 assert.throws(()=>service.verifyAndCommitPatch(task.id,{approval:'bad'}),/APPROVAL/);
 const verified=service.verifyAndCommitPatch(task.id,{approval:'APPROVE ISOLATED PATCH TEST'});
 assert.equal(verified.review.accepted,true);assert.equal(verified.review.productionApplied,false);
 assert.equal(verified.review.receiptId,'FIXTURE_COMPLETION_NOT_GENUINE_HERMES');
 assert.deepEqual(verified.review.verifiedTests,['nexus/tests/oneDeskUnifiedV840.test.js','nexus/tests/oneDeskV800.test.js','nexus/tests/oneDeskQaV801.test.js']);
 assert.equal(fs.readFileSync(path.join(root,target),'utf8'),origin);
 assert.match(fs.readFileSync(path.join(verified.workspace,target),'utf8'),/ISOLATED VERIFIED TEST ONLY/);
 assert.equal(service.status().lessons[0].productionClaim,false);
 service.rollback(task.id);
 }finally{service?.stop();fs.rmSync(directory,{recursive:true,force:true});}
});
test('unreviewed Hermes patch never starts when model adapter is absent; protected paths rejected',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'od-evo-no-hermes-'));
 try{const s=evo.create({root,directory,autoTimer:false});
  const t=s.propose({title:'UI source review',problem:'Record an evidence-backed UI proposal before requesting a patch',kind:'UI_PATCH_REVIEW',filePath:target});
  s.approve(t.id,{approval:'APPROVE ISOLATED EVOLUTION TASK'});
  s.mandate({enabled:true,approval:'AUTHORISE ISOLATED DEVELOPMENT ONLY',maxCycles:5,maxModelCalls:1,expiresAt:new Date(Date.now()+3600000).toISOString()});s.tick();
  await assert.rejects(s.requestModelPatch(t.id,{approval:'AUTHORISE ONE HERMES PATCH PROPOSAL'}),/APPROVAL/);
  assert.equal(s.status().modelCallsUsed,0);
  assert.throws(()=>s.propose({title:'Not permitted',problem:'Attempt private finance change',kind:'UI_PATCH_REVIEW',filePath:'nexus/derivativesPaperV704.js'}),/RESTRICTED|ALLOWED/);
 }finally{fs.rmSync(directory,{recursive:true,force:true});}
});
