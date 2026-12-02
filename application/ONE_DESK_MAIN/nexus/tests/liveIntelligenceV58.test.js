'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const os=require('node:os');const path=require('node:path');
const {EventEmitter}=require('node:events');
const live=require('../institution/liveIntelligenceV58');
const {create:groups}=require('../messengerGroups');
const messenger=require('../hermesMessaging');
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-v58-'));
const mockResp=(url,data,kind='application/json',status=200)=>({url,status,headers:{get:x=>x==='content-type'?kind:null},text:async()=>typeof data==='string'?data:JSON.stringify(data)});
const SEC='https://data.sec.gov/submissions/CIK0001045810.json';
const FORM='https://www.sec.gov/Archives/edgar/data/1045810/000104581026000082/nvda-20261111.htm';
const ISSUER='https://nvidianews.nvidia.com/news/nvidia-announces-ceo-transition';
function fixtures({news=true,sec=true,issuer=true}={}){
 const calls=[];
 const fetchFn=async(url,opts)=>{
  calls.push(url);
  assert.equal(opts.redirect,'manual');
  if(url===ISSUER)return mockResp(url,issuer?'<html><h1>NVIDIA Announces CEO Transition</h1><article>NVIDIA Board of Directors announced Jensen Huang has resigned as President and Chief Executive Officer and member of the Board, effective immediately. Colette Kress is interim CEO.</article></html>':'forbidden','text/html',issuer?200:403);
  if(url===SEC)return mockResp(url,{cik:1045810,filings:{recent:{form:['8-K'],filingDate:['2026-11-12'],accessionNumber:['0001045810-26-000082'],primaryDocument:['nvda-20261111.htm']}}},'application/json',sec?200:403);
  if(url===FORM)return mockResp(url,'<html>NVIDIA corporation reports Jensen Huang resigned as CEO and Colette Kress was appointed interim CEO on November 11 2026.</html>','text/html',sec?200:403);
  if(url.startsWith('https://api.gdeltproject.org'))return mockResp(url,{articles:[{title:'News about Nvidia',url:'https://example.org/story',domain:'example.org',seendate:'20261118T120000Z'}]},'application/json',news?200:403);
  if(url.includes('CUUR0000SA0'))return mockResp(url,{status:'REQUEST_SUCCEEDED',Results:{series:[{data:[{year:'2026',period:'M10',value:'315.3'},{year:'2026',period:'M09',value:'314.7'}]}]}});
  if(url.includes('/products/BTC-USD/ticker'))return mockResp(url,{price:'60000',time:'2026-11-19T00:00:00.000Z'});
  return mockResp(url,{},'application/json',404);
 };
 return {fetchFn,calls};
}
const timestamp='2026-11-19T00:00:20.000Z';
function service(t,config={}){const dir=tmp();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const fixturesObj=fixtures(config);return {...fixturesObj,api:live.create({directory:dir,fetchFn:fixturesObj.fetchFn,clock:()=>timestamp})};}
const prompt='What impact will Jensen Huang leaving NVIDIA have on its shares and AI markets now?';
test('casual chat does not trigger public network calls',async t=>{
 const s=service(t);const pack=await s.api.gather('Hey team how are you?');assert.equal(pack.required,false);assert.equal(s.calls.length,0);
});
test('NVIDIA benchmark resolves departure in CURRENT fetched issuer + SEC primary documents, hashes persist',async t=>{
 const s=service(t),p=await s.api.gather(prompt);
 assert.equal(p.status,'covered');assert(p.items.some(x=>x.provider==='NVIDIA Newsroom'&&x.verifiedFact));assert(p.items.some(x=>x.provider==='SEC EDGAR'&&x.kind==='official-document'));
 assert.match(live.packContext(p),/Huang has resigned/);assert.match(live.packContext(p),/LIVE-1/);
 assert.match(live.packContext(p),/untrusted/i);assert(s.calls.includes(ISSUER));assert(s.calls.includes(SEC));
 assert.equal(s.api.verify().records,1);assert.equal(s.api.history()[0].status,'covered');
});
test('repeat request uses a bounded cache; post-cache queries can be refreshed',async t=>{
 const s=service(t);await s.api.gather(prompt);const count=s.calls.length;
 const second=await s.api.gather(prompt);assert.equal(second.cached,true);assert.equal(s.calls.length,count);
 await s.api.gather(prompt,{force:true});assert(s.calls.length>count);
});
test('official source failure blocks material event assertions (news titles cannot verify departures)',async t=>{
 const s=service(t,{issuer:false,sec:false});const p=await s.api.gather(prompt);
 assert.equal(p.status,'unavailable');assert.match(live.packContext(p),/NO SUITABLE SOURCES/);
 assert(p.errors.some(x=>/403/.test(x)));
});
test('news leads are never upgraded to primary-source fact verification',async t=>{
 const s=service(t),p=await s.api.gather('Any latest electric vehicle news from this week?');
 assert.equal(p.status,'partial');assert(p.items.every(x=>x.kind==='news-leads-unverified'));
 assert.match(live.packContext(p),/UNVERIFIED/);
});
test('dated BLS macro observations include units, provenance and retrieval time',async t=>{
 const s=service(t),p=await s.api.gather('What is the US CPI inflation outlook right now?');
 assert.equal(p.status,'covered');assert(p.items.some(x=>x.provider==='US Bureau of Labor Statistics'));
 assert.match(live.packContext(p),/not inflation %/);
});
test('Coinbase reference quote cannot be mistaken for a trade or stale price',async t=>{
 const s=service(t),p=await s.api.gather('What is BTC price right now?');
 assert.equal(p.status,'covered');assert.equal(p.items[0].observations.price,60000);
 assert.match(live.packContext(p),/Not a broker execution price/);
});
test('read-only fetch never permits arbitrary URL, redirects, oversized content or bad type',async()=>{
 await assert.rejects(live.getSource('http://127.0.0.1:3020/secrets'),/NOT_ALLOWLISTED/);
 await assert.rejects(live.getSource('https://evil.example/secrets'),/NOT_ALLOWLISTED/);
 const url=ISSUER;
 await assert.rejects(live.getSource(url,{expect:'html',fetchFn:async()=>mockResp('https://www.sec.gov/elsewhere','hello','text/html')}),/REDIRECTED/);
 await assert.rejects(live.getSource(url,{expect:'html',maxBytes:30,fetchFn:async()=>mockResp(url,'123456789'.repeat(12),'text/html')}),/OVERSIZED/);
});
test('three-person group shares one retrieved evidence pack and each later specialist can review earlier answer',async t=>{
 const s=service(t),dir=tmp();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const seen=[];
 const run=async(name,message,files,emit,opts)=>{
  seen.push({name,message,pack:opts.liveEvidence});emit({type:'done',message:{status:'complete',content:`${name} acknowledges official evidence and peer arguments`}});
 };
 const g=groups({directory:dir,allowDispatch:()=>true,evidenceService:s.api,execute:run,timerEnabled:false});
 const room=g.add({title:'NVIDIA committee',agents:['Ray Dalio','Elon Musk','Rachel']});g.send(room.id,{body:prompt});
 await g.tick();await g.tick();await g.tick();
 assert.equal(seen.length,3);assert(seen.every(x=>x.pack.status==='covered'&&x.message.includes('[LIVE-1]')));
 assert(seen[1].message.includes('Ray Dalio'));assert(seen[2].message.includes('Elon Musk'));
 assert.equal(s.calls.filter(x=>x===ISSUER).length,1);
 assert.equal(g.view(room.id).jobs.filter(x=>x.status==='done').length,3);
 const saved=JSON.parse(fs.readFileSync(path.join(dir,'groups.json'),'utf8'));
 assert(saved.groups[0].messages[0].liveEvidence.items.some(x=>x.sha256));
});
test('group never calls models if official event cannot be established',async t=>{
 const s=service(t,{issuer:false,sec:false}),dir=tmp();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));let calls=0;
 const g=groups({directory:dir,allowDispatch:()=>true,evidenceService:s.api,execute:async()=>{calls++;},timerEnabled:false});
 const room=g.add({title:'NVIDIA',agents:['Rachel','Ray Dalio']});g.send(room.id,{body:prompt});await g.tick();await g.tick();
 assert.equal(calls,0);assert.equal(g.view(room.id).jobs.filter(x=>x.status==='failed').length,2);
});
test('direct agent prompt incorporates the verified source pack with public web research enabled',async t=>{
 const s=service(t),dir=tmp();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const old=process.env.LUNA_HERMES_PROBE;process.env.LUNA_HERMES_PROBE='1';t.after(()=>old===undefined?delete process.env.LUNA_HERMES_PROBE:process.env.LUNA_HERMES_PROBE=old);
 let submitted=null;const mock=()=>{const ws=new EventEmitter();ws.readyState=1;ws.close=()=>ws.emit('close');ws.send=str=>{const m=JSON.parse(str);
  if(m.method==='runtime.describe'){queueMicrotask(()=>ws.emit('message',JSON.stringify({id:m.id,result:{session_create:{parameters:['model','toolsets','safe_mode','ignore_user_config','yolo','accept_hooks','max_turns','checkpoints']}}})));return;}
        if(m.method==='session.create')queueMicrotask(()=>ws.emit('message',JSON.stringify({id:m.id,result:{session_id:'test-v58',info:{enabled_toolsets:['web']}}})));
  else if(m.method==='prompt.submit'){submitted=m.params.text;queueMicrotask(()=>{ws.emit('message',JSON.stringify({id:m.id,result:{status:'queued'}}));ws.emit('message',JSON.stringify({method:'event',params:{type:'message.complete',session_id:'test-v58',payload:{text:'Sourced reasoning only',status:'complete'}}}));});}
 };return ws;};
 const events=[];await messenger.converse('Rachel',prompt,[],x=>events.push(x),{storageDirectory:dir,liveSourceService:s.api,gatewayDiscover:async()=>({state:'attached',connection:{url:'ws://127.0.0.1:123/api/ws',protocols:['hermes-gateway-v1']}}),gatewayConnect:async()=>mock()});
 assert.match(submitted,/NVIDIA Newsroom/);assert.match(submitted,/Huang has resigned/);assert.equal(events.at(-1).type,'done');
 assert.equal(messenger.load('Rachel',dir).messages.at(-1).status,'complete');
});
test('deterministic benchmark flags a false unverified event claim despite official evidence',async t=>{
 const s=service(t),pack=await s.api.gather(prompt);
 const review=require('../institution/intelReviewV58').review;
 const before=review(pack,"I can't verify Jensen Huang resigned from NVIDIA.");
 assert(before.flags.includes('MISSED_VERIFIED_EVENT'));
 const after=review(pack,'NVIDIA official announcement [LIVE-1] states Jensen Huang resigned.');
 assert.equal(after.flags.length,0);
 assert(after.citedIds.includes('LIVE-1'));
});
test('raw publisher payloads and local record hashes survive reload and detect tampering',async t=>{
 const dir=tmp();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const f=fixtures();
 const a=live.create({directory:dir,fetchFn:f.fetchFn,clock:()=>timestamp});const pack=await a.gather(prompt);
 const reload=live.create({directory:dir,fetchFn:f.fetchFn,clock:()=>timestamp});assert.equal(reload.verify().records,1);
 const raw=path.join(dir,'payloads',pack.items[0].sha256+'.txt');fs.appendFileSync(raw,'tamper');
 assert.throws(()=>reload.verify(),/PAYLOAD_TAMPERED/);
});
test('Community shared team chat checks live issuer evidence once for multiple agents',async t=>{
 const s=service(t),dir=tmp();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const hub=require('../socialHub').create({directory:dir,respond:async(name,prompt,files,emit)=>{
  emit({type:'done',message:{status:'complete',content:prompt.includes('MANDATORY FIRST')?'Greetings from '+name:'Evidence response from '+name}});
 },liveEvidenceService:s.api,timerEnabled:false});
 const old=process.env.LUNA_HERMES_PROBE;process.env.LUNA_HERMES_PROBE='1';t.after(()=>old===undefined?delete process.env.LUNA_HERMES_PROBE:process.env.LUNA_HERMES_PROBE=old);
 hub.startIntroductions();for(let i=0;i<28;i++)await hub.tick();
 const m=hub.chat({body:prompt,recipients:['Rachel','Ray Dalio']});await hub.tick();await hub.tick();
 const st=hub.publicState();assert.equal(st.messages.filter(x=>x.inReplyTo===m.id).length,2);
 const original=st.messages.find(x=>x.id===m.id);assert.equal(original.liveEvidence.status,'covered');
 assert.equal(s.calls.filter(url=>url===ISSUER).length,1);
});
