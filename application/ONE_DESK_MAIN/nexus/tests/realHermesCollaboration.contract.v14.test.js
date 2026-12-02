'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {connect}=require('../institution/hermesDirectPilotGateway');
const {createLoop,sha256}=require('../institution/supervisedHermesResearchLoop');
const connection={url:'ws://127.0.0.1:4501/api/ws',protocols:['hermes-gateway-v1','hermes-gateway-ticket.testticket']};
const seen={};
class ProtocolStub{
 constructor(_url,protocols){this.protocol=protocols[0];this.events={};this.sessionCount=0;this.commands=[];queueMicrotask(()=>this.fire('open',{}));}
 addEventListener(type,callback){(this.events[type]??=[]).push(callback);}
 fire(type,event){for(const callback of this.events[type]||[])callback(event);}
 send(json){const packet=JSON.parse(json);this.commands.push(packet);
  const result=(value)=>queueMicrotask(()=>this.fire('message',{data:JSON.stringify({id:packet.id,result:value})}));
  if(packet.method==='runtime.describe'){result({session_create:{parameters:['model','toolsets','safe_mode','ignore_user_config','yolo','accept_hooks','max_turns','checkpoints']}});return;}
  if(packet.method==='session.create'){result({session_id:'runtime-session-'+(++this.sessionCount),info:{enabled_toolsets:['web']}});return;}
  if(packet.method==='prompt.submit'){
   const index=this.commands.filter(cmd=>cmd.method==='prompt.submit').length;
   seen['prompt'+index]=packet.params.text;
   result({admitted:true});
   queueMicrotask(()=>this.fire('message',{data:JSON.stringify({method:'event',params:{session_id:packet.params.session_id,type:'message.complete',payload:{text:'Research-only stage '+index+': hypothesis, tests and limitations.',status:'complete'}}})}));
   return;
  }
  throw Error('Unexpected Hermes method '+packet.method);
 }
 close(){this.fire('close',{});}
}
test('four real-protocol exchanges satisfy exact orchestrator receipt contract',async()=>{
 const transport=connect(connection,{WebSocketClass:ProtocolStub});
 try{
  await transport.ready;
  const loop=createLoop({exchange:transport.exchange});
  const completed=await loop.run('Design a data-free BTC volatility persistence research test.');
  assert.equal(completed.state,'completed_unverified_research');
  assert.equal(completed.stages.length,4);
  assert.deepEqual(completed.stages.map(x=>x.name),['Rachel','Alpha','Sigma','Rachel']);
  assert.equal(completed.stages[0].sessionId,completed.stages[3].sessionId);
  assert.notEqual(completed.stages[0].sessionId,completed.stages[1].sessionId);
  assert.notEqual(completed.stages[1].sessionId,completed.stages[2].sessionId);
  assert.equal(completed.stages.every(x=>x.receiptType==='local_message_complete_observed'),true);
  assert.equal(completed.stages.every(x=>x.receiptId.startsWith('local-event-')),true);
  assert.equal(completed.stages.every(x=>x.messageId===undefined),true);
  assert.equal(completed.ownerSigned,false);
  assert.equal(completed.sourceVerified,false);
  assert.equal(completed.trading,'OFF');
  assert.match(seen.prompt2,new RegExp(sha256(completed.stages[0].text)));
  assert.match(seen.prompt3,new RegExp(sha256(completed.stages[1].text)));
  assert.match(seen.prompt4,new RegExp(sha256(completed.stages[2].text)));
 }finally{transport.close();}
});
