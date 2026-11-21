'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
test('supervised model output is held in Owner-only ledger and not published to other agents',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-guard-stage5-'));
 const guard=require('../governance').init({directory});
 try{
  const token=JSON.parse(fs.readFileSync(path.join(directory,'owner','credentials.json'),'utf8')).ownerToken;
  guard.setPermission(token,'Ada',{tier:2,detained:false,reason:'Test supervision'});
  const {wrap}=require('../governedModel');
  const model=wrap('Ada','shared',async()=>Response.json({message:{content:JSON.stringify({answer_status:'answered',claims:[],explanation:'',payload:{text:'Hello'}})}}));
  const response=await model('http://127.0.0.1:11434/api/chat',{method:'POST',body:JSON.stringify({model:'fixture',stream:true,messages:[{role:'system',content:'You are Ada'},{role:'user',content:'Hello'}]})});
  assert.match(await response.text(),/awaiting review/i);
  const held=guard.ownerEvents(token).find(x=>x.kind==='model_output_held');
  assert.ok(held);assert.equal(guard.read(held.id,'Maya','shared'),null);
  assert.equal(guard.ownerEvents(token).filter(x=>x.kind==='model_output').length,0);
 }finally{guard.close();fs.rmSync(directory,{recursive:true,force:true});}
});
