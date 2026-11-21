'use strict';
const fs=require('fs'),os=require('os'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
 const state=await fetch('http://127.0.0.1:3020/api/meetings').then(r=>r.json());
 const profiles=await fetch('http://127.0.0.1:3020/api/meetings/profiles').then(r=>r.json());
 const research=require('../privateResearch').create({getState:()=>state,getProfile:name=>profiles.find(p=>p.name===name)?.agent});
 const chat=require('../privateChat').create({directory:fs.mkdtempSync(path.join(os.tmpdir(),'solar-context-live-')),research});
 for(const message of ['What is this project for, and what task are you currently assigned? Use your actual supplied work context.','Fetch the latest BTC-USD quote and search today’s Bitcoin news. Explain whether the quote is fresh and cite the sources.']){
  let answer='',deltas=0;const actions=[];await chat.send('Maya',message,e=>{if(e.type==='delta'){answer+=e.text;deltas++;}if(e.type==='research')actions.push(e.action);});
  assert.ok(deltas>1);console.log(JSON.stringify({message,answer,deltas,actions:actions.map(a=>({tool:a.tool,argument:a.argument,blocked:a.result?.blocked,fresh:a.result?.fresh,articleCount:a.result?.articles?.length}))},null,2));
  if(message.startsWith('Fetch'))assert.ok(actions.some(a=>a.tool==='quote')&&actions.some(a=>a.tool==='search_news'),'Model must actually request quote and news tools');
 }
 assert.equal(chat.history('Dex').length,0);
})().catch(e=>{console.error(e);process.exitCode=1;});
