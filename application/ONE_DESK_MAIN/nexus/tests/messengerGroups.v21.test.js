'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {create,eligible}=require('../messengerGroups');
const directory=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-groups-v21-'));
function fixture(t,{execute=null,allowDispatch=()=>true}={}){
 const dir=directory();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const service=create({directory:dir,timerEnabled:false,allowDispatch,execute});
 return {service,dir};
}
const success=async(name,prompt,files,emit,opts)=>{
 assert.deepEqual(files,[]);
 assert.match(prompt,/OWNER-CREATED PRIVATE LUNA DESK GROUP CHAT/);
 assert.match(prompt,new RegExp('Your current identity is '+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
 assert.equal(opts.safeResearchOnly,true);
 assert.match(opts.storageDirectory,/sessions/);
 emit({type:'done',message:{status:'complete',content:`Independent ${name} response`}});
};

test('28 canonical research seats, two desk pilots and Grey selectable; Hale isolated',()=>{
 assert.equal(eligible.size,31);assert(eligible.has('Grey'));assert(eligible.has('Rachel'));assert(eligible.has('Alpha'));assert(eligible.has('Meridian'));assert(eligible.has('Circuit'));assert(!eligible.has('Hale'));
});
test('create, rename, change members and persist multiple independent group chats',async t=>{
 const {service,dir}=fixture(t,{execute:success});
 assert.throws(()=>service.add({title:'Bad',agents:['Hale']}),/Unknown or isolated/);
 assert.throws(()=>service.add({title:'Duplicate',agents:['Rachel','Rachel']}),/Duplicate/);
 assert.throws(()=>service.add({title:'Unknown',agents:['Missing']}),/Unknown or isolated/);
 const macro=service.add({title:'Macro working group',agents:['Rachel','Alpha']});
 const casual=service.add({title:'Weekend chat',agents:['Sigma','Vega']});
 assert.equal(service.list().length,2);
 assert.deepEqual(service.view(macro.id).members,['Rachel','Alpha']);
 service.update(macro.id,{title:'Quant & macro',agents:['Rachel','Alpha','Sigma']});
 assert.equal(service.view(macro.id).title,'Quant & macro');
 assert.equal(service.view(casual.id).title,'Weekend chat');
 const reopened=create({directory:dir,timerEnabled:false,allowDispatch:()=>true,execute:success});
 assert.equal(reopened.list().length,2);assert.deepEqual(reopened.view(macro.id).members,['Rachel','Alpha','Sigma']);
});
test('explicit group send queues only selected agents and each completion is genuine',async t=>{
 const {service}=fixture(t,{execute:success});
 const g=service.add({title:'Macro & gold',agents:['Rachel','Sigma']});
 const result=service.send(g.id,{body:'What is your best qualitative framework for gold?'});
 assert.equal(result.queued,2);
 assert.equal(service.view(g.id).messages.length,1);
 assert.deepEqual(service.view(g.id).jobs.map(j=>j.agent),['Rachel','Sigma']);
 await service.tick();await service.tick();
 const read=service.view(g.id);
 assert.equal(read.jobs.filter(j=>j.status==='done').length,2);
 assert.deepEqual(read.messages.slice(1).map(x=>x.author),['Rachel','Sigma']);
 assert(read.messages.slice(1).every(x=>x.modelOrigin==='hermes-observed'&&x.status==='complete'));
 assert(!read.messages.some(m=>m.author==='Hale'||m.author==='Alpha'));
});
test('groups do not cross-contaminate transcripts or sessions',async t=>{
 const messages=[];
 const execute=async(name,prompt,files,emit,opts)=>{
   messages.push({name,prompt,storage:opts.storageDirectory});
   emit({type:'done',message:{status:'complete',content:`My answer: ${prompt.split('LATEST OWNER MESSAGE:\n').at(-1)}`}});
 };
 const {service}=fixture(t,{execute});
 const a=service.add({title:'A',agents:['Rachel']}),b=service.add({title:'B',agents:['Rachel']});
 service.send(a.id,{body:'Sensitive project alpha'});await service.tick();
 service.send(b.id,{body:'Private project bravo'});await service.tick();
 assert.notEqual(messages[0].storage,messages[1].storage);
 assert(!messages[1].prompt.includes('Sensitive project alpha'));
 assert(!service.view(b.id).messages.some(m=>m.body.includes('Sensitive project alpha')));
});
test('reject unconfigured Hermes without creating misleading queued user messages',t=>{
 const {service}=fixture(t,{allowDispatch:()=>false});
 const g=service.add({title:'No backend',agents:['Rachel']});
 assert.throws(()=>service.send(g.id,{body:'Are you online?'}),/Hermes is not configured/);
 assert.equal(service.view(g.id).messages.length,0);
 assert.equal(service.view(g.id).jobs.length,0);
});
test('failed model call never manufactures a reply; explicit retry can recover',async t=>{
 let fail=true;
 const execute=async(name,prompt,files,emit,opts)=>{if(fail)throw Error('Provider unavailable');return success(name,prompt,files,emit,opts);};
 const {service}=fixture(t,{execute});
 const g=service.add({title:'Recovery group',agents:['Rachel']});
 service.send(g.id,{body:'Provide an update'});await service.tick();
 assert.equal(service.view(g.id).messages.length,1);
 assert.equal(service.view(g.id).jobs[0].status,'failed');
 fail=false;const job=service.view(g.id).jobs[0];service.retry(job.id);await service.tick();
 assert.equal(service.view(g.id).messages.length,2);
 assert.equal(service.view(g.id).jobs[0].status,'done');
});
test('restart marks pending requests interrupted and requires manual retry',async t=>{
 const {service,dir}=fixture(t,{execute:success});
 const g=service.add({title:'Restart group',agents:['Rachel']});
 service.send(g.id,{body:'Pending question'});
 const reopened=create({directory:dir,timerEnabled:false,allowDispatch:()=>true,execute:success});
 assert.equal(reopened.view(g.id).jobs[0].status,'interrupted');
 await reopened.tick();assert.equal(reopened.view(g.id).messages.length,1);
 reopened.retry(reopened.view(g.id).jobs[0].id);await reopened.tick();
 assert.equal(reopened.view(g.id).messages.length,2);
});
test('removing agent cancels unstarted jobs and stops future sends',async t=>{
 const {service}=fixture(t,{execute:success});
 const g=service.add({title:'Editing',agents:['Rachel','Alpha']});
 service.send(g.id,{body:'Who should research this?'});
 service.update(g.id,{agents:['Rachel']});
 assert.equal(service.view(g.id).jobs.find(j=>j.agent==='Alpha').status,'cancelled');
 await service.tick();assert.equal(service.view(g.id).messages.length,2);
 service.send(g.id,{body:'Second question'});await service.tick();
 assert(service.view(g.id).messages.every(x=>x.author!=='Alpha'));
});
test('UI provides group chooser, editing and one inbox with direct + custom group identities',()=>{
 const web=path.join(__dirname,'..','public');
 const html=fs.readFileSync(path.join(web,'messaging.html'),'utf8');
 const js=fs.readFileSync(path.join(web,'messaging.js'),'utf8');
 assert.match(html,/id="msgNewGroup"/);assert.match(html,/id="msgGroupMembers"/);assert.match(html,/id="msgEditGroup"/);
 assert.match(js,/fetchCustomGroups/);assert.match(js,/sendCustomGroup/);
 assert.match(js,/msgGroupDialog/);assert.match(js,/customGroups.map/);
 assert.match(js,/lastAt/);
});
test('group API endpoints are registered before the direct /:name catchall',t=>{
 const backend=fs.readFileSync(path.join(__dirname,'..','hermesMessaging.js'),'utf8');
 assert(backend.indexOf("require('./messengerGroups').attach(app)")<backend.indexOf("app.get('/api/luna-messenger/:name'"));
 const {attach}=require('../messengerGroups'),{service}=fixture(t,{execute:success});
 const routes=[];const app={get:(path,handler)=>routes.push(['GET',path,handler]),post:(path,handler)=>routes.push(['POST',path,handler]),patch:(path,handler)=>routes.push(['PATCH',path,handler])};
 attach(app,{service});service.stop();
 const names=routes.map(([method,path])=>method+' '+path);
 for(const route of ['GET /api/luna-messenger/groups','POST /api/luna-messenger/groups','GET /api/luna-messenger/groups/:id', 'PATCH /api/luna-messenger/groups/:id','POST /api/luna-messenger/groups/:id/messages','POST /api/luna-messenger/groups/:id/retry'])assert(names.includes(route));
});
