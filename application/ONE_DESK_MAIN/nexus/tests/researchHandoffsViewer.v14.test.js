'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const path=require('node:path');
const os=require('node:os');
const viewer=require('../institution/researchHandoffsViewer');
const canonical=JSON.parse(fs.readFileSync(viewer.RECORD,'utf8'));
const copy=()=>structuredClone(canonical);
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const req=(token='good')=>({socket:{remoteAddress:'127.0.0.1'},hostname:'127.0.0.1',protocol:'http',headers:{host:'127.0.0.1:3020',authorization:`Bearer ${token}`}});
function setup(){let route;const app={get(url,fn){assert.equal(url,'/api/governance/research-handoffs');route=fn;}};
 const ret=viewer.attach(app,{authorize:token=>token==='good'});assert.equal(ret.readOnly,true);return route;}
function call(route,request){const res={statusCode:200,headers:{},setHeader(n,v){this.headers[n]=v;return this},status(c){this.statusCode=c;return this},sendStatus(c){this.statusCode=c;return this},json(x){this.body=x;return this}};
 route(request,res);return res;}
test('imports exact real R4 transcript with validated text SHA-256 and honest scope',()=>{
 const s=viewer.loadRecord();assert.equal(s.stages.length,4);assert.deepEqual(s.stages.map(x=>x.name),['Rachel','Alpha','Sigma','Rachel']);
 assert.equal(s.state,'completed_unverified_research');assert.equal(s.sourceVerified,false);assert.equal(s.ownerSigned,false);
 assert.equal(s.trading,'OFF');assert.equal(s.liveTaskDispatch,false);assert.equal(s.empiricalResearchValidated,false);
 assert.equal(s.stages[0].sessionId,s.stages[3].sessionId);
 assert.ok(s.stages.every(x=>x.textHashMatches&&x.inputHashProvenance==='recorded_not_independently_recomputed'));
 assert.equal(s.stages[1].text,canonical.stages[1].text);assert.equal(s.stages[2].text,canonical.stages[2].text);
 assert.ok(s.stages[2].text.includes('lower confidence bound'));
});
test('refuses altered response even if other metadata is intact',()=>{
 const data=copy();data.stages[2].text+=' hallucination';assert.throws(()=>viewer.validate(data),/TEXT_HASH/);
});
test('refuses wrong stage ordering, missing stage, fake certified state and invented trading',()=>{
 const changes=[d=>d.stages.reverse(),d=>d.stages.pop(),d=>d.sourceVerified=true,d=>d.ownerSigned=true,d=>d.trading='ON',d=>d.state='validated',d=>d.stages[3].sessionId=d.stages[2].sessionId];
 for(const change of changes){const d=copy();change(d);assert.throws(()=>viewer.validate(d));}
});
test('requires same Rachel session and different Alpha/Sigma session; rejects invalid timestamps',()=>{
 const d=copy();d.stages[0].sessionId=d.stages[1].sessionId;assert.throws(()=>viewer.validate(d),/SESSION|CONTINUITY/);
 const e=copy();e.stages[1].completedAt='2026-01-01T00:00:00Z';assert.throws(()=>viewer.validate(e),/STAGE_TIME/);
});
test('refuses tampered bytes, oversized file or malformed JSON at source boundary',()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'luna-readonly-view-'));
 try{
  const file=path.join(tmp,'data.json');fs.writeFileSync(file,JSON.stringify(copy()));
  assert.throws(()=>viewer.loadRecord(file),/FILE_SHA/);
  fs.writeFileSync(file,'{');assert.throws(()=>viewer.loadRecord(file,sha('{')),SyntaxError);
  fs.writeFileSync(file,'a'.repeat(105*1024));assert.throws(()=>viewer.loadRecord(file),/FILE_SIZE/);
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
});
test('refuses access without local host or valid Owner token',()=>{
 const route=setup();
 assert.equal(call(route,req('bad')).statusCode,401);
 const missing=req();delete missing.headers.authorization;assert.equal(call(route,missing).statusCode,401);
 const remote=req();remote.socket.remoteAddress='192.168.1.10';assert.equal(call(route,remote).statusCode,403);
 const origin=req();origin.headers.origin='https://somewhere.example';assert.equal(call(route,origin).statusCode,403);
 const forwarded=req();forwarded.headers['x-forwarded-host']='malicious';assert.equal(call(route,forwarded).statusCode,403);
});
test('GET-only route returns original transcript to authenticated localhost Owner',()=>{
 const route=setup();const result=call(route,req());assert.equal(result.statusCode,200);assert.equal(result.headers['Cache-Control'],'no-store');
 assert.equal(result.headers['X-Content-Type-Options'],'nosniff');assert.equal(result.body.stages.length,4);
 assert.equal(result.body.stages[0].text,canonical.stages[0].text);
});
test('source mounts viewer only after existing governance Owner middleware, never publicly',()=>{
 const runtime=fs.readFileSync(path.join(__dirname,'..','governanceRuntime.js'),'utf8');
 const mount=runtime.indexOf("require('./institution/researchHandoffsViewer').attach");
 const guard=runtime.indexOf("app.use('/api/governance'");
 assert.ok(mount>guard);assert.equal(runtime.match(/researchHandoffsViewer/g).length,1);
 const server=fs.readFileSync(path.join(__dirname,'..','server.js'),'utf8');
 assert.ok(!server.includes('researchHandoffsViewer'));assert.ok(!server.includes('researchRecords'));
});
test('Mission Control renders agent strings as text only; supports full transcript and clear nonvalidation',()=>{
 const pub=path.join(__dirname,'..','public');const js=fs.readFileSync(path.join(pub,'research-handoffs.js'),'utf8');
 const html=fs.readFileSync(path.join(pub,'mission-control.html'),'utf8');const client=fs.readFileSync(path.join(pub,'mission-control.js'),'utf8');
 assert.ok(js.includes('textContent=String(value)'));assert.ok(!js.includes('innerHTML'));assert.ok(!js.includes('insertAdjacentHTML'));
 const receiptLink=html.match(/href="(\/research-handoffs-preview\.html)"/);
 assert.ok(receiptLink,'Mission Control links to the archived receipt viewer');
 const viewer=fs.readFileSync(path.join(pub,receiptLink[1].slice(1)),'utf8');
 assert.ok(viewer.includes('id="researchHandoffs"'));assert.ok(viewer.includes('research-handoffs.js'));
 assert.ok(viewer.includes('not empirical BTC evidence'));assert.ok(client.includes("fetchOwner('/api/governance/research-handoffs')"));
});
test('no new privileged routes or credentials shipped with pilot',()=>{
 const root=path.join(__dirname,'..');const server=fs.readFileSync(path.join(root,'server.js'),'utf8');
 assert.ok(!server.includes('institution/researchDispatch'));
 // Runtime tests create their own local state. Inspect the distribution's file inventory.
 const release=JSON.parse(fs.readFileSync(path.join(root,'..','RELEASE_SHA256.json'),'utf8'));
 assert.ok(Object.keys(release.files).length>100);
 assert.ok(!Object.keys(release.files).some(p=>/^nexus\/(?:\.owner|data)\//.test(p)));
 const view=fs.readFileSync(path.join(root,'institution','researchHandoffsViewer.js'),'utf8');
 assert.ok(!view.includes('app.post('));assert.ok(!view.includes('app.put('));assert.ok(!view.includes('app.delete('));
});
test('browser renderer preserves full observed text without evaluating markup',()=>{
 const vm=require('node:vm');
 class FakeNode{
  constructor(tag){this.tagName=tag;this.children=[];this.attributes={};this.open=false;this._text='';}
  set className(v){this._className=v;}get className(){return this._className;}
  set textContent(v){this._text=String(v);this.children=[];}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
  appendChild(c){this.children.push(c);return c;}
  replaceChildren(){this.children=[];this._text='';}
  setAttribute(k,v){this.attributes[k]=v;}
 }
 const ids=Object.fromEntries(['researchHandoffsStages','researchHandoffsDetails','researchHandoffsStatus'].map(id=>[id,new FakeNode('div')]));
 const document={createElement:tag=>new FakeNode(tag),getElementById:id=>ids[id]};
 const window={};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..','public','research-handoffs.js'),'utf8'),{window,document,Date,Intl});
 const data=viewer.loadRecord();assert.equal(window.LunaResearchHandoffs.render(data,{root:document}),true);
 assert.equal(ids.researchHandoffsStages.children.length,4);
 assert.ok(ids.researchHandoffsStages.textContent.includes('lower confidence bound'));
 assert.ok(ids.researchHandoffsStages.textContent.includes(data.stages[0].text));
 assert.ok(ids.researchHandoffsStages.textContent.includes(data.stages[3].text));
 assert.ok(ids.researchHandoffsStatus.textContent.includes('READ-ONLY'));
 for(const [i,d] of ids.researchHandoffsStages.children.entries()){
  assert.equal(d.tagName,'details');assert.equal(d.open,i===2||i===3);
 }
 const evil=structuredClone(data);evil.stages[0].text='<img src=x onerror=alert(1)> Test';
 window.LunaResearchHandoffs.render(evil,{root:document});
 assert.ok(ids.researchHandoffsStages.textContent.includes('<img src=x onerror=alert(1)>'));
 const all=[];function visit(n){all.push(n);for(const c of n.children)visit(c);}visit(ids.researchHandoffsStages);
 assert.equal(all.filter(x=>x.tagName==='img').length,0);
});
