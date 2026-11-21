'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const probe=require('../hermesGatewayProbe');
const tradingDesk=require('../tradingDesk');
const paper=require('../deskPaper');
const deskAgents=require('../deskAgents');

test('H1A localOnly is exported and remains middleware',()=>{
 assert.equal(typeof probe.localOnly,'function', 'Express crashes if localOnly is undefined');
 const req={socket:{remoteAddress:'127.0.0.1'},hostname:'127.0.0.1',headers:{},protocol:'http',host:'127.0.0.1'};
 let nextCalls=0;
 const res={setHeader(){},sendStatus(code){throw Error('Denied local request '+code);}};
 probe.localOnly(req,res,()=>nextCalls++);
 assert.equal(nextCalls,1);
});

test('Trading Desk mounts defined middleware and all routes without Express startup crash',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'luna-v19-startup-'));
 try {
  const mounts=[],paths=[];
  const app={
   use(route,fn){assert.equal(typeof fn,'function','Router.use() requires a middleware function: '+route);mounts.push(route);},
   get(route,fn){assert.equal(typeof fn,'function');paths.push('GET '+route);},
   post(route,fn){assert.equal(typeof fn,'function');paths.push('POST '+route);}
  };
  const simulatedPaper=paper.create({file:path.join(tmp,'paper.json')});
  const simulatedAgent=deskAgents.create({file:path.join(tmp,'agents.json'),runner:async()=>{throw Error('Offline test: no live agent');}});
  tradingDesk.attach(app,{paper:simulatedPaper,agent:simulatedAgent,notes:tradingDesk.makeNotes(path.join(tmp,'notes.json'))});
  assert.ok(mounts.includes('/api/trading-desk'));
  assert.ok(paths.includes('GET /api/trading-desk'));
  assert.ok(paths.includes('GET /api/trading-desk/asset/:id'));
  assert.ok(paths.includes('POST /api/trading-desk/paper/order'));
  assert.ok(!paths.some(x=>x.includes('/exchange')),'Live order routes forbidden');
 } finally {fs.rmSync(tmp,{force:true,recursive:true});}
});
