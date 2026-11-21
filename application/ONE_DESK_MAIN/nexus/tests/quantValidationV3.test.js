'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const lab=require('../strategyLab'),v3=require('../quantValidationV3');
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-v3-q-'));
test('v3 review independently reproduces baseline, uncertainty, regime windows and cost stress',()=>{
 const baseline=lab.experiment({rows:lab.syntheticSample(),synthetic:true});const result=v3.review(baseline,'BTC');
 assert.equal(result.synthetic,true);assert.equal(result.trading,'OFF');assert.equal(result.chronologicalWindows.length,3);
 assert.equal(result.feeSensitivity.length,5);assert.equal(result.headline.excessConfidence95.draws,750);
 assert.equal(result.verdict,'SYNTHETIC SOFTWARE CHECK ONLY');assert.ok(result.reviewSha256.length===64);
});
test('v3 rejects altered trace and malformed markets',()=>{const data=lab.experiment({rows:lab.syntheticSample(),synthetic:true});const altered={...data,trace:[...data.trace]};altered.trace[0]={...altered.trace[0],strategy:123};assert.throws(()=>v3.review(altered,'BTC'),/integrity/);assert.throws(()=>v3.review(data,'FAKE'),/Unsupported market/);});
test('v3 stored review reopens intact; corrupt archive fails closed',()=>{const dir=tmp(),labDir=tmp();try{const strategyLab=lab.create({directory:labDir});const run=strategyLab.run({synthetic:true,rows:lab.syntheticSample()});let service=v3.create({directory:dir,strategyLab});const report=service.run({experimentId:run.id,market:'SPX'});assert.equal(service.list().length,1);service=v3.create({directory:dir,strategyLab});assert.equal(service.get(report.reviewSha256.slice(0,24)).market,'SPX');assert.equal(service.run({experimentId:run.id,market:'SPX'}).reviewSha256,report.reviewSha256);
 let file=JSON.parse(fs.readFileSync(path.join(dir,'reviews.json'),'utf8'));file.reviews[0].headline.testNetReturn=123;fs.writeFileSync(path.join(dir,'reviews.json'),JSON.stringify(file));assert.throws(()=>v3.create({directory:dir,strategyLab}),/integrity/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});fs.rmSync(labDir,{recursive:true,force:true});}});
test('v3 bootstrap is reproducible',()=>{const x=Array.from({length:120},(_,i)=>Math.sin(i)*0.001);assert.deepEqual(v3.bootstrap(x),v3.bootstrap(x));});
