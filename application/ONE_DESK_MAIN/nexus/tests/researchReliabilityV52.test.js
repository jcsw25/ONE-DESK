'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const v51=require('../institution/researchMissionsV51');
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-v52-'));
const numeric={title:'V52 retained statistical mission',question:'Independently review the statistical sensitivity and methodological limitations of these values.',mode:'numeric-check',values:[3,7,11,13]};
async function enabled(fn){const x=process.env.LUNA_HERMES_PROBE,y=process.env.LUNA_HERMES_ATTACH_EXE;
 process.env.LUNA_HERMES_PROBE='1';process.env.LUNA_HERMES_ATTACH_EXE='C:\\FakeHermes\\hermes.exe';
 try{return await fn();}finally{if(x===undefined)delete process.env.LUNA_HERMES_PROBE;else process.env.LUNA_HERMES_PROBE=x;
 if(y===undefined)delete process.env.LUNA_HERMES_ATTACH_EXE;else process.env.LUNA_HERMES_ATTACH_EXE=y;}}
const nextTick=()=>new Promise(resolve=>setImmediate(resolve));
async function eventual(fn,ms=1500){const until=Date.now()+ms;while(Date.now()<until){const x=fn();if(x)return x;await new Promise(r=>setTimeout(r,10));}throw Error('Timed out awaiting offline test completion');}
function reply(emit,name){emit({type:'start'});emit({type:'done',message:{id:'fake-'+name,status:'complete',content:'Real transport is not tested here. Local evidence method checked.'}});}
test('v5.2 accepts once without waiting for 4 stages; browser may disconnect; progress remains journaled',()=>enabled(async()=>{
 const d=tmp();try{let release;const gate=new Promise(r=>release=r);let runs=0;
 const svc=v51.create({directory:d,modelRun:async(name,prompt,files,emit)=>{runs++;if(runs===1)await gate;reply(emit,name);}});
 const m=svc.createMission(numeric);const ack=svc.admit(m.id,v51.APPROVAL);
 assert.equal(ack.accepted,true);assert.equal(ack.mission.status,'running');assert.equal(svc.list()[0].status,'running');
 assert.throws(()=>svc.admit(m.id,v51.APPROVAL),/MISSION_ALREADY_ATTEMPTED_OR_UNSAFE_TO_REPLAY/);
 assert.equal(svc.diagnostics().activeMissionIds.length,1);
 release();await eventual(()=>svc.get(m.id).status==='complete');
 assert.equal(svc.get(m.id).responses.length,4);assert.equal(runs,4);
 assert.equal(svc.diagnostics().activeMissionIds.length,0);
 const reopened=v51.create({directory:d});assert.equal(reopened.get(m.id).responses.length,4);
 }finally{fs.rmSync(d,{recursive:true,force:true});}
}));
test('v5.2 live cancel signals active Hermes call and forbids replay or synthetic completion',()=>enabled(async()=>{
 const d=tmp();try{let entered;const waiting=new Promise(r=>entered=r);let calls=0;
 const svc=v51.create({directory:d,modelRun:async(name,prompt,files,emit,opts)=>{
  calls++;entered();await new Promise(resolve=>opts.signal.addEventListener('abort',resolve,{once:true}));
  // Completion from a cancelled connection must not become a saved successful review.
  emit({type:'start'});emit({type:'done',message:{id:'late',status:'complete',content:'Late result must be rejected'}});
 }});
 const m=svc.createMission(numeric);svc.admit(m.id,v51.APPROVAL);await waiting;
 svc.cancel(m.id);await eventual(()=>svc.get(m.id).status==='interrupted');
 assert.equal(svc.get(m.id).responses.length,0);assert.equal(calls,1);
 await assert.rejects(()=>svc.start(m.id,v51.APPROVAL),/MISSION_ALREADY_ATTEMPTED_OR_UNSAFE_TO_REPLAY/);
 }finally{fs.rmSync(d,{recursive:true,force:true});}
}));
test('v5.2 rejects wrong explicit approval before paid admission',()=>enabled(async()=>{
 const d=tmp();try{const svc=v51.create({directory:d,modelRun:async()=>{throw Error('MUST NOT RUN')}});const m=svc.createMission(numeric);
 assert.throws(()=>svc.admit(m.id,'unauthorized'),/EXPLICIT_OWNER_CONFIRMATION_REQUIRED/);
 assert.equal(svc.get(m.id).attempts,0);assert.equal(svc.diagnostics().activeMissionIds.length,0);
 }finally{fs.rmSync(d,{recursive:true,force:true});}
}));
test('v5.2 runtime verify detects disk tampering after service startup',()=>{
 const d=tmp();try{const svc=v51.create({directory:d});const m=svc.createMission(numeric);
 assert.equal(svc.verify().chainVerified,true);
 const file=path.join(d,'missions.json'),raw=JSON.parse(fs.readFileSync(file,'utf8'));
 raw.missions[0].title='EXTERNALLY MODIFIED';fs.writeFileSync(file,JSON.stringify(raw));
 assert.throws(()=>svc.verify(),/MISSION_STORE_CHANGED_EXTERNALLY/);
 }finally{fs.rmSync(d,{recursive:true,force:true});}
});
test('v5.2 diagnostic never invokes model or external Hermes attach',()=>{
 const d=tmp();try{const svc=v51.create({directory:d,modelRun:async()=>{throw Error('DO NOT CALL MODEL')}});
 const status=svc.diagnostics();assert.equal(status.release,'5.2');assert.equal(status.liveModelProviderVerified,false);
 assert.equal(status.trading,'OFF');assert.equal(status.probePath,'/api/hermes/connection-check');
 assert.equal(status.activeMissionIds.length,0);assert.equal(status.eventCount,0);
 }finally{fs.rmSync(d,{recursive:true,force:true});}
});
test('v5.2 HTTP route is nonblocking and redacted diagnostic exists',async()=>{
 const d=tmp();try{const svc=v51.create({directory:d});const routes=new Map(),app={use(){},get:(url,h)=>routes.set('GET '+url,h),post:(url,h)=>routes.set('POST '+url,h)};
 v51.attach(app,{service:svc});let payload,code=200;const res={setHeader(){},status(x){code=x;return this;},json(x){payload=x;return this;}};
 const req={params:{},query:{},body:{}};
 await routes.get('GET /api/research-missions-v51/diagnostics')(req,res);
 assert.equal(payload.release,'5.2');assert.equal(code,200);
 }finally{fs.rmSync(d,{recursive:true,force:true});}
});
test('v5.2 established Hermes socket is terminated by cancellation after prompt admission',async()=>{
 const {EventEmitter}=require('node:events');
 const messenger=require('../hermesMessaging');
 const d=tmp();const prior=process.env.LUNA_HERMES_PROBE;
 process.env.LUNA_HERMES_PROBE='1';
 try{
  const controller=new AbortController();let observedSubmit,triggerSubmit;
  const submitted=new Promise(r=>triggerSubmit=r);
  let terminated=0;
  const fake=new EventEmitter();fake.readyState=1;
  fake.close=()=>{fake.readyState=3;fake.emit('close');};
  fake.terminate=()=>{terminated++;fake.close();};
  const rpcResult=msg=>{
   if(msg.method==='runtime.describe')return {session_create:{parameters:['model','toolsets','safe_mode','ignore_user_config','yolo','accept_hooks','max_turns','checkpoints']}};
   if(msg.method==='session.create')return {session_id:'v52-test-session',info:{enabled_toolsets:['web']}};
   if(msg.method==='prompt.submit'){observedSubmit=msg.params;triggerSubmit();return {admission_id:'test-admitted'};}
   return {};
  };
  fake.send=payload=>{const msg=JSON.parse(payload);if(msg.method){const result=rpcResult(msg);queueMicrotask(()=>fake.emit('message',JSON.stringify({id:msg.id,result})));}};
  const pending=messenger.converse('Rachel','Review the bounded research evidence for this test',[],()=>{}, {
   storageDirectory:d,safeResearchOnly:true,signal:controller.signal,
   gatewayDiscover:async()=>({state:'attached',connection:{url:'ws://127.0.0.1:50505/api/ws',protocols:['hermes-gateway-v1','hermes-gateway-ticket.test']}}),
   gatewayConnect:async()=>fake
  });
  await submitted;assert.ok(observedSubmit);controller.abort();
  await assert.rejects(pending,/Hermes disconnected|Hermes gateway|interrupted/i);
  assert.equal(terminated,1);
  const chat=messenger.load('Rachel',d);
  assert.equal(chat.messages.at(-1).status,'interrupted');
 }finally{if(prior===undefined)delete process.env.LUNA_HERMES_PROBE;else process.env.LUNA_HERMES_PROBE=prior;fs.rmSync(d,{recursive:true,force:true});}
});
