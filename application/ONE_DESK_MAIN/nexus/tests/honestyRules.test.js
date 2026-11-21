'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('fs'),os=require('os'),path=require('path');
const profiles=require('../boardProfiles'),{block}=require('../honestyRules');

test('all 14 meeting agents get interim honesty rules including safe uncertainty',()=>{
 assert.equal(profiles.length,14);
 for(const profile of profiles){
  const prompt=require('../boardPrompt').prompt(profile,{});
  assert.ok(prompt.startsWith(block()));
  assert.match(prompt,/You currently cannot check past conversations/);
  assert.match(prompt,/Self-reported errors are safe/);
 }
});

test('all 14 private agents can retrieve their own persisted IDs, without another agent history',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-honesty-'));
 try{
  for(const profile of profiles)fs.writeFileSync(path.join(directory,profile.name+'.json'),JSON.stringify([{id:profile.name+'-record',role:'user',content:profile.name+' private CopperLantern marker',at:1}]));
  for(const profile of profiles){
   let planned=false,answered=false;
   const chat=require('../privateChat').create({directory,research:{context:()=>({ownTasks:[]})},request:async(_,options)=>{
    const body=JSON.parse(options.body),system=body.messages[0].content;
    assert.ok(system.startsWith(block('private')));
    if(!body.stream){planned=true;return Response.json({message:{content:JSON.stringify({requests:[{tool:'recall_private',argument:'CopperLantern'}]})}});}
    answered=true;
    assert.ok(system.includes(profile.name+'-record'));
    for(const other of profiles.filter(p=>p.name!==profile.name))assert.ok(!system.includes(other.name+'-record'));
    return new Response(JSON.stringify({message:{content:'Record retrieved.'}})+'\n'+JSON.stringify({done:true})+'\n');
   }});
   await chat.send(profile.name,'Recall CopperLantern',()=>{});
   assert.ok(planned&&answered);
  }
 }finally{fs.rmSync(directory,{recursive:true,force:true});}
});

test('private mode without tools uses interim rules, never promises lookup',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-honesty-'));
 try{
  const chat=require('../privateChat').create({directory,request:async(_,options)=>{
   assert.ok(JSON.parse(options.body).messages[0].content.startsWith(block()));
   return new Response(JSON.stringify({message:{content:'No record.'}})+'\n'+JSON.stringify({done:true})+'\n');
  }});
  await chat.send('Dalio','Did Rhea tell you anything?',()=>{});
 }finally{fs.rmSync(directory,{recursive:true,force:true});}
});

test('every model prompt entry point is covered, including planners and inactive compatibility provider',()=>{
 for(const file of ['privateChat.js','forumReply.js','forum.js','caseWorkflow.js']){
  const source=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
  const promptSource=source.replace("role:'system',content:'Reply unavailable:","role:'stored_error',content:'Reply unavailable:");
  const prompts=promptSource.match(/role:'system',content:/g)||[];
  const protectedPrompts=source.match(/role:'system',content:require\('\.\/honestyRules'\)\.block\(/g)||[];
  assert.ok(prompts.length>0,file);assert.equal(prompts.length,protectedPrompts.length,file);
 }
 assert.match(fs.readFileSync(path.join(__dirname,'../collaboration/model.js'),'utf8'),/content:require\('\.\.\/honestyRules'\)\.block\(\)\+POLICY/);
});
