'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {validate,experiment,syntheticSample,create,PARAMETERS}=require('../strategyLab');
const rows=()=>syntheticSample();
test('sample is labelled synthetic by the request and deterministic across reruns',()=>{
 const a=experiment({rows:rows(),synthetic:true}),b=experiment({rows:rows(),synthetic:true});
 assert.equal(a.fingerprint,b.fingerprint);assert.equal(a.dataType,'SYNTHETIC DEMO');assert.equal(a.observations,340);
 assert.equal(a.result.test.strategy.bars,103);assert.equal(a.trace.filter(x=>x.segment==='test').length,103);
 assert.equal(a.result.test.strategy.cumulativeReturn,b.result.test.strategy.cumulativeReturn);
 assert.equal(a.parameters.feeBps,PARAMETERS.feeBps);
});
test('strict chronological and input quality gate; no future-dated or duplicate observations',()=>{
 const data=rows();assert.equal(validate(data).rows.length,340);
 assert.throws(()=>validate(data.slice(0,10)),/120/);
 assert.throws(()=>validate([{date:'2026-02-31',close:1},...data.slice(1)]),/real/);
 assert.throws(()=>validate([{...data[0],close:0},...data.slice(1)]),/positive/);
 assert.throws(()=>validate([data[0],data[0],...data.slice(2)]),/strictly increasing/);
 assert.throws(()=>validate(rows(),{shortWindow:44}),/Short window/);
 assert.throws(()=>validate(rows(),{longWindow:14}),/Long window/);
 assert.throws(()=>validate(rows(),{feeBps:-2}),/0–100/);
});
test('signal decisions are precommitted: altering future observations cannot change prior trades',()=>{
 const before=rows(),after=rows();const index=260;
 for(let i=index;i<after.length;i++)after[i].close*=2;
 const a=experiment({rows:before}),b=experiment({rows:after});
 // At index 260 the signal uses observations through 259, unaffected by changed future price.
 assert.deepEqual(a.trace.filter(x=>x.date<before[index].date).map(x=>x.position),b.trace.filter(x=>x.date<before[index].date).map(x=>x.position));
 assert.equal(a.trace.find(x=>x.date===before[index].date).position,b.trace.find(x=>x.date===before[index].date).position);
});
test('transaction costs reduce net strategy wealth, while buy-and-hold baseline is unchanged',()=>{
 const a=experiment({rows:rows(),parameters:{feeBps:0}}),b=experiment({rows:rows(),parameters:{feeBps:100}});
 assert(a.result.test.strategy.cumulativeReturn>=b.result.test.strategy.cumulativeReturn);
 assert.equal(a.result.test.buyAndHold.cumulativeReturn,b.result.test.buyAndHold.cumulativeReturn);
 assert.notEqual(a.fingerprint,b.fingerprint);
});
test('research archive persist/reopen, bounded history, unique fingerprint idempotency and user/synthetic provenance',t=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'luna-studio-lab-'));t.after(()=>fs.rmSync(folder,{recursive:true,force:true}));
 const lab=create({directory:folder});const first=lab.run({rows:rows(),synthetic:true});assert.equal(lab.run({rows:rows(),synthetic:true}).id,first.id);assert.equal(lab.history().length,1);
 const user=lab.run({rows:rows(),synthetic:false});assert.notEqual(first.fingerprint,user.fingerprint);
 assert.equal(lab.history().length,2);
 const restart=create({directory:folder});assert.equal(restart.get(first.id).fingerprint,first.fingerprint);assert.equal(restart.get(user.id).synthetic,false);
 assert.equal(restart.get(first.id).dataset.length,340);assert.equal(restart.history().length,2);
});
test('test results include a benchmark and negative control, never broker or execution instructions',()=>{
 const a=experiment({rows:rows(),synthetic:true});
 assert(a.result.test.buyAndHold);assert(a.result.test.negativeControl);assert(a.disclaimer.includes('Research-only'));
 for(const item of a.trace){assert(Number.isFinite(item.strategy));assert(Number.isFinite(item.benchmark));assert(Number.isFinite(item.negativeControl));assert(['train','test'].includes(item.segment));}
});
