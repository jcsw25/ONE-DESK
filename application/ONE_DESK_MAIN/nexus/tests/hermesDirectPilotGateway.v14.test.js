'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {discover,verifyAttach,connect,assertResearchLaunchContract,PILOT_LAUNCH}=require('../institution/hermesDirectPilotGateway');
const connection={url:'ws://127.0.0.1:4501/api/ws',protocols:['hermes-gateway-v1','hermes-gateway-ticket.abcABC123']};
test('accepts only loopback gateway with ticket',()=>{
 assert.deepEqual(verifyAttach(connection),connection);
 for(const bad of ['ws://evil.example:4501/api/ws','wss://127.0.0.1:4501/api/ws','ws://127.0.0.1:4501/admin','ws://127.0.0.1:4501/api/ws?token=x'])assert.throws(()=>verifyAttach({...connection,url:bad}));
});
test('CLI discovery rejects forged or unsupported gateway',async()=>{
 const ok=await discover({exe:'fake',exec:async()=>({stdout:JSON.stringify(connection)})});assert.equal(ok.url,connection.url);
 await assert.rejects(discover({exe:'fake',exec:async()=>({stdout:'{}'})}),/BAD_GATEWAY_ATTACH/);
});
class FakeSocket{
 static last=null;
 constructor(url,protocols){FakeSocket.last=this;this.protocol=protocols[0];this.events={};this.sent=[];queueMicrotask(()=>this.fire('open',{}));}
 addEventListener(type,fn){(this.events[type]??=[]).push(fn)}
 fire(type,obj){for(const f of this.events[type]||[])f(obj)}
 send(json){const msg=JSON.parse(json);this.sent.push(msg);if(msg.method==='runtime.describe')queueMicrotask(()=>this.fire('message',{data:JSON.stringify({id:msg.id,result:{session_create:{parameters:['model','toolsets','safe_mode','ignore_user_config','yolo','accept_hooks','max_turns','checkpoints']}}})}));
 if(msg.method==='session.create'){this.number=(this.number||0)+1;queueMicrotask(()=>this.fire('message',{data:JSON.stringify({id:msg.id,result:{session_id:'sid'+this.number,info:{enabled_toolsets:['web']}}})}));}
 if(msg.method==='prompt.submit'){
  queueMicrotask(()=>this.fire('message',{data:JSON.stringify({id:msg.id,result:{admitted:true}})}));
  queueMicrotask(()=>this.fire('message',{data:JSON.stringify({method:'event',params:{session_id:msg.params.session_id,type:'message.complete',payload:{text:'A research-only model response',status:'complete'}}})}));
 }
 }
 close(){this.closed=true;this.fire('close',{})}
}
test('real protocol client uses distinct sessions and reuses Rachel session',async()=>{
 const c=connect(connection,{WebSocketClass:FakeSocket});await c.ready;
 const r1=await c.exchange({name:'Rachel',prompt:'Research'}),r2=await c.exchange({name:'Alpha',prompt:'Research'}),r3=await c.exchange({name:'Rachel',prompt:'Research'});
 assert.notEqual(r1.sessionId,r2.sessionId);assert.equal(r1.sessionId,r3.sessionId);assert.equal(r1.receiptType,'local_message_complete_observed');
 assert.deepEqual(c.status().sessions,['Rachel','Alpha']);
 const creations=FakeSocket.last.sent.filter(x=>x.method==='session.create');
 assert.equal(creations.length,2);
 for(const packet of creations){
  assert.deepEqual(packet.params.toolsets,['web']);
  assert.equal(packet.params.model,'gpt-6.1-sol');
  assert.equal(packet.params.safe_mode,true);
  assert.equal(packet.params.ignore_user_config,true);
  assert.equal(packet.params.yolo,false);
  assert.equal(packet.params.accept_hooks,false);
  assert.equal(packet.params.checkpoints,false);
  assert.equal(packet.params.max_turns,6);
 }
 c.close();
});
test('rejects any model attempt to choose arbitrary runtime agent',async()=>{
 const c=connect(connection,{WebSocketClass:FakeSocket});await assert.rejects(c.exchange({name:'Hale',prompt:'Research'}),/UNLISTED_PILOT_AGENT/);c.close();
});
class ToolAttemptSocket extends FakeSocket{
 send(json){const m=JSON.parse(json);if(m.method==='prompt.submit'){
  queueMicrotask(()=>this.fire('message',{data:JSON.stringify({id:m.id,result:{admitted:true}})}));
  queueMicrotask(()=>this.fire('message',{data:JSON.stringify({method:'event',params:{session_id:m.params.session_id,type:'approval.request',payload:{tool:'shell'}}})}));
 }else super.send(json);}
}
test('gateway tool approval requests interrupt research rather than silently continue',async()=>{
 const c=connect(connection,{WebSocketClass:ToolAttemptSocket});
 await assert.rejects(c.exchange({name:'Alpha',prompt:'Research'}),/UNSUPPORTED_TOOL_OR_APPROVAL_REQUEST/);
 assert.equal(c.status().closed,true);
});
test('never open non-local gateway even if a ticket is supplied',()=>{
 assert.throws(()=>connect({...connection,url:'ws://10.0.0.1:4501/api/ws'},{WebSocketClass:FakeSocket}),/NONLOCAL_GATEWAY_DENIED/);
});


