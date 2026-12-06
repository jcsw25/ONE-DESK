'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs'), os=require('node:os');
const {openStore,appearance}=require('../institution/world/store');
const {createWishlist}=require('../institution/world/wishlist');
const {callBoard}=require('../institution/world/board-call');
const {createLife,meetingState,home}=require('../institution/world/life');
const {seats}=require('../institution/world/store');
const {journey,councilSeat,at}=require('../institution/world/movement');
const map=require('../public/world/map');
const {setImmediate:later}=require('node:timers/promises');
function fixture(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'od-world-studio-')),file=path.join(dir,'w.sqlite');
 const s=openStore(file);t.after(()=>{s.close();fs.rmSync(dir,{recursive:true,force:true});});
 s.profile('one',appearance);return {s,dir};
}
test('Wish board retains authentic replies, deduplicates requests and separates private request states',async t=>{
 const {s,dir}=fixture(t);let finish,calls=0;
 const board=createWishlist(s,{directory:dir,converse:async(name,prompt,files,emit,options)=>{
   calls++;assert.equal(name,'Chairman');assert.equal(options.safeResearchOnly,true);assert.match(options.storageDirectory,/wishlist-sessions$/);
   await new Promise(r=>finish=r);emit({type:'done',message:{status:'complete',id:'test-receipt',content:'A reading alcove\nA quiet spot to compare meeting notes.'}});
 }});
 const body={actor:'chairman',approval:'ASK ONE PUBLIC WORLD WISH',request:'wishlist-test-001'};
 assert.equal(board.list('two').items.length,0);
 const first=board.ask('one',body);assert.deepEqual(board.ask('one',body),first);assert.equal(calls,1);assert.equal(board.list('two').items.length,0);
 finish();await later();const post=board.list('two').items[0];assert.equal(post.title,'A reading alcove');assert.equal(post.receipt,'test-receipt');assert.equal(post.actor,'chairman');
 assert.throws(()=>board.ask('one',{...body,actor:'hale'}));assert.throws(()=>board.ask('one',{...body,actor:'dimon'}));
 const b2=createWishlist(s,{directory:dir,converse:async()=>{throw Error('Provider offline');}});
 b2.ask('one',{...body,actor:'rachel',request:'wishlist-test-002'});await later();
 assert.equal(b2.list('one').items.find(e=>e.actor==='rachel').state,'failed');assert.equal(b2.list('two').items.length,1);
});
test('An owner-authorized board call reserves one canonical meeting and keeps research mode',async t=>{
 const {s}=fixture(t);let active=null,calls=0,options;
 const committee={status:()=>({currentId:active,running:!!active,recent:[]}),run:async b=>{calls++;options=b;active='gd111-meeting';return {id:active};}};
 const body={topic:'Who buys office space?',request:'test-meeting-001',approval:'CONVENE ONE RESEARCH DEBATE'};
 const first=await callBoard(s,committee,'one',body);assert.equal(first.id,active);
 assert.deepEqual(await callBoard(s,committee,'one',body),first);assert.equal(calls,1);
 assert.deepEqual(options,{manual:true,debate:true,oneTimeOwner:true,researchBrief:body.topic});
 assert.throws(()=>callBoard(s,committee,'other',body));assert.throws(()=>callBoard(s,committee,'one',{...body,topic:'Changed question'}));
});
test('Board floor preserves author, reply order, stream state and genuine published remarks',()=>{
 const rec={id:'room',createdAt:1,participants:['Chairman','Rachel','Dimon'],turns:[{name:'Dimon',order:3,status:'running',draftText:'A provisional view'},{name:'Rachel',order:2,status:'complete',text:'FLOOR: The second point.',messageId:'r2',replyTo:'Chairman'},{name:'Chairman',order:1,status:'complete',text:'FLOOR: My first point.',messageId:'r1'}]};
 const m=meetingState({status:()=>({currentId:'room',running:true}),get:()=>rec});
 assert.deepEqual(m.remarks.map(v=>[v.actor,v.text]),[['chairman','My first point.'],['rachel','The second point.']]);assert.equal(m.remarks[1].replyTo,'Bobby');assert.equal(m.draft.by,'G-Dragon');
});
test('All eight routes finish at distinct, reachable seats in the glass meeting room',()=>{
 const ids=['chairman','isabel','lucas','ethan','axiom','victor','rachel','dimon'];
 const targets=ids.map(id=>councilSeat(id,ids));
 assert.equal(new Set(targets.map(p=>p.x+','+p.y)).size,8);
 ids.forEach((id,i)=>{const start=home(seats.find(a=>a.id===id)),end=targets[i];const course=journey(start,end);
  assert.equal(map.blocked('hq',end.x,end.y),false);assert.deepEqual(at(course,1e6),{...end,done:true});});
});
test('A wishlist-only local mandate publishes independently and consumes its one authorized decision',async t=>{
 const {s}=fixture(t);let calls=0;
 const life=createLife(s,{committee:{status:()=>({}),get:()=>null},paper:{overview:()=>({trades:[]})},decide:async(model,prompt)=>{
  calls++;assert.deepEqual(JSON.parse(prompt).allowedActions,['wish','hold']);return {model,reported:true,tokens:10,choice:{kind:'wish',title:'Desk task lights',detail:'Add task lights so analysts can read after dusk.',reason:'The research benches could use better lighting.'}};
 }});
 life.config({mode:'wishlist',actor:'isabel',model:'offline-test',enabled:true,calls:1,minutes:5});await Promise.all([life.tick(),life.tick()]);await life.tick();
 assert.equal(calls,1);assert.equal(s.one('SELECT actor,provider FROM world_wishes').actor,'isabel');assert.equal(life.mandate().remaining,0);assert.deepEqual(life.environment(),{});
});

