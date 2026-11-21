'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {create}=require('../boardTasks');
const directory=()=>fs.mkdtempSync(path.join(os.tmpdir(),'solar-tasks-'));
test('assignments survive restart; unsourced completion and self-approval are rejected',()=>{
 const dir=directory(),work=create(dir);const task=work.assign({owner:'Maya',objective:'Measure NVDA trend',acceptance:'Dated history and invalidation',symbol:'NVDA'},'Elon',1000);
 work.begin(task.id,2000);assert.equal(create(dir).snapshot()[0].status,'queued');
 work.record(task.id,{text:'Done',taskUpdate:{status:'ready_for_review',nextAction:'Review'},tools:[]},null,3000);
 assert.equal(work.snapshot()[0].status,'in_progress');
 work.record(task.id,{text:'Price evidence',taskUpdate:{status:'ready_for_review',nextAction:'Review'},tools:[{action:'price_history',result:{source:'https://example.com/price'}}]},null,4000);
 assert.equal(work.snapshot()[0].status,'ready_for_review');assert.equal(work.review(task.id,'Maya',true,'I approve'),false);
 assert.equal(work.review(task.id,'Elon',false,'Missing dated observation',5000),true);assert.equal(work.snapshot()[0].status,'in_progress');
 work.record(task.id,{text:'Dated evidence',taskUpdate:{status:'ready_for_review'},tools:[{result:{source:'https://example.com/price'}}]},null,6000);
 assert.equal(work.review(task.id,'Dalio',true,'Dated history and invalidation recorded',7000),true);
 assert.equal(create(dir).snapshot()[0].status,'completed');
});
test('offline work backs off and fair scheduling moves to another owner',()=>{
 const work=create(directory());work.ensureGoals({research:{decisions:[]}},1000);assert.equal(work.snapshot().length,14);
 const first=work.next(1001);work.begin(first.id,1002);work.record(first.id,null,'Ollama offline',1003);
 assert.equal(work.snapshot()[0].status,'blocked');assert.notEqual(work.next(1004).owner,first.owner);
 work.ensureGoals({},2000);assert.equal(work.snapshot().length,14);
});
test('agent performs model-selected research and saves task progress and delegation',async()=>{
 let calls=0;
 const request=async(url,options)=>url.endsWith('/api/tags')?{ok:true,json:async()=>({models:[{name:'test'}]})}:{ok:true,json:async()=>{
  const body=JSON.parse(options.body),context=JSON.parse(body.messages[1].content).context;
  assert.ok(context.assignedTask);assert.ok(context.objective);assert.deepEqual(context.conversation,[]);
  const output=++calls===1?{action:'market_evidence'}:{text:'The supplied price evidence is available; the funding question remains open.',reflection:'Price is not funding evidence.',changedMind:'No financing conclusion.',nextCheck:'Obtain financing evidence.',taskUpdate:{status:'ready_for_review',nextAction:'Lead review',blocker:''},assignments:[{owner:'Sana',objective:'Find a dated funding report',acceptance:'Report URL, date and relevant change',symbol:'NVDA'}]};return {message:{content:JSON.stringify(output)}};}};
 const runtime=require('../boardAgents').create({directory:directory(),model:'test',request});
 const result=await runtime.workOnce({research:{decisions:[{symbol:'NVDA',last:100,source:'https://example.com/price'}]},conversation:[{text:'Unrelated meeting'}]});
 assert.ok(result.taskId);assert.equal(result.tools[0].action,'market_evidence');
 const tasks=runtime.status().workQueue;assert.equal(tasks.find(t=>t.id===result.taskId).status,'ready_for_review');assert.ok(tasks.some(t=>t.assignedBy==='Bobby'&&t.objective==='Find a dated funding report'));
});
test('model selects its research asset and later receives only that asset evidence',async()=>{
 let calls=0;const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-select-'));
 const request=async(url,options)=>url.endsWith('/api/tags')?{ok:true,json:async()=>({models:[{name:'test'}]})}:{ok:true,json:async()=>{
  const body=JSON.parse(options.body),context=JSON.parse(body.messages[1].content).context;
  calls++;
  if(calls===1){assert.equal(body.format.properties.action.const,'select_case');return {message:{content:JSON.stringify({action:'select_case',symbol:'BTC-USD'})}};}
  assert.equal(context.caseFile.symbol,'BTC-USD');assert.deepEqual(context.research.decisions.map(d=>d.symbol),['BTC-USD']);assert.deepEqual(context.research.articles,[]);
  return {message:{content:JSON.stringify({text:'Bitcoin is the selected case; no equity evidence supports its thesis.',reflection:'Keep cases separate.',changedMind:'No change.',nextCheck:'Check Bitcoin trend.'})}};
 }};
 const runtime=require('../boardAgents').create({directory,model:'test',request});
 const result=await runtime.turn('Elon',{phase:{id:'research'},topic:'Select a case',research:{decisions:[{symbol:'NVDA',last:100},{symbol:'BTC-USD',last:60000}],articles:[{title:'Unrelated stock report'}]}});
 assert.equal(result.caseSymbol,'BTC-USD');assert.equal(result.tools[0].action,'select_case');
});
