'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {meetingSessions}=require('../meetingSessionsGD8'),{issues}=require('../public/paper-bracket-gd8');
test('GD08 points out both invalid screenshot values and supports an equity-dependent size limit',()=>{
 const b={notionalUsd:250000,stopPct:15,targetPct:15,holdHours:120};
 assert.deepEqual(issues(b).map(p=>p.field),['notionalUsd','stopPct']);
 assert.equal(issues({...b,notionalUsd:500,stopPct:2},100000).length,0);
 assert.equal(issues({...b,notionalUsd:10000,stopPct:10},100000)[0].field,'notionalUsd');
});
test('GD08 remembers only local meeting permissions, restores them after restart, and revokes on lock',()=>{
 const file=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'gd8-')),'sessions.json'),key='synthetic-test-only';
 let service=meetingSessions(file,key),cookie='',status,payload;
 function call(path,method,auth,origin='http://127.0.0.1:3000'){
  status=0;const req={path,method,protocol:'http',headers:{cookie,host:'127.0.0.1:3000',origin,authorization:auth}};
  const res={cookie:(name,v,o)=>{assert.ok(o.httpOnly);assert.equal(o.sameSite,'strict');cookie=name+'='+v;},json:x=>{payload=x;status=200;},sendStatus:x=>status=x};
  service.handle(req,res,()=>status=204,x=>x===key);return status;
 }
 assert.equal(call('/gd8/session','POST','Bearer invalid'),401);
 assert.equal(call('/gd8/session','POST','Bearer '+key),200);const copy=cookie;
 assert.ok(!fs.readFileSync(file,'utf8').includes(copy.split('=')[1]));
 service=meetingSessions(file,key);call('/gd8/session','GET');assert.ok(payload.unlocked);
 for(const route of ['/gd07/board-paper','/gd71/meeting-ticket'])assert.equal(call(route,'POST'),204);
 assert.equal(call('/gd07/operations','POST'),401);assert.equal(call('/gd07/board-paper','POST',undefined,'http://untrusted.invalid'),401);
 call('/gd8/session','DELETE');cookie=copy;assert.equal(call('/gd07/board-paper','POST'),401);
});
