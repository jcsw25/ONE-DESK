'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {create}=require('../privateChat');
const directory=()=>fs.mkdtempSync(path.join(os.tmpdir(),'solar-private-test-'));
function stream(content){return new Response(JSON.stringify({message:{content}})+'\n'+JSON.stringify({done:true})+'\n');}
test('private histories persist and never enter another agent prompt; real streamed deltas',async()=>{
 const dir=directory(),prompts=[];
 const request=async(_,options)=>{prompts.push(JSON.parse(options.body));return stream('A direct reply.');};
 const chat=create({directory:dir,model:'fixture',request}),events=[];
 await chat.send('Maya','Private marker ALPHA',e=>events.push(e));
 const restarted=create({directory:dir,model:'fixture',request});
 assert.equal(restarted.history('Maya').length,2);assert.equal(restarted.history('Dex').length,0);
 await restarted.send('Dex','Hello',()=>{});
 assert.ok(!JSON.stringify(prompts[1]).includes('ALPHA'));assert.equal(prompts[0].stream,true);
 assert.equal(events.find(e=>e.type==='delta').text,'A direct reply.');assert.equal(events.at(-1).type,'done');
 await restarted.send('Maya','Remember?',()=>{});assert.ok(JSON.stringify(prompts[2]).includes('ALPHA'));
 assert.deepEqual(fs.readdirSync(dir).sort(),['Dex.json','Maya.json']);
});
test('unknown agent and blank message rejected; model failures are saved as errors without fake replies',async()=>{
 const chat=create({directory:directory(),request:async()=>{throw Error('offline');}});
 await assert.rejects(chat.send('../Bobby','hello',()=>{}),/Unknown agent/);
 await assert.rejects(chat.send('Bobby',' ',()=>{}),/Message must/);
 await assert.rejects(chat.send('Bobby','Hello',()=>{}),/offline/);
 assert.equal(chat.history('Bobby').filter(m=>m.role==='assistant').length,0);
 assert.equal(chat.history('Bobby').at(-1).status,'error');
});
test('incomplete output is marked interrupted and excluded from future context',async()=>{
 let calls=0;const chat=create({directory:directory(),request:async(_,options)=>{
  if(++calls===1)return new Response(JSON.stringify({message:{content:'partial secret'}})+'\n');
  assert.ok(!options.body.includes('partial secret'));return stream('Recovered');
 }});
 await assert.rejects(chat.send('Sana','Hello',()=>{}),/complete reply/);
 assert.equal(chat.history('Sana')[1].status,'interrupted');await chat.send('Sana','Try again',()=>{});
});
