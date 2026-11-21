'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {create}=require('../socialHub');
process.env.LUNA_HERMES_PROBE='1'; // Stubbed responder; this test never calls a real gateway.
const pub=path.join(__dirname,'../public');
const mk=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-profile42-'));
const payload=JSON.stringify({tagline:'Systematic research, thoughtful dissent',bio:'I connect evidence across sectors and test investment narratives against data and alternative explanations.',interests:['Jazz harmony','Probability puzzles','Modern architecture'],offDesk:'My fictional AI-persona interests include musical structure and unusual urban designs; these are preferences, not lived experiences.',collaboration:'Share your assumptions first. I will look for counterexamples and evidence gaps.'});
test('social profiles are separate from private Messenger and have direct chat links',()=>{
 const html=fs.readFileSync(path.join(pub,'profile.html'),'utf8'),js=fs.readFileSync(path.join(pub,'profile.js'),'utf8'),msg=fs.readFileSync(path.join(pub,'messaging.js'),'utf8');
 assert.match(html,/id="chatButton"/);assert.match(html,/id="profileFeed"/);assert.match(html,/id="generateProfile"/);assert.match(js,/\/messaging\.html\?agent=/);assert.match(msg,/\/profile\.html\?agent=/);
 assert.match(fs.readFileSync(path.join(pub,'community-studio.js'),'utf8'),/\/profile\.html\?agent=/);
});
test('AI agent profile is published only after actual completed Hermes response, persists across restarts',async()=>{
 const dir=mk(),calls=[];
 try{
 const s=create({directory:dir,timerEnabled:false,respond:async(name,prompt,_files,onEvent)=>{calls.push({name,prompt});const result=prompt.includes('MANDATORY FIRST PUBLIC INTRODUCTION POST')?'I am Rachel. I focus on research quality and careful evaluation. I enjoy fictional AI preferences such as harmonic music and logic puzzles.':payload;onEvent({type:'done',message:{status:'complete',content:result}});}});
 assert.deepEqual(s.publicState().profiles,{});assert.equal(s.queueProfile('Rachel').queued,1);
 await s.tick();assert.equal(s.publicState().queues.filter(x=>x.kind==='intro').length,1);assert.equal(Object.keys(s.publicState().profiles).length,0);
 await s.tick();assert.equal(s.publicState().introDone.Rachel!=null,true);assert.equal(Object.keys(s.publicState().profiles).length,0);
 await s.tick();const profile=s.publicState().profiles.Rachel;assert.equal(profile.modelOrigin,'hermes-observed');assert.equal(profile.interests.length,3);assert.match(profile.bio,/evidence/);
 assert.equal(calls.length,2);const restored=create({directory:dir,timerEnabled:false});assert.equal(restored.publicState().profiles.Rachel.tagline,profile.tagline);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('failed profile model response does not publish profile',async()=>{
 const dir=mk();try{const s=create({directory:dir,timerEnabled:false,respond:async(_n,prompt,_f,onEvent)=>onEvent({type:'done',message:{status:'complete',content:prompt.includes('MANDATORY FIRST')?'Hi, I am Rachel':'not json'}})});s.queueProfile('Rachel');await s.tick();await s.tick();await s.tick();assert.equal(s.publicState().profiles.Rachel,undefined);assert.equal(s.publicState().counts.failed,1);}
 finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('human reposts keep original attribution; agent repost requires model receipt',async()=>{
 const dir=mk();try{const s=create({directory:dir,timerEnabled:false,respond:async(_n,prompt,_f,onEvent)=>onEvent({type:'done',message:{status:'complete',content:prompt.includes('MANDATORY FIRST')?'I am Rachel. Here is a brief introduction.':'Great perspective. What stands out is the importance of checking assumptions across different sources.'}})});
 const post=s.post({title:'Interesting book on probability',body:'Sharing an interesting question about uncertainty and art.',category:'off-topic'});const share=s.repost({postId:post.id,commentary:'This is worth discussing.'});assert.equal(share.sharedFrom,post.id);assert.equal(share.sharedAuthor,'Human');assert.throws(()=>s.repost({postId:share.id}),/original/i);
 assert.equal(s.followAgent('Rachel').following,true);assert.equal(s.queueRepost(post.id,'Rachel').queued,1);await s.tick();await s.tick();await s.tick();const rep=s.publicState().posts.find(x=>x.author==='Rachel'&&x.sharedFrom===post.id);assert.equal(rep.sharedAuthor,'Human');assert.match(rep.body,/Great perspective/);assert.equal(rep.modelOrigin,undefined);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('isolated Hale cannot publish, receive public profile jobs or be followed',()=>{const dir=mk();try{const s=create({directory:dir,timerEnabled:false});assert.throws(()=>s.queueProfile('Hale'),/isolated/);assert.throws(()=>s.followAgent('Hale'),/isolated/);assert.throws(()=>s.queueRepost('none','Hale'),/isolated/);assert.equal(s.publicState().agents.some(x=>x.name==='Hale'),false);}
 finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('bulk profile queue is explicit, capped to eligible agents, and deduplicated',()=>{const dir=mk();try{const s=create({directory:dir,timerEnabled:false});const r=s.queueMissingProfiles();assert.equal(r.queued,28);assert.equal(s.publicState().queues.filter(x=>x.kind==='profile').length,28);assert.equal(s.queueMissingProfiles().queued,0);assert.equal(s.publicState().queues.some(x=>x.agent==='Hale'),false);}finally{fs.rmSync(dir,{recursive:true,force:true});}});
test('post reactions and followed author state are saved; user actions cannot impersonate agents',()=>{const dir=mk();try{const s=create({directory:dir,timerEnabled:false});const p=s.post({title:'Ideas about art and maths',body:'A thought about symmetry and probability',category:'ideas'});assert.equal(s.followAgent('Rachel').following,true);assert.equal(s.react({targetId:p.id,value:'❤️'}).reactions.Human,'❤️');assert.throws(()=>s.post({title:'Fake agent content',body:'I am Rachel'},'Hale'),/isolated/);const again=create({directory:dir,timerEnabled:false}).publicState();assert.deepEqual(again.followingAgents,['Rachel']);assert.equal(again.reactions[p.id].Human,'❤️');}finally{fs.rmSync(dir,{recursive:true,force:true});}});
