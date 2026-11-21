'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
test('all agents skip research for greetings, while mixed questions remain research-capable',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'solar-greeting-'));
 try{
  const chat=require('../privateChat').create({directory:dir,research:{context(){throw Error('Greeting must not load assigned tasks');},run(){throw Error('Greeting must not research');}},request:async(_,options)=>{const body=JSON.parse(options.body);assert.equal(body.stream,true);assert.ok(!JSON.stringify(body).includes('FEDFUNDS'));return new Response(JSON.stringify({message:{content:'Hello! Nice to meet you.'}})+'\n{"done":true}\n');}});
  for(const agent of require('../boardProfiles'))await chat.send(agent.name,'Hey '+agent.name+', nice to meet you.',()=>{});
  assert.equal(require('../chatIntent').social('Hi Leo, what is TSLA doing?'),false);
  assert.equal(require('../chatIntent').social('Did Rhea tell you anything?'),false);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('guard keeps the human message last and does not inject tasks/history or demand citations for greetings',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'solar-routing-')),guard=require('../governance').init({directory:dir});
 try{
  guard.append('task','Leo','shared',{task:{id:'irrelevant',owner:'Leo',objective:'FEDFUNDS SOL-USD research'}});
  const request=require('../governedModel').wrap('Leo','private:Leo',async(_,options)=>{
   const body=JSON.parse(options.body);assert.match(body.messages.at(-1).content,/Hey Leo, nice to meet you/);assert.ok(!JSON.stringify(body).includes('FEDFUNDS'));
   return Response.json({message:{content:JSON.stringify({answer_status:'answered',claims:[],explanation:'',payload:{text:'Hello! Nice to meet you too.'}})}});
  },{humanMessage:'Hey Leo, nice to meet you.'});
  const result=await request('http://127.0.0.1:11434/api/chat',{body:JSON.stringify({model:'fixture',stream:true,messages:[{role:'user',content:'Hey Leo, nice to meet you.'}]})});
  const text=await result.text();assert.match(text,/Nice to meet/);assert.ok(!text.includes('UNVERIFIED'));
 }finally{guard.close();fs.rmSync(dir,{recursive:true,force:true});}
});
