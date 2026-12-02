'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {EventEmitter}=require('node:events');
const messaging=require('../hermesMessaging');

const withProbe=async(t,action)=>{
  const existing=process.env.LUNA_HERMES_PROBE;
  process.env.LUNA_HERMES_PROBE='1';
  t.after(()=>{if(existing===undefined)delete process.env.LUNA_HERMES_PROBE;else process.env.LUNA_HERMES_PROBE=existing;});
  return action();
};
const scratch=t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'luna-hermes-regression-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;
};
function simulatedGateway({makeReply,abortAtDelta=false,onSubmit=()=>{}}={}){
  let next=0;
  return {
    liveSourceService:{gather:async()=>({required:false,status:'not-needed',items:[],errors:[]})},
    gatewayDiscover:async()=>({state:'attached',connection:{url:'ws://127.0.0.1:59158/api/ws',protocols:['hermes-gateway-v1','hermes-gateway-ticket.test']}}),
    gatewayConnect:async()=>{
      const ws=new EventEmitter();ws.readyState=1;ws.close=()=>{ws.readyState=3;ws.emit('close');};
      ws.send=payload=>{
        const req=JSON.parse(payload);
        if(req.method==='runtime.describe'){queueMicrotask(()=>ws.emit('message',JSON.stringify({id:req.id,result:{session_create:{parameters:['model','toolsets','safe_mode','ignore_user_config','yolo','accept_hooks','max_turns','checkpoints']}}})));return;}
        if(req.method==='session.create'){
          const sessionId='session-'+(++next);
          queueMicrotask(()=>ws.emit('message',JSON.stringify({id:req.id,result:{session_id:sessionId,info:{enabled_toolsets:['web']}}})));
        } else if(req.method==='session.resume'){
          queueMicrotask(()=>ws.emit('message',JSON.stringify({id:req.id,result:{session_id:req.params.session_id,info:{enabled_toolsets:['web']}}})));
        } else if(req.method==='prompt.submit'){
          onSubmit(req.params);
          const answer=makeReply?makeReply(req.params):'Research response for '+req.params.session_id;
          queueMicrotask(()=>{
            ws.emit('message',JSON.stringify({id:req.id,result:{status:'queued',admission_id:'fixture'}}));
            ws.emit('message',JSON.stringify({method:'event',params:{type:'message.delta',session_id:req.params.session_id,payload:{text:answer.slice(0,8)}}}));
            if(abortAtDelta){ws.emit('message',JSON.stringify({method:'event',params:{type:'error',session_id:req.params.session_id,payload:{message:'Interrupted by fixture'}}}));return;}
            ws.emit('message',JSON.stringify({method:'event',params:{type:'message.delta',session_id:req.params.session_id,payload:{text:answer.slice(8)}}}));
            ws.emit('message',JSON.stringify({method:'event',params:{type:'message.complete',session_id:req.params.session_id,payload:{text:answer,status:'completed'}}}));
          });
        }
      };
      return ws;
    }
  };
}
test('all 28 permitted institutional research agents get individually isolated persisted sessions; Hale is denied',async t=>withProbe(t,async()=>{
  const storageDirectory=scratch(t), seen=new Map();
  for(const agent of messaging.roster.filter(agent=>messaging.allowed(agent.name))){
    const messages=[];
    await messaging.converse(agent.name,'Hello from '+agent.name,[],event=>messages.push(event),{
      ...simulatedGateway({makeReply:()=>`Hello from the ${agent.name} research persona`,onSubmit:params=>seen.set(agent.name,params)}),
      storageDirectory
    });
    const chat=messaging.load(agent.name,storageDirectory);
    assert.equal(chat.messages.length,2,agent.name);
    assert.equal(chat.messages[0].content,'Hello from '+agent.name,agent.name);
    assert.equal(chat.messages[1].content,`Hello from the ${agent.name} research persona`,agent.name);
    assert.equal(chat.messages[1].status,'complete',agent.name);
    assert.ok(chat.sessionId,agent.name);
    assert.equal(messages.at(-1).type,'done',agent.name);
    assert.equal(seen.get(agent.name).session_id,chat.sessionId,agent.name);
  }
  assert.equal(seen.size,28);assert.equal(messaging.allowed('Hale'),false);
  assert.equal(fs.readdirSync(storageDirectory).filter(f=>f.endsWith('.json')).length,28);
}));

test('an interrupted streamed answer is retained on disk with the input',async t=>withProbe(t,async()=>{
  const storageDirectory=scratch(t),events=[];
  await assert.rejects(messaging.converse('Ray Dalio','Debt cycle question',[],event=>events.push(event),{
    ...simulatedGateway({abortAtDelta:true}),storageDirectory
  }),/Hermes reported an error/);
  const chat=messaging.load('Ray Dalio',storageDirectory);
  assert.equal(chat.messages.length,2);
  assert.equal(chat.messages[0].status,'sent');
  assert.equal(chat.messages[1].status,'interrupted');
  assert.ok(chat.messages[1].content.length>0);
  assert.ok(events.some(x=>x.type==='delta'));
}));

test('a corrupt saved chat is preserved, while other saved conversations still load',t=>{
  const storageDirectory=scratch(t);
  const badFile=path.join(storageDirectory,'Ray%20Dalio.json');
  fs.writeFileSync(badFile,'{this is not valid JSON');
  assert.throws(()=>messaging.load('Ray Dalio',storageDirectory),/original file preserved/);
  assert.equal(fs.readFileSync(badFile,'utf8'),'{this is not valid JSON');
  assert.deepEqual(messaging.load('Rachel',storageDirectory),{sessionId:null,messages:[]});
});

test('pending older than 3 minutes is marked interrupted for display, never silently erased',()=>{
  const m={id:'a',role:'assistant',content:'Partial answer',status:'pending',at:Date.now()-240000};
  const out=messaging.sanitizedMessage(m);
  assert.equal(out.status,'interrupted');
  assert.equal(out.content,'Partial answer');
  assert.equal(m.status,'pending');
});

test('unsafe attachments are rejected before reaching an agent',()=>{
  assert.throws(()=>messaging.validateFiles({name:'data.txt'}),/Invalid attachment list/);
  assert.throws(()=>messaging.validateFiles([{name:'hello.txt',text:'hello\x00world'}]),/plain text/);
  assert.throws(()=>messaging.validateFiles([{name:'a.pdf',text:'fake pdf'}]),/Unsupported attachment/);
  assert.throws(()=>messaging.validateFiles([{name:'a.csv',text:'x'}].concat(Array(3).fill({name:'b.csv',text:'x'}))),/Maximum three/);
});

test('gateway discovery failure leaves the original user input intact',async t=>withProbe(t,async()=>{
  const storageDirectory=scratch(t);
  await assert.rejects(messaging.converse('Alex','Please inspect our operating plan',[],()=>{}, {
    gatewayDiscover:async()=>{throw Error('gateway temporarily unavailable');},
    storageDirectory
  }),/temporarily unavailable/);
  const chat=messaging.load('Alex',storageDirectory);
  assert.equal(chat.messages.length,2);
  assert.equal(chat.messages[0].content,'Please inspect our operating plan');
  assert.equal(chat.messages[0].status,'failed');
  assert.equal(chat.messages[1].status,'interrupted');
  assert.match(chat.messages[1].content,/Reply not completed/);
}));
