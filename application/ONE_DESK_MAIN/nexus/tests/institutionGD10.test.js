'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {create}=require('../institution/institutionGD10');
function setup(t,over={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gd10-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const options={file:path.join(dir,'research.sqlite'),evidence:async()=>[{id:'S1',kind:'test',text:'A fixture observation'}],execute:async({model,prompt})=>({reported:model,text:'Fixture assessment S1 '+JSON.parse(prompt).stage,usage:null}),...over};
 const x=create(options);return {x,options};
}
function profiles(x){for(const seat of x.snapshot().seats)x.assign({seat,provider:seat==='victor'?'llamacpp':'ollama',model:seat});}
const add=(s,n)=>s.commission({id:'quantum-case-'+n,question:'Quantum computing research subject '+n});
const go=(s,t)=>s.run({id:t.id,approval:'Approve five local requests'});
test('Owner intake, distinct model identities, independent challenge, persistent approval and cross-case retrieval',async t=>{
 const {x,options}=setup(t);const a=add(x,1);assert.equal(add(x,1).id,a.id);await assert.rejects(go(x,a),/Configure/);profiles(x);
 const r=await go(x,a);assert.equal(r.state,'review');assert.equal(r.calls,5);assert.equal(r.reports[1].reported,'victor');assert.ok(r.reports.every(t=>t.inputHash&&t.taskId));x.approve(r.id);x.close();
 const restored=create(options);try{const b=await go(restored,add(restored,2));assert.equal(b.memory[0].id,r.id);assert.deepEqual(b.memory[0].sources,r.evidence);await assert.rejects(go(restored,a),/already/);}finally{restored.close();}
});
test('concurrent cases enforce capacity; pause halts subsequent dispatches',async t=>{
 let release;const gate=new Promise(r=>release=r);
 const {x}=setup(t,{evidence:async()=>{await gate;return [{id:'S1'}]}});profiles(x);const pending=[1,2,3].map(n=>go(x,add(x,n)));
 await assert.rejects(go(x,add(x,4)),/Three cases/);x.pause(true);release();const results=await Promise.all(pending);assert.ok(results.every(r=>r.state==='paused'&&r.calls===0));x.close();
});
test('provider interruption records uncertainty and daily admission blocks a seventh case',async t=>{
 const {x}=setup(t,{execute:async()=>{throw Error('provider lost')}});profiles(x);
 for(let n=0;n<6;n++){const r=await go(x,add(x,n));assert.equal(r.state,'blocked');assert.equal(r.reports[0].status,'unconfirmed');assert.equal(r.reports[0].usage,null);}
 await assert.rejects(go(x,add(x,7)),/exhausted/);x.close();});
test('cloud ceiling, consent, unknown billed amount and invoice reconciliation are enforced',async t=>{
 const prev=process.env.ONE_DESK_GD10_MODELS,old=process.env.DEEPSEEK_API_KEY;process.env.ONE_DESK_GD10_MODELS=JSON.stringify([{provider:'deepseek',model:'fixture',inputRate:1,outputRate:1}]);process.env.DEEPSEEK_API_KEY='fixture';
 t.after(()=>{if(prev===undefined)delete process.env.ONE_DESK_GD10_MODELS;else process.env.ONE_DESK_GD10_MODELS=prev;if(old===undefined)delete process.env.DEEPSEEK_API_KEY;else process.env.DEEPSEEK_API_KEY=old;});
 const {x}=setup(t);try{profiles(x);x.assign({seat:'sophia',provider:'deepseek',model:'fixture'});const c=add(x,1);
 await assert.rejects(go(x,c),/transfer/);const approve={id:c.id,approval:'Approve five requests including cloud evidence transfer'};
 const denied=await x.run(approve);assert.equal(denied.calls,0);assert.match(denied.error,/budget/);
 x.budget({cents:100,perCase:30,perProvider:25,until:new Date(Date.now()+60000).toISOString()});
 const ok=await x.run(approve);assert.equal(ok.state,'review');const b=x.snapshot().budget;assert.equal(b.items.length,2);assert.equal(b.items[0].actual,null);
 x.reconcile({taskId:b.items[0].task,actualCents:0,billingRef:'fixture invoice'});assert.throws(()=>x.reconcile({taskId:b.items[0].task,actualCents:0,billingRef:'repeat'}),/already/);
 }finally{x.close();}
});
test('four fixed-host cloud adapters preserve request identity, usage, completion status and response provenance',async()=>{
 const cloud=require('../institution/providersGD10');
 for(const provider of ['anthropic','gemini','openai','deepseek']){
  const env={ONE_DESK_GD10_MODELS:JSON.stringify([{provider,model:'sample',inputRate:1,outputRate:1}]),ANTHROPIC_API_KEY:'test',GEMINI_API_KEY:'test',OPENAI_API_KEY:'test',DEEPSEEK_API_KEY:'test'};
  const value=provider==='anthropic'?{model:'sample',content:[{type:'text',text:'answer'}],stop_reason:'end_turn'}:provider==='gemini'?{modelVersion:'sample',candidates:[{finishReason:'STOP',content:{parts:[{text:'answer'}]}}]}:{model:'sample',choices:[{finish_reason:'stop',message:{content:'answer'}}]};
  const r=await cloud.invoke({provider,model:'sample',prompt:'question'},{env,fetch:async(url,o)=>{assert.ok(url.startsWith('https://'));assert.equal(o.redirect,'error');return {ok:true,json:async()=>value};}});
  assert.equal(r.reported,'sample');assert.equal(r.text,'answer');assert.equal(r.usage,null);
 }
});
test('numerical reproduction retains incorrect claim, inputs and source digest',async t=>{
 const {x}=setup(t,{evidence:async()=>[{id:'S1',kind:'primary observation',digest:'fixture',observations:[{year:2023,value:4.5},{year:2024,value:2.5}]}]});
 try{profiles(x);const r=await go(x,add(x,1));const a=x.verifyNumber({id:r.id,evidenceId:'S1',first:2023,last:2024,claimed:2});assert.equal(a.matched,false);assert.equal(a.result,-2);assert.equal(x.snapshot().runs[0].checks[0].claimed,2);assert.throws(()=>x.verifyNumber({id:r.id,evidenceId:'bogus',first:2023,last:2024,claimed:2}));}finally{x.close();}
});