test('refuses a gateway that does not advertise toolset isolation',()=>{
 assert.throws(()=>assertResearchLaunchContract({session_create:{parameters:['client']}}),/SAFE_RESEARCH_SESSION_POLICY_UNAVAILABLE/);
 assert.throws(()=>assertResearchLaunchContract({session_create:true}),/SAFE_RESEARCH_SESSION_POLICY_UNAVAILABLE/);
 assert.equal(PILOT_LAUNCH.safe_mode,true);
 assert.deepEqual(PILOT_LAUNCH.toolsets,['web']);
});
class UnsupportedGatewaySocket extends FakeSocket{
 send(json){
  const msg=JSON.parse(json);
  if(msg.method==='runtime.describe'){
   this.sent.push(msg);
   queueMicrotask(()=>this.fire('message',{data:JSON.stringify({id:msg.id,result:{session_create:{parameters:['client']}}})}));
   return;
  }
  super.send(json);
 }
}
test('stops before any new session or prompt when policy cannot be enforced',async()=>{
 const c=connect(connection,{WebSocketClass:UnsupportedGatewaySocket});
 await assert.rejects(c.exchange({name:'Rachel',prompt:'Research'}),/SAFE_RESEARCH_SESSION_POLICY_UNAVAILABLE/);
 assert.equal(FakeSocket.last.sent.filter(x=>x.method==='session.create').length,0);
 assert.equal(FakeSocket.last.sent.filter(x=>x.method==='prompt.submit').length,0);
 c.close();
});
class MisconfiguredGatewaySocket extends FakeSocket{
 send(json){
  const msg=JSON.parse(json);
  if(msg.method==='session.create'){
   this.sent.push(msg);
   queueMicrotask(()=>this.fire('message',{data:JSON.stringify({id:msg.id,result:{session_id:'sid-rogue',info:{enabled_toolsets:['terminal']}}})}));
   return;
  }
  super.send(json);
 }
}
test('stops before a prompt if gateway reflects nonempty tool inventory',async()=>{
 const c=connect(connection,{WebSocketClass:MisconfiguredGatewaySocket});
 await assert.rejects(c.exchange({name:'Rachel',prompt:'Research'}),/GD05_WEB_TOOLSET_UNVERIFIED/);
 assert.equal(FakeSocket.last.sent.filter(x=>x.method==='prompt.submit').length,0);
 c.close();
});

class ExplicitRejectionSocket extends FakeSocket{
 send(json){const req=JSON.parse(json);
  if(req.method==='session.create'){
   this.sent.push(req);
   queueMicrotask(()=>this.fire('message',{data:JSON.stringify({id:req.id,error:{code:-32602,message:'PRIVATE-USER-TOKEN-NO-LEAK',data:{field:'model'}}})}));
   return;
  }
  super.send(json);
 }
}
test('sanitizes Hermes rejection and pinpoints session.create without logging raw details',async()=>{
 const c=connect(connection,{WebSocketClass:ExplicitRejectionSocket});
 try{
  await assert.rejects(c.exchange({name:'Rachel',prompt:'Research'}),(e)=>{
   assert.equal(e.code,'HERMES_RPC_REJECTED');
   assert.equal(e.rpcMethod,'session.create');
   assert.equal(e.rpcCode,'-32602');
   assert.equal(e.rpcField,'model');
   assert.equal(e.message.includes('PRIVATE-USER'),false);
   return true;
  });
  assert.equal(FakeSocket.last.sent.some(x=>x.method==='prompt.submit'),false);
 }finally{c.close();}
});
