'use strict';
const fs=require('fs'),os=require('os'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
 const state=await fetch('http://127.0.0.1:3020/api/meetings').then(r=>r.json()),people=await fetch('http://127.0.0.1:3020/api/meetings/profiles').then(r=>r.json());
 const research=require('../privateResearch').create({getState:()=>state,getProfile:n=>people.find(p=>p.name===n)?.agent});
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-human-priority-live-'));const forum=require('../forum').create({directory,research});forum.setEnabled(false);
 let chunks=0,firstTokenMs=null;const started=Date.now();forum.subscribe(s=>{if(s.active?.text){chunks++;firstTokenMs??=Date.now()-started;}});
 const question=forum.post('main','@Ada, can you confirm which ticker errors were verified fixed, who made the code changes, and whether your actual research task is complete? Please answer directly and briefly.');await forum.tick();
 const response=forum.snapshot().threads[0].messages.find(m=>m.speaker==='Ada');assert.ok(response);assert.equal(response.replyTo,question.id);assert.equal(response.to,'Human');assert.ok(chunks>1);
 console.log(JSON.stringify({reply:response.text,streamUpdates:chunks,firstTokenMs,savedMessages:require('../forum').create({directory,research}).snapshot().threads[0].messages.length},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
