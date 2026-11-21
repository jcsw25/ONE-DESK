'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const gateway=require('../hermesGatewayProbe');
const frontend=require('../public/hermes-readiness-v57');
const preflight=require('../../scripts/v57-gateway-preflight');
const root=path.join(__dirname,'../..');
const env={LUNA_HERMES_AUTO_ATTACH:'1',LOCALAPPDATA:'C:\\Users\\User\\AppData\\Local'};
const cli='C:\\Users\\User\\AppData\\Local\\hermes\\bin\\hermes.exe';
const opts={platform:'win32',exists:p=>p===cli};
const connection={url:'ws://127.0.0.1:65036/api/ws',protocols:['hermes-gateway-v1','hermes-gateway-ticket.shortlivedXYZ']};
test('v5.7 auto-detects the Owner-approved per-user CLI; never searches arbitrary PATH',()=>{
 const selected=gateway.autoAttach(env,opts);
 assert.equal(selected.LUNA_HERMES_ATTACH_EXE,cli);
 assert.deepEqual(JSON.parse(selected.LUNA_HERMES_ATTACH_ARGS_JSON),['gateway','attach','--json']);
 assert.ok(gateway.hasAttachConfig(env,opts));
 assert.equal(gateway.autoAttach({...env,LUNA_HERMES_AUTO_ATTACH:'0'},opts),null);
 assert.equal(gateway.autoAttach({...env,LOCALAPPDATA:'\\\\server\\share'},opts),null);
 assert.equal(gateway.autoAttach({...env,LOCALAPPDATA:'C:relative'},opts),null);
 assert.equal(gateway.autoAttach(env,{...opts,exists:()=>false}),null);
 assert.equal(gateway.autoAttach(env,{...opts,platform:'linux'}),null);
});
test('v5.7 auto attach actually invokes only gateway attach and keeps tickets in memory',async()=>{
 let executed;
 const found=await gateway.discover(env,async(exe,args,opts)=>{executed={exe,args,opts};return {stdout:JSON.stringify({...connection,state:'ready'})};},opts);
 assert.deepEqual(executed.args,['gateway','attach','--json']);
 assert.equal(executed.exe,cli);
 assert.equal(found.state,'attached');
 assert.deepEqual(found.connection,connection);
 assert.ok(!JSON.stringify(executed).includes('shortlivedXYZ'));
});
test('v5.7 Messenger unlocks when configured AND authenticated gateway capability is reachable',()=>{
 assert.deepEqual(frontend.evaluate({configured:true},{state:'reachable',sessionCreateAdvertised:true},true),{configured:true,connected:true});
 assert.deepEqual(frontend.evaluate({enabled:true},{state:'reachable',sessionCreateAdvertised:true},true),{configured:true,connected:true});
 assert.equal(frontend.evaluate({configured:true},{state:'unavailable'},false).connected,false);
 assert.equal(frontend.evaluate({configured:false},{state:'reachable'},true).connected,false);
 assert.equal(frontend.evaluate({configured:true},{state:'reachable',sessionCreateAdvertised:false},true).connected,false);
 assert.equal(frontend.evaluate({configured:true},{state:'reachable',sessionCreateAdvertised:true},false).connected,false);
});
test('v5.7 browser imports shared readiness contract before messenger and has cache-busting version',()=>{
 const html=fs.readFileSync(path.join(root,'nexus/public/messaging.html'),'utf8');
 const client=fs.readFileSync(path.join(root,'nexus/public/messaging.js'),'utf8');
 const server=fs.readFileSync(path.join(root,'nexus/hermesMessaging.js'),'utf8');
 assert.ok(html.indexOf('hermes-readiness-v57.js?v=57')<html.indexOf('messaging.js?v=57'));
 assert.match(client,/LunaHermesReadiness\.evaluate\(healthCheck,detail,g\.ok\)/);
 assert.match(server,/res\.json\(\{configured, enabled:configured/);
 assert.match(client,/setInterval\(\(\)=>void gateway\(\),15000\)/);
});
test('v5.7 preflight only verifies gateway, never submits a paid model prompt',async()=>{
 let done=false;
 const result=await preflight.check({configured:()=>true,discover:async()=>({state:'attached',connection}),probe:async()=>{done=true;return {state:'reachable',sessionCreateAdvertised:true};}});
 assert.ok(done);assert.equal(result.status,'HERMES_GATEWAY_READY');
 assert.ok(!JSON.stringify(result).includes(connection.protocols[1]));
 assert.equal((await preflight.check({configured:()=>false})).status,'NO_LOCAL_HERMES_CLI');
 assert.equal((await preflight.check({configured:()=>true,discover:async()=>{const e=Error('secret');e.stage='attach_command';throw e;}})).status,'HERMES_ATTACH_FAILED');
});
test('v5.7 safely refuses malformed attach output and no automatic gateway start',async()=>{
 await assert.rejects(gateway.discover(env,async()=>({stdout:JSON.stringify({...connection,state:'not_ready'})}),opts),e=>e.stage==='gateway_not_ready');
 const launcher=fs.readFileSync(path.join(root,'START_LUNADESK_HERMES.bat'),'utf8');
 assert.match(launcher,/set LUNA_HERMES_AUTO_ATTACH=1/);
 assert.match(launcher,/node scripts\\v57-gateway-preflight\.js/);
 assert.doesNotMatch(launcher,/hermes gateway ensure|hermes pm install|gateway recover/);
});
