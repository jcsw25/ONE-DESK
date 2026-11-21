'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const groups=require('../messengerGroups');
test('custom-group specialists receive previous observed replies, not parallel independent snapshots',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'luna-v3-group-'));const prompts=[];try{
  const g=groups.create({directory:dir,timerEnabled:false,allowDispatch:()=>true,evidenceService:{gather:async()=>({required:false,status:'not-needed',items:[],errors:[]})},execute:async(name,prompt,files,emit,options)=>{
   prompts.push({name,prompt});assert.equal(options.safeResearchOnly,true);emit({type:'done',message:{status:'complete',content:'ACTUAL '+name+' conclusion: verify data first.'}});
  }});
  const item=g.add({title:'Quant Debate',agents:['Rachel','Meridian','Sigma']});g.send(item.id,{body:'Assess the evidence for Bitcoin volatility prediction.'});
  await g.tick();await g.tick();await g.tick();
  assert.deepEqual(prompts.map(x=>x.name),['Rachel','Meridian','Sigma']);
  assert.match(prompts[1].prompt,/ACTUAL Rachel conclusion/);
  assert.match(prompts[2].prompt,/ACTUAL Meridian conclusion/);
  assert.equal(g.view(item.id).messages.length,4);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
