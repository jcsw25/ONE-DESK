'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
const {verifyAttach,attachArguments,discover,readCapabilities}=require('../hermesGatewayProbe');
const ticket='Aq3_abc-09';
const valid={url:'ws://127.0.0.1:59158/api/ws',protocols:['hermes-gateway-v1','hermes-gateway-ticket.'+ticket]};
test('discovery validates loopback and token-bearing WS subprotocols',()=>{
  assert.deepEqual(verifyAttach(valid),valid);
  for(const url of ['ws://evil.example:59158/api/ws','wss://127.0.0.1:59158/api/ws','ws://127.0.0.1:59158/admin','ws://127.0.0.1:59158/api/ws?x=1']){
    assert.throws(()=>verifyAttach({...valid,url}));
  }
  assert.throws(()=>verifyAttach({...valid,protocols:['hermes-gateway-v1']}));
  assert.throws(()=>verifyAttach({...valid,protocols:['hermes-gateway-v1','wrong-ticket']}));
});
test('attach invocation refuses service startup and recovery',()=>{
  assert.deepEqual(attachArguments({}),['--profile','default','gateway','attach','--json']);
  assert.deepEqual(attachArguments({LUNA_HERMES_ATTACH_ARGS_JSON:JSON.stringify(['gateway','attach','--json'])}),['gateway','attach','--json']);
  assert.deepEqual(attachArguments({LUNA_HERMES_ATTACH_ARGS_JSON:JSON.stringify(['-m','hermes_cli.main','--profile','default','gateway','attach','--json'])}),['-m','hermes_cli.main','--profile','default','gateway','attach','--json']);
  assert.throws(()=>attachArguments({LUNA_HERMES_ATTACH_ARGS_JSON:JSON.stringify(['gateway','attach','--start','--json'])}));
  assert.throws(()=>attachArguments({LUNA_HERMES_ATTACH_ARGS_JSON:JSON.stringify(['gateway','attach','--json','--start'])}));
  assert.throws(()=>attachArguments({LUNA_HERMES_ATTACH_ARGS_JSON:JSON.stringify(['gateway','attach','--recover','--json'])}));
});
test('discovery does not run without explicit executable',async()=>{
  assert.deepEqual(await discover({},()=>{throw Error('unexpected process execution');}),{state:'not_configured'});
});
test('discovery keeps tickets private, rejects malformed output',async()=>{
  const d=await discover({LUNA_HERMES_ATTACH_EXE:'hermes'},async()=>({stdout:JSON.stringify(valid)}));
  assert.equal(d.state,'attached');assert.equal(d.connection.protocols[1],'hermes-gateway-ticket.'+ticket);
  await assert.rejects(discover({LUNA_HERMES_ATTACH_EXE:'hermes'},async()=>({stdout:'bad'})), e=>e.stage==='attach_json');
});
test('capability probe reads runtime.describe without submitting prompts',async()=>{
  let instance;
  class FakeWs extends EventEmitter {
    constructor(url,protocols){super();assert.equal(url,valid.url);assert.deepEqual(protocols,valid.protocols);this.protocol='hermes-gateway-v1';this.sent=[];instance=this;queueMicrotask(()=>{this.emit('open');});}
    send(data){this.sent.push(JSON.parse(data));queueMicrotask(()=>this.emit('message',JSON.stringify({id:1,result:{session_create:{},capabilities:['event-replay-v1']}})));}
    close(){}
  }
  const got=await readCapabilities(valid,{WebSocketClass:FakeWs,timeoutMs:1000});
  assert.equal(got.state,'reachable');assert.deepEqual(got.advertisedCapabilities,['event-replay-v1']);
  assert.deepEqual(instance.sent.map(x=>x.method),['runtime.describe']);
  assert.deepEqual(instance.sent.map(x=>x.jsonrpc),['2.0']);
  assert.equal(JSON.stringify(got).includes(ticket),false);
});

test('legacy gateway.ready sent after open does not trigger a duplicate request',async()=>{
  let instance;
  class LegacyWs extends EventEmitter {
    constructor(){ super(); this.protocol='hermes-gateway-v1';this.sent=[];instance=this;queueMicrotask(()=>{this.emit('open');this.emit('message',JSON.stringify({method:'gateway.ready'}));}); }
    send(s){this.sent.push(JSON.parse(s));queueMicrotask(()=>this.emit('message',JSON.stringify({id:1,result:{}})));}
    close(){}
  }
  const result=await readCapabilities(valid,{WebSocketClass:LegacyWs,timeoutMs:1000});
  assert.equal(result.state,'reachable');
  assert.deepEqual(instance.sent.map(x=>x.method),['runtime.describe']);
});
test('capability probe reports the failure stage without leaking connection data',async()=>{
  class BrokenWs extends EventEmitter {
    constructor(){super(); this.protocol='hermes-gateway-v1';queueMicrotask(()=>this.emit('error',new Error('private token '+ticket)));}
    close(){}
  }
  await assert.rejects(readCapabilities(valid,{WebSocketClass:BrokenWs,timeoutMs:1000}),e=>
    e.stage==='websocket_connection' && !e.message.includes(ticket));
});

test('v5.6 configured official Hermes executable invokes only read-only gateway attach',async()=>{
  let seen;
  const env={LUNA_HERMES_ATTACH_EXE:'C:\\Users\\User\\AppData\\Local\\hermes\\bin\\hermes.exe',LUNA_HERMES_ATTACH_ARGS_JSON:JSON.stringify(['gateway','attach','--json'])};
  const d=await discover(env,async(exe,args,opts)=>{seen={exe,args,opts};return {stdout:JSON.stringify({...valid,state:'ready'})};});
  assert.equal(d.state,'attached');
  assert.deepEqual(seen.args,['gateway','attach','--json']);
  assert.equal(seen.exe,env.LUNA_HERMES_ATTACH_EXE);
  assert.ok(seen.opts.timeout>=8000);
});
