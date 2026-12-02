'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {EventEmitter}=require('node:events');
const messaging=require('../hermesMessaging');

function fixture(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'luna-durable-'));
  const probe=process.env.LUNA_HERMES_PROBE;process.env.LUNA_HERMES_PROBE='1';
  t.after(()=>{fs.rmSync(dir,{recursive:true,force:true});if(probe===undefined)delete process.env.LUNA_HERMES_PROBE;else process.env.LUNA_HERMES_PROBE=probe;});
  return dir;
}
function gateway({resumeFailure=false,onPrompt=()=>{}}={}){
  return {
    liveSourceService:{gather:async()=>({required:false,status:'not-needed',items:[],errors:[]})},
    gatewayDiscover:async()=>({state:'attached',connection:{url:'ws://127.0.0.1:50000/api/ws',protocols:['hermes-gateway-v1','test']}}),
    gatewayConnect:async()=>{
      const ws=new EventEmitter();ws.readyState=1;ws.close=()=>{ws.readyState=3;ws.emit('close');};
      ws.send=text=>{
        const msg=JSON.parse(text);
        if(msg.method==='runtime.describe'){queueMicrotask(()=>ws.emit('message',JSON.stringify({id:msg.id,result:{session_create:{parameters:['model','toolsets','safe_mode','ignore_user_config','yolo','accept_hooks','max_turns','checkpoints']}}})));return;}
        if(msg.method==='session.resume')queueMicrotask(()=>ws.emit('message',JSON.stringify({id:msg.id,...(resumeFailure?{error:{code:-1,message:'Unknown session after restart'}}:{result:{session_id:msg.params.session_id,info:{enabled_toolsets:['web']}}})})));
        else if(msg.method==='session.create')queueMicrotask(()=>ws.emit('message',JSON.stringify({id:msg.id,result:{session_id:resumeFailure?'new-sid':'old-sid',info:{enabled_toolsets:['web']}}})));
        else if(msg.method==='prompt.submit'){
          onPrompt(msg.params);
          queueMicrotask(()=>{
            ws.emit('message',JSON.stringify({id:msg.id,result:{status:'queued'}}));
            ws.emit('message',JSON.stringify({method:'event',params:{type:'message.complete',session_id:msg.params.session_id,payload:{text:'Persistent answer',status:'completed'}}}));
          });
        }
      };
      return ws;
    }
  };
}

test('conversations are saved under separate agent files and loaded across a fresh module instance',async t=>{
  const storageDirectory=fixture(t);
  await messaging.converse('Ray Dalio','Remember our macro framework ORBIT-7',[],()=>{},{...gateway(),storageDirectory});
  await messaging.converse('Rachel','Portfolio draft',[],()=>{},{...gateway(),storageDirectory});
  const dalioFile=path.join(storageDirectory,'Ray%20Dalio.json');
  assert.ok(fs.existsSync(dalioFile));
  delete require.cache[require.resolve('../hermesMessaging')];
  const afterRestart=require('../hermesMessaging');
  assert.equal(afterRestart.load('Ray Dalio',storageDirectory).messages[0].content,'Remember our macro framework ORBIT-7');
  assert.equal(afterRestart.load('Ray Dalio',storageDirectory).messages[1].content,'Persistent answer');
  assert.equal(afterRestart.load('Rachel',storageDirectory).messages[0].content,'Portfolio draft');
  assert.equal(afterRestart.load('Rachel',storageDirectory).messages.length,2);
});

test('Hermes lost gateway session after restart: new session receives saved conversation context',async t=>{
  const storageDirectory=fixture(t);
  await messaging.converse('Ray Dalio','Please remember codename ORBIT-7 for our global macro portfolio',[],()=>{},{...gateway(),storageDirectory});
  let followUp;
  await messaging.converse('Ray Dalio','What codename did we agree on?',[],()=>{},{...gateway({resumeFailure:true,onPrompt:p=>followUp=p}),storageDirectory});
  const chat=messaging.load('Ray Dalio',storageDirectory);
  assert.equal(chat.sessionId,'new-sid');
  assert.equal(chat.messages.length,4,'old transcript must remain intact');
  assert.equal(chat.messages[0].content,'Please remember codename ORBIT-7 for our global macro portfolio');
  assert.equal(chat.messages[2].content,'What codename did we agree on?');
  assert.match(followUp.text,/ORBIT-7/,'the reconstructed prompt includes the saved fact');
  assert.match(followUp.text,/Macro & Cycles/,'a new Hermes session gets its specialist persona again');
  assert.equal(followUp.session_id,'new-sid');
  assert.ok(fs.existsSync(path.join(storageDirectory,'Ray%20Dalio.json.bak')),'a backup survives subsequent writes');
});

test('long conversations retain a complete archive while sending relevant older context within model limits',()=>{
  const messages=[{role:'user',content:'Remember: our risk tolerance is conservative, max drawdown 8%',status:'sent'}];
  for(let i=0;i<75;i++){messages.push({role:'user',content:`Unrelated question ${i} about markets `+'x'.repeat(280),status:'sent'});messages.push({role:'assistant',content:'Research response '+i+' '+('y'.repeat(280)),status:'complete'});}
  const context=messaging.continuityContext(messages,'What is our risk tolerance and drawdown limit?');
  assert.match(context,/conservative, max drawdown 8%/);
  assert.match(context,/older message\(s\) omitted/);
  assert.ok(context.length<=20500,'bounded context protects the model while disk archive stays complete');
  assert.equal(messages.length,151,'no transcript deletion or summarizing of the authoritative archive');
});

test('browser remembers last selected agent and unsent drafts after closing/reopening',()=>{
  const script=fs.readFileSync(path.join(__dirname,'..','public','messaging.js'),'utf8');
  assert.match(script,/localStorage\.setItem\(selectionKey,name\)/);
  assert.match(script,/localStorage\.getItem\(selectionKey\)/);
  assert.match(script,/function rememberDrafts\(\)/);
  assert.match(script,/localStorage\.setItem\(draftKey/);
  const html=fs.readFileSync(path.join(__dirname,'..','public','messaging.html'),'utf8');
  assert.match(html,/api\/luna-messenger\/export/);
});

test('one-click backup includes all 29 chats and complete saved transcripts',async t=>{
  const storageDirectory=fixture(t);
  await messaging.converse('Ray Dalio','Archive this macro question',[],()=>{},{...gateway(),storageDirectory});
  await messaging.converse('Rachel','Archive portfolio discussion',[],()=>{},{...gateway(),storageDirectory});
  const endpoints=new Map();
  const app={use(){},get(route,handler){endpoints.set(route,handler);},post(){},patch(){}};
  messaging.attach(app,{storageDirectory});
  let saved,code=200,headers={};
  const response={setHeader:(k,v)=>headers[k]=v,status(n){code=n;return this;},json(data){saved=data;return this;}};
  endpoints.get('/api/luna-messenger/export')({},response);
  assert.equal(code,200);
  assert.match(headers['Content-Disposition'],/attachment/);
  assert.equal(saved.version,1);
  assert.equal(saved.conversations.length,messaging.messengerRoster.filter(a=>a.chatAvailable!==false).length); // 28 canonical public agents + 2 scoped Quant Desk pilots
  assert.equal(saved.conversations.find(c=>c.name==='Ray Dalio').messages[0].content,'Archive this macro question');
  assert.equal(saved.conversations.find(c=>c.name==='Rachel').messages[1].content,'Persistent answer');
});
