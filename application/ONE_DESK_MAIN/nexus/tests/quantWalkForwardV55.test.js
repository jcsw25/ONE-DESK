'use strict';
const test=require('node:test'),assert=require('node:assert/strict');const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const wf=require('../quantWalkForwardV55'),catalogModule=require('../quantDataV4');
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'ld-v55-'));
function setup(){const dir=temp(),catalog=catalogModule.create({directory:path.join(dir,'datasets')});const dataset=catalog.add(catalogModule.sample('btc'));return {dir,catalog,dataset};}
test('anchored non-overlapping OOS folds, no future prices consulted for training selection',()=>{
 const {dir,dataset}=setup();try{
  const r=wf.validate(dataset,{foldCount:3,feeBps:10,slippageBps:5});assert.equal(r.folds.length,3);
  assert.equal(r.trading,'OFF');assert.equal(r.promotion.status,'BLOCKED');assert.equal(r.synthetic,true);
  for(const fold of r.folds){assert.ok(fold.trainThrough<fold.testFrom);assert.ok(fold.oos.bars>=30);
   for(const t of fold.trace){assert.equal(t.signalThrough,t.bar-2);assert.equal(t.executionReference,t.bar-1);assert.ok(t.signalThrough<t.executionReference);}
  }
  for(let i=1;i<r.folds.length;i++)assert.ok(r.folds[i-1].testThrough<r.folds[i].testFrom);
  const trainEnd=r.folds[0].selection.trainThrough+1;
  const before=wf.choosePastOnly(dataset.rows.map(x=>x.close),trainEnd,{feeBps:10,slippageBps:5});
  const changed=dataset.rows.map(x=>x.close);for(let t=trainEnd;t<changed.length;t++)changed[t]*=2+Math.sin(t)*.4;
  const after=wf.choosePastOnly(changed,trainEnd,{feeBps:10,slippageBps:5});
  assert.deepEqual(before,after,'future price perturbation must never change training choice');
 }finally{fs.rmSync(dir,{force:true,recursive:true});}
});
test('cost drag is correctly deducted from a fixed selected strategy with identical decisions',()=>{
 const {dir,dataset}=setup();try{
  const closes=dataset.rows.map(x=>x.close);
  const zero=wf.evaluateRange(closes,'ma-crossover',195,260,0);
  const high=wf.evaluateRange(closes,'ma-crossover',195,260,.005);
  assert.deepEqual(zero.records.map(x=>x.position),high.records.map(x=>x.position));
  assert.ok(high.returns.reduce((a,b)=>a+b,0)<=zero.returns.reduce((a,b)=>a+b,0)+1e-9);
  assert.equal(high.records.filter(x=>x.turnover>0).length>0,true);
 }finally{fs.rmSync(dir,{force:true,recursive:true});}
});
test('deterministic fingerprint, local archive tamper defense and no imaginary broker permissions',()=>{
 const {dir,dataset,catalog}=setup();try{
  const a=wf.validate(dataset),b=wf.validate(dataset);assert.equal(a.fingerprint,b.fingerprint);
  const folder=path.join(dir,'results'),service=wf.create({directory:folder,catalog});
  assert.throws(()=>service.run({datasetId:dataset.id}),/OWNER_RESEARCH_APPROVAL_REQUIRED/);
  const v=service.run({datasetId:dataset.id,approval:'RUN RESEARCH-ONLY WALKFORWARD'});
  assert.equal(v.id,a.id);assert.equal(service.verify().records,1);assert.equal(service.status().brokerOrders,0);
  const recovered=wf.create({directory:folder,catalog});assert.equal(recovered.get(v.id).fingerprint,a.fingerprint);
  const p=path.join(folder,'validations.json'),obj=JSON.parse(fs.readFileSync(p,'utf8'));obj.records[0].oos.strategy.return=999;fs.writeFileSync(p,JSON.stringify(obj));
  assert.throws(()=>wf.create({directory:folder,catalog}),/VALIDATION_RECORD_TAMPERED/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('options and insufficient data fail closed; no automatic strategy promotion',()=>{
 assert.throws(()=>wf.validateOptions({foldCount:2}),/INVALID_FOLD_COUNT/);
 assert.throws(()=>wf.validateOptions({feeBps:-10}),/INVALID_TRANSACTION_FEE_BPS/);
 assert.throws(()=>wf.validate({rows:Array.from({length:120},(_,i)=>({date:'2026-01-01',close:i+1}))}),/WALKFORWARD_REQUIRES_300_VALID_DAILY_BARS/);
 const {dir,dataset}=setup();try{const output=wf.validate(dataset);assert.equal(output.promotion.autoExecution,false);assert.equal(output.promotion.paperPromotion,false);assert.equal(output.controlTests.researchOnlyNoBrokerOrders,true);}finally{fs.rmSync(dir,{force:true,recursive:true});}
});
