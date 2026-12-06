'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {patch}=require('./fixtures/legacy-releases/step6b/scripts/patchStep5Readiness');
const source=[
  "require('./governanceRuntime').attach(app);",
  "require('./hermesMessaging').attach(app);",
  "require('./missionControl').attach(app,{meetings,pipeline,investments,governance});"
].join('\n');
test('patch only inserts read-only preflight mount after Hermes Messenger',()=>{
 const p=patch(source);
 assert.equal(p.unchanged,false);assert.ok(p.code.includes("require('./institution/step5Readiness').attach(app);"));
 assert.ok(p.code.includes("require('./governanceRuntime').attach(app);"));
 assert.ok(p.code.includes("require('./missionControl').attach(app"));
 assert.equal(p.code.replace(/\n\/\/ v1\.4 Step 5 — local read-only integration preflight only; never dispatch tasks\.\nrequire\('\.\/institution\/step5Readiness'\)\.attach\(app\);/,'') ,source);
});
test('patch is idempotent',()=>assert.equal(patch(patch(source).code).unchanged,true));
test('patch refuses ambiguous missing mount',()=>assert.throws(()=>patch('console.log(1)'),/not found/));
test('patch refuses multiple Hermes mount anchors',()=>assert.throws(()=>patch(source+'\n'+source),/Ambiguous/));
