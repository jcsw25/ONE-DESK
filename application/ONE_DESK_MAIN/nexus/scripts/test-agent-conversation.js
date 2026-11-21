'use strict';
// Runs actual local Ollama through the same private-chat + governance wrapper
// as the browser, but keeps diagnostic conversations in disposable private files.
// No trading or provider cost; no production conversation history modified.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {probe}=require('../ollamaHealth');
async function main(){
 const state=await probe({inference:true,timeoutMs:90000});
 console.log('Ollama: '+state.status+' | model: '+state.model);
 if(state.status!=='ready')throw Error(state.detail+'. Use SET_AGENT_MODEL.bat or start Ollama before retrying.');
 const work=fs.mkdtempSync(path.join(os.tmpdir(),'luna-agent-smoke-'));
 let guard;
 try{
  guard=require('../governance').init({directory:path.join(work,'signed-ledger'),ownerDirectory:path.join(work,'owner')});
  const chat=require('../privateChat').create({directory:path.join(work,'chats')});
  const output=[];
  console.log('Running the ACTUAL governed private-chat pipeline for Dalio. May take a few minutes.');
  await chat.send('Dalio','Hello, I am testing Luna Desk. Could we talk naturally about investment research, and can you tell me one thing you would need before assessing a macro thesis?',event=>{
   if(event.type==='delta')output.push(event.text);
   if(event.type==='error')console.log('Error: '+event.error);
  });
  const reply=output.join('').trim();
  if(!reply||reply.includes('Unavailable: this reply failed')||reply.includes('under supervision'))throw Error('Agent did not produce a usable response: '+reply.slice(0,220));
  console.log('DALIO RESPONSE (real model output, not canned):\n'+reply+'\n');
  console.log('PASS: one real governed chat turn completed and produced stored text.');
  console.log('This proves connectivity and a single turn, NOT quantitative ability or 14-agent autonomy.');
 }finally{
  if(guard)try{guard.close();}catch{}
  fs.rmSync(work,{recursive:true,force:true});
 }
}
main().catch(e=>{console.error('FAIL: '+e.message);process.exitCode=1;});
