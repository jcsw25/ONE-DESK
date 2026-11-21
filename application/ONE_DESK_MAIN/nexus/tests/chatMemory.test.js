'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {context,recall}=require('../chatMemory');
test('older relevant private messages survive beyond the recent context window',()=>{
 const messages=[{id:'old',role:'user',at:1,content:'My research project codename is Copper Lantern.'},...Array.from({length:40},(_,i)=>({id:String(i),role:'assistant',content:'Unrelated daily market commentary. '.repeat(100)})),{role:'user',content:'What was my research project codename?'}];
 const found=context(messages,'What was my research project codename?');assert.equal(found.older[0].id,'old');assert.match(found.older[0].content,/Copper Lantern/);assert.ok(JSON.stringify(found.recent).length<12000);
 assert.equal(recall([{role:'assistant',status:'interrupted',content:'Copper Lantern'}],'Copper').length,0);
});
test('all fourteen agents retain separate histories across runtime restarts',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-all-memory-'));const request=async()=>new Response('{"message":{"content":"Recorded response"}}\n{"done":true}\n');
 const {create}=require('../privateChat'),chat=create({directory,request});
 for(const p of require('../boardProfiles'))await chat.send(p.name,'Private marker '+p.name,()=>{});
 const restarted=create({directory,request});for(const p of require('../boardProfiles')){const history=restarted.history(p.name);assert.equal(history.length,2);assert.equal(history[0].content,'Private marker '+p.name);}
});
