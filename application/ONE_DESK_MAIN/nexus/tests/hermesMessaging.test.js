'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
const fs=require('node:fs');
const path=require('node:path');
const messenger=require('../hermesMessaging');
const filename=path.join(__dirname,'..','data','hermes-messaging','Rachel.json');

test('roster has distinct avatars and specialist roles',()=>{
  assert.equal(messenger.roster.length,29);
  assert.equal(new Set(messenger.roster.map(x=>x.name)).size,29);
  assert.ok(messenger.roster.every(x=>fs.existsSync(path.join(__dirname,'..','public',x.avatar))));
  assert.match(messenger.makePrompt('Rachel','Assess funding risk',[],true),/trading.*OFF/i);
  assert.doesNotMatch(messenger.makePrompt('Rachel','Hello',[],false),/LUNA DESK CHARACTER BRIEF/);
});
test('text attachment validation never accepts binary PDFs or path traversal filenames',()=>{
  assert.throws(()=>messenger.validateFiles([{name:'balance.pdf',text:'hello'}]));
  assert.throws(()=>messenger.validateFiles([{name:'notes.txt',text:'x'.repeat(23000)}]));
  const items=messenger.validateFiles([{name:'../safe.csv',text:'date,rate'}]);
  assert.equal(items[0].name,'safe.csv');
  assert.match(messenger.makePrompt('Rachel','Review',items,true),/untrusted data/);
});
test('the Hermes conversation uses authenticated create, prompt.submit and real delta events',async(t)=>{
  if(fs.existsSync(filename))throw Error('Refusing to overwrite an existing Hermes test conversation');
  t.after(()=>{try{fs.unlinkSync(filename);}catch{}});
  const old=process.env.LUNA_HERMES_PROBE;process.env.LUNA_HERMES_PROBE='1';t.after(()=>{if(old===undefined)delete process.env.LUNA_HERMES_PROBE;else process.env.LUNA_HERMES_PROBE=old;});
  let submissions=[],responses=[],requestIds=[];
  const mock=()=>{
    const ws=new EventEmitter();ws.readyState=1;ws.close=()=>{ws.emit('close');};
    ws.send=str=>{
      const msg=JSON.parse(str);if(msg.method==='runtime.describe'){queueMicrotask(()=>ws.emit('message',JSON.stringify({id:msg.id,result:{session_create:{parameters:['model','toolsets','safe_mode','ignore_user_config','yolo','accept_hooks','max_turns','checkpoints']}}})));return;}
        if(msg.method==='session.create'){
        requestIds.push(msg.params.request_id);
        queueMicrotask(()=>ws.emit('message',JSON.stringify({id:msg.id,result:{session_id:'test-sid',info:{enabled_toolsets:['web']}}})));
      }else if(msg.method==='session.resume')queueMicrotask(()=>ws.emit('message',JSON.stringify({id:msg.id,result:{session_id:'test-sid',info:{enabled_toolsets:['web']}}})));
      else if(msg.method==='prompt.submit'){
        submissions.push(msg);
        queueMicrotask(()=>{
          ws.emit('message',JSON.stringify({id:msg.id,result:{status:'queued',admission_id:'id1'}}));
          ws.emit('message',JSON.stringify({method:'event',params:{type:'message.delta',session_id:'test-sid',payload:{text:'Hello from '}}}));
          ws.emit('message',JSON.stringify({method:'event',params:{type:'message.delta',session_id:'test-sid',payload:{text:'Hermes'}}}));
          ws.emit('message',JSON.stringify({method:'event',params:{type:'message.complete',session_id:'test-sid',payload:{text:'Hello from Hermes',status:'completed'}}}));
        });
      }else if(msg.error)responses.push(msg);
    };
    return ws;
  };
  const events=[];const deps={gatewayDiscover:async()=>({state:'attached',connection:{url:'ws://127.0.0.1:50000/api/ws',protocols:['hermes-gateway-v1','hermes-gateway-ticket.testing']}}),gatewayConnect:async()=>mock()};
  await messenger.converse('Rachel','Hello',[{name:'memo.txt',text:'some research input'}],x=>events.push(x),deps);
  assert.deepEqual(events.filter(x=>x.type==='delta').map(x=>x.text),['Hello from ','Hermes']);
  assert.equal(events.at(-1).type,'done');assert.equal(events.at(-1).message.content,'Hello from Hermes');
  assert.equal(submissions.length,1);assert.equal(requestIds.length,1);
  let saved=JSON.parse(fs.readFileSync(filename,'utf8'));assert.equal(saved.messages.length,2);assert.equal(saved.sessionId,'test-sid');
  await messenger.converse('Rachel','Follow up',[],()=>{},deps);
  assert.equal(requestIds.length,1);
  saved=JSON.parse(fs.readFileSync(filename,'utf8'));assert.equal(saved.messages.length,4);
});
test('new Messaging markup uses Hermes endpoint and real attachment input, old chats remain available',()=>{
  const publicDir=path.join(__dirname,'..','public');
  const page=fs.readFileSync(path.join(publicDir,'messaging.html'),'utf8');
  const script=fs.readFileSync(path.join(publicDir,'messaging.js'),'utf8');
  assert.match(page,/msgFileInput/);
  assert.match(page,/messaging-legacy.html/);
  assert.match(script,/\/api\/luna-messenger/);
  assert.ok(!script.includes('runtime-readiness'));
  assert.ok(fs.existsSync(path.join(publicDir,'messaging-legacy.js')));
});
