'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {openStore,seats,appearance}=require('../institution/world/store'),{eligible,visible}=require('../institution/world/perception'),{createAgency}=require('../institution/world/agency'),{createActivities}=require('../institution/world/social-activity');
function fixture(t){
 let now=1800000000000;const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gd14-')),s=openStore(path.join(dir,'world.sqlite'),{now:()=>now});
 t.after(()=>{s.close();fs.rmSync(dir,{recursive:true,force:true});});s.profile('owner',appearance);
 const agency=createAgency(s,()=>seats.map((a,i)=>({...a,room:a.id==='hale'?'tower':'hq',x:60+i*8,y:201})));agency.presence('owner');
 const act=(id,action,target)=>agency.act('owner',id,crypto.randomUUID(),{action,target},false,{epoch:agency.settings().epoch});
 return {s,agency,act,advance:ms=>now+=ms};
}
test('all 28 identities share actor-scoped observations, privacy and authoritative actions',t=>{
 const {agency,act}=fixture(t);assert.equal(eligible.size,28);
 for(const id of eligible.keys()){const o=agency.observe('owner',id);assert.equal(o.actor,id);assert.equal(o.schemaVersion,2);assert.ok(!JSON.stringify(o).includes('"hale"'));assert.ok(act(id,'stop').id);}
 assert.throws(()=>act('hale','stop'));assert.equal(visible({room:'hq',x:240,y:133},{room:'hq',x:290,y:133},150),false);
});
test('direct commands cross doors, verify seating, release on stand and reject stale grants',t=>{
 const {agency,act,advance}=fixture(t);act('dimon','sit','cafe-west-seat-1');assert.throws(()=>act('chloe','sit','cafe-west-seat-1'),/occupied/);
 advance(100000);assert.equal(agency.observe('owner','dimon').seat,'cafe-west-seat-1');act('dimon','stand');act('chloe','sit','cafe-west-seat-1');act('dimon','exit');
 advance(60000);assert.equal(agency.observe('owner','dimon').location.room,'town');agency.controls('owner',{paused:true});assert.throws(()=>act('dimon','follow'));agency.controls('owner',{paused:false});assert.throws(()=>agency.act('owner','dimon','older-request',{action:'follow'},false,{epoch:0}));
});
test('private invitation needs its own recipient, actual arrival and bounded contributions',async t=>{
 const {agency,s,advance}=fixture(t),calls=[];const hub=createActivities(s,agency,async a=>{calls.push(a.id);return {id:crypto.randomUUID(),text:a.goal.includes('DECISION')?'I can come.\nDECISION: ACCEPT':'A brief comment.'};});
 hub.configure('owner',{budget:3,turns:2});const a=hub.create('owner','dimon','one-invitation',{action:'invite',target:'chloe',text:'A garden chat',destination:'cafe'});
 await hub.tick();await hub.tick();assert.equal(hub.detail('owner',a.id).members.chloe.state,'travelling');advance(120000);await hub.tick();await hub.tick();await hub.tick();
 assert.deepEqual(calls,['chloe','dimon','chloe']);assert.equal(hub.detail('owner',a.id).state,'completed');assert.throws(()=>hub.detail('stranger',a.id));assert.deepEqual(hub.participantContext('owner','lucas'),[]);assert.equal(hub.policy('owner').remaining,0);
});
test('viewport bytes use the actual public atlas, camera and observation revision',t=>{
 const {agency}=fixture(t),o=agency.observe('owner','dimon'),v=require('../institution/world/viewport').capture(o);assert.equal(v.actor,'dimon');assert.equal(v.bounds.left,Math.round(o.location.x-72));assert.equal(v.revision,o.revision);assert.equal(Buffer.from(v.image.data,'base64').subarray(1,4).toString(),'PNG');
 assert.throws(()=>require('../institution/world/viewport').capture({...o,location:{...o.location,room:'tower'}}));
});
