'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const h2=require('../institution/h2ResearchV50');
const root=path.resolve(__dirname,'../..');
test('H2 pilot endpoints register on localhost middleware without broad or exchange routes',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'luna-h2-routes-'));
 try{const routes=new Map();let prefix=null,guard=null;
 const app={use(p,fn){prefix=p;guard=fn;},get(p,fn){routes.set('GET '+p,fn);},post(p,fn){routes.set('POST '+p,fn);}};
 const s=h2.create({directory:dir});h2.attach(app,{service:s});
 assert.equal(prefix,'/api/h2-v50');assert.equal(typeof guard,'function');
 assert.ok(routes.has('GET /api/h2-v50/verify'));assert.ok(routes.has('POST /api/h2-v50/tasks/:id/start'));
 assert.ok(![...routes.keys()].some(k=>/(order|wallet|exchange|key|transaction)/i.test(k)));
 let next=false;const headers={};const res={setHeader:(k,v)=>headers[k]=v,sendStatus:(code)=>code};
 guard({hostname:'evil.site',socket:{remoteAddress:'203.0.113.5'},headers:{},protocol:'http'},res,()=>next=true);assert.equal(next,false);
 guard({hostname:'127.0.0.1',socket:{remoteAddress:'127.0.0.1'},headers:{origin:'http://evil.site',host:'127.0.0.1:3020'},protocol:'http'},res,()=>next=true);assert.equal(next,false);
 guard({hostname:'127.0.0.1',socket:{remoteAddress:'127.0.0.1'},headers:{origin:'http://127.0.0.1:3020',host:'127.0.0.1:3020'},protocol:'http'},res,()=>next=true);assert.equal(next,true);
 let body=null;await routes.get('GET /api/h2-v50/status')({}, {setHeader(){},json:x=>body=x,status(){return this;}});assert.equal(body.trading,'OFF');
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('v5 browser and original Messenger retain their identities and tool truth boundary',()=>{
 const html=fs.readFileSync(path.join(root,'nexus/public/research-pilot-v50.html'),'utf8');
 const js=fs.readFileSync(path.join(root,'nexus/public/research-pilot-v50.js'),'utf8');
 const server=fs.readFileSync(path.join(root,'nexus/server.js'),'utf8');
 assert.match(html,/Research with receipts/);assert.match(html,/(?:Luna Desk|ONE DESK) retrieves and calculates the evidence/);assert.match(html,/No live orders/);
 assert.match(js,/textContent/);assert.match(js,/window.confirm/);assert.match(js,/START ONE RESEARCH PILOT/);
 assert.match(server,/h2ResearchV50/);assert.match(server,/hermesMessaging/);
 assert.ok(fs.existsSync(path.join(root,'nexus/public/messaging.html')));
 assert.match(fs.readFileSync(path.join(root,'nexus/hermesMessaging.js'),'utf8'),/readSharedMemory/);
});
