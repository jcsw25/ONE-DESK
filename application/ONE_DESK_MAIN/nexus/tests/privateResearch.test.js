'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {create}=require('../privateResearch');
test('context comes from current owning agent runtime and task details update live',async()=>{
 const task={id:'task-1',owner:'Maya',objective:'Analyse Bitcoin daily candles',status:'blocked',blocker:'Missing candles'};
 const research=create({getState:()=>({agents:{workQueue:[task]},current:{topic:'Bitcoin'},quant:{}}),getProfile:name=>({status:'working',memory:[{text:name+' public research',at:123}]})});
 assert.equal(research.context('Maya').ownTasks[0].blocker,'Missing candles');assert.equal(research.context('Dex').ownTasks.length,0);
 task.status='ready_for_review';assert.equal((await research.run('Maya',{tool:'task_detail',argument:'task-1'})).task.status,'ready_for_review');
 assert.match(research.context('Maya').project.execution,/trading OFF/);
 await assert.rejects(research.run('Maya',{tool:'read_file',argument:'.env'}),/Unknown/);
});
test('tool selection executes real adapter and supplies evidence to streamed answer, persisting sources',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'private-research-test-'));let calls=0;
 const chat=require('../privateChat').create({directory,research:{context:()=>({project:'Luna Desk',ownTasks:[{id:'m1'}]}),run:async(name,call)=>{assert.equal(name,'Maya');assert.equal(call.tool,'quote');return {price:100,at:123,source:'https://example.com',fresh:false};}},request:async(_,opts)=>{
  const body=JSON.parse(opts.body);if(++calls===1)return Response.json({message:{content:JSON.stringify({requests:[{tool:'quote',argument:'BTC-USD'}]})}});
  assert.match(body.messages[0].content,/m1/);assert.match(body.messages[0].content,/"fresh":false/);
  return new Response(JSON.stringify({message:{content:'The quote is stale.'}})+'\n'+JSON.stringify({done:true})+'\n');
 }});const events=[];await chat.send('Maya','Check Bitcoin',e=>events.push(e));assert.equal(events.filter(e=>e.type==='research').length,1);assert.equal(chat.history('Maya')[0].research[0].result.price,100);assert.equal(chat.history('Dex').length,0);
});
test('external quote failures remain explicit blockers in answer context',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'private-blocked-test-'));let calls=0;
 const chat=require('../privateChat').create({directory,research:{context:()=>({}),run:async()=>{throw Error('Feed offline');}},request:async(_,opts)=>{
  if(++calls===1)return Response.json({message:{content:'{"requests":[{"tool":"quote","argument":"NVDA"}]}'}});
  assert.match(JSON.parse(opts.body).messages[0].content,/Feed offline/);return new Response('{"message":{"content":"Feed unavailable."}}\n{"done":true}\n');
 }});await chat.send('Elon','Check NVDA',()=>{});assert.equal(chat.history('Elon')[0].research[0].result.blocked,true);
});
