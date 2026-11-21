'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {generate}=require('../pipelineBrief');
test('brief copies selected source titles, attributes commentary and repairs invalid indexes once',async()=>{
 let calls=0;const records=[{id:'data-fixture',kind:'rss',summaryInput:[{title:'Actual supplied headline',publishedAt:1}]}];
 const result=await generate(records,{model:'fixture',request:async()=>Response.json({message:{content:JSON.stringify({items:[{selection:++calls===1?'0:99':'0:0',comment:'Check the primary announcement.'}]})}})});
 assert.equal(calls,2);assert.match(result.text,/Actual supplied headline/);assert.match(result.text,/Model interpretation:/);assert.deepEqual(result.sourceIds,['data-fixture']);
});
test('invalid brief remains unavailable after one repair',async()=>{
 let calls=0;await assert.rejects(generate([{id:'data-fixture',kind:'rss',summaryInput:[{title:'Actual headline'}]}],{model:'fixture',request:async()=>{calls++;return Response.json({message:{content:'{"items":[]}'}});}}),/No usable/);assert.equal(calls,2);
});
