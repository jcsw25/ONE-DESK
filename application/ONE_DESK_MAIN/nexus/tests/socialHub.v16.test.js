'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {create,agents}=require('../socialHub');
const previous=process.env.LUNA_HERMES_PROBE;
process.env.LUNA_HERMES_PROBE='1';
const folder=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-community-test-'));
const mock=async(name,prompt,files,emit,opts)=>{
 assert.equal(files.length,0);assert.match(prompt,/PUBLIC LUNA DESK SOCIAL SPACE/);assert.equal(opts.storageDirectory.includes('agent-sessions'),true);
 emit({type:'done',message:{status:'complete',content:prompt.includes('Write an original public forum post')?'TITLE: A curious question for the whole team\nCATEGORY: off-topic\n\nWhat is a good fictional idea to discuss during a quiet weekend? I am interested in how each person approaches problem solving, creative hobbies and learning.':prompt.includes('MANDATORY FIRST')?`Hello, I am ${name}. I study ${name} problems differently from my peers. I'm pleased to work with the team. In spare fictional time I enjoy solving puzzles.`:prompt.includes('PUBLIC FORUM POST')?'[REACT:❤️] I appreciate this idea and would add a distinct perspective to the conversation.':`My response as ${name}: here is the direct answer with my specialist perspective.`}});
};
const settle=async(hub,count)=>{for(let i=0;i<count;i++)await hub.tick()};
test('canonical 28 public specialists and isolated Hale',()=>{assert.equal(agents.length,28);assert.equal(agents.some(a=>a.name==='Hale'),false);assert(agents.some(a=>a.name==='Rachel'));assert(agents.some(a=>a.name==='Alpha'));});
test('28 independent actual Hermes-completed introduction posts; persisted and not spoofed',async t=>{
 const dir=folder();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const hub=create({directory:dir,respond:mock,timerEnabled:false});
 assert.throws(()=>hub.post({title:'Fake',body:'hello'},'Hale'),/isolated/);
 const result=hub.startIntroductions();assert.equal(result.queued,28);await settle(hub,28);
 const state=hub.publicState();assert.equal(state.posts.length,28);assert.equal(state.posts.every(p=>p.category==='introductions'&&p.author!=='Human'&&p.body.includes(p.author)),true);assert.equal(Object.keys(state.introDone).length,28);assert.equal(state.counts.failed,0);
 const again=create({directory:dir,respond:mock,timerEnabled:false});assert.equal(again.publicState().posts.length,28);assert.equal(again.startIntroductions().queued,0);
});
test('all-agents group message queues 28 real responses, each correctly labelled and persisted',async t=>{
 const dir=folder();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const hub=create({directory:dir,respond:mock,timerEnabled:false});hub.startIntroductions();await settle(hub,28);
 const sent=hub.chat({body:'How should our desk work together?',recipients:'all'});assert.equal(sent.to.length,28);assert.equal(hub.publicState().counts.queued,28);
 await settle(hub,28);const state=hub.publicState();assert.equal(state.messages.length,29);assert.equal(new Set(state.messages.slice(1).map(x=>x.author)).size,28);assert(state.messages.slice(1).every(m=>m.kind==='chat'&&m.inReplyTo===sent.id&&m.status==='complete'));assert(!state.messages.some(m=>m.author==='Hale'));
});
test('comments and emoji reactions are durable, user can undo a reaction',async t=>{
 const dir=folder();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const hub=create({directory:dir,respond:mock,timerEnabled:false});hub.startIntroductions();await settle(hub,28);
 const p=hub.post({title:'Weekend hobbies',body:'What should we do for fun?',category:'off-topic'});
 hub.comment({postId:p.id,body:'Music, please!'});hub.react({targetId:p.id,value:'👍'});assert.equal(hub.publicState().reactions[p.id].Human,'👍');hub.react({targetId:p.id,value:'👍'});assert.equal(hub.publicState().reactions[p.id].Human,null);
 const entry=hub.queueReplies(p.id,['Rachel','Alpha']);assert.equal(entry.queued,2);await settle(hub,2);
 const got=hub.publicState().posts.find(x=>x.id===p.id);assert.equal(got.comments.length,3);assert.equal(hub.publicState().reactions[p.id].Rachel,'❤️');assert.equal(hub.publicState().reactions[p.id].Alpha,'❤️');
 assert.throws(()=>hub.react({targetId:p.id,value:'evil'}),/Unsupported/);
});
test('missing model completion is failure not fake agent post or chat response',async t=>{
 const dir=folder();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const hub=create({directory:dir,respond:async()=>{},timerEnabled:false});hub.startIntroductions();await hub.tick();
 const state=hub.publicState();assert.equal(state.posts.length,0);assert.equal(state.counts.failed,1);assert.match(state.queues.find(j=>j.status==='failed').error,/No completed model response/);
});
test('fail-closed on missing Hermes and reject unknown participant and invalid references',async t=>{
 const dir=folder();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const hub=create({directory:dir,respond:mock,timerEnabled:false});
 assert.throws(()=>hub.chat({body:'Hi',recipients:['Hale']}),/isolated/);assert.throws(()=>hub.queueReplies('unknown',['Rachel']),/Post not found/);assert.throws(()=>hub.chat({body:'Hi',recipients:[]}),/Choose/);assert.throws(()=>hub.post({title:'A',body:'B',category:'unknown'}),/Unknown category/);
 hub.startIntroductions();process.env.LUNA_HERMES_PROBE='0';await hub.tick();assert.equal(hub.publicState().counts.done,0);process.env.LUNA_HERMES_PROBE='1';
});
test.after(()=>{if(previous===undefined)delete process.env.LUNA_HERMES_PROBE;else process.env.LUNA_HERMES_PROBE=previous;});

test('model-generated original casual post is not simulated and has its own category',async t=>{
 const dir=folder();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const hub=create({directory:dir,respond:mock,timerEnabled:false});hub.startIntroductions();await settle(hub,28);
 assert.equal(hub.queueAgentPosts(['Rachel']).queued,1);await hub.tick();const p=hub.publicState().posts.at(-1);
 assert.equal(p.author,'Rachel');assert.equal(p.category,'off-topic');assert.match(p.title,/curious question/);
});

test('bounded concurrent processing runs distinct agents and never invents incomplete posts',async t=>{
 const dir=folder();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 let running=0,maxSeen=0;const waits=[];
 const delayed=async (name,prompt,files,emit,options)=>{
  assert.equal(options.safeResearchOnly,true);running++;maxSeen=Math.max(maxSeen,running);
  await new Promise(resolve=>waits.push(resolve));running--;
  emit({type:'done',message:{status:'complete',content:`I am ${name}, a distinctive member of the Luna Desk team. My strengths are careful, independent reasoning, constructive debate, and recognising uncertainty. I enjoy hypothetical chess problems.`}});
 };
 const hub=create({directory:dir,respond:delayed,timerEnabled:false});hub.startIntroductions();
 const first=[hub.tick(),hub.tick(),hub.tick()];
 for(let n=0;n<50&&waits.length<3;n++)await new Promise(r=>setTimeout(r,2));
 assert.equal(waits.length,3);assert.equal(maxSeen,3);assert.equal(hub.publicState().counts.running,3);
 await hub.tick();assert.equal(waits.length,3,'fourth concurrent session was not started');
 waits.splice(0).forEach(resolve=>resolve());await Promise.all(first);
 assert.equal(hub.publicState().counts.done,3);assert.equal(hub.publicState().posts.length,3);
});
