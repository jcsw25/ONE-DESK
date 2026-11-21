'use strict';
const fs=require('fs'),os=require('os'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
 const state=await fetch('http://127.0.0.1:3020/api/meetings').then(r=>r.json()),profiles=await fetch('http://127.0.0.1:3020/api/meetings/profiles').then(r=>r.json());
 const research=require('../privateResearch').create({getState:()=>state,getProfile:name=>profiles.find(p=>p.name===name)?.agent});
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-forum-live-'));const forum=require('../forum').create({directory,research});forum.setEnabled(false);
 let updates=0;forum.subscribe(()=>updates++);
 forum.post('main','Maya and Dex, discuss one concrete way to prevent stale quotes from being mistaken for executable prices. Maya, propose a check; Dex, challenge it from an execution perspective. This is a mechanics discussion, not a request for live prices or a new project.','Maya');
 await forum.tick();forum.post('main','Dex, reply directly to Maya’s proposed check above. What does it miss?','Dex');await forum.tick();
 const messages=forum.snapshot().threads[0].messages;assert.ok(messages.some(m=>m.speaker==='Maya'));assert.ok(messages.some(m=>m.speaker==='Dex'));
 const reopened=require('../forum').create({directory,research});assert.equal(reopened.snapshot().threads[0].messages.length,messages.length);
 console.log(JSON.stringify({updates,directory,messages:messages.map(({speaker,to,text})=>({speaker,to,text})),savedAfterReopen:messages.length},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
