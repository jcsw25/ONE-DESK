'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const base=path.join(__dirname,'..','..');
const archived=path.join(__dirname,'fixtures','legacy-releases','desktop');
const src=fs.readFileSync(path.join(archived,'START_LUNA_DESK.bat'),'utf8');
const demo=fs.readFileSync(path.join(archived,'START_LUNA_DESK_DEMO.bat'),'utf8');
test('current one-click launcher selects live reference data and disables real trading',()=>{
 const alias=fs.readFileSync(path.join(base,'START_LUNA_DESK.bat'),'utf8');
 assert.match(alias,/call "%~dp0START_ONE_DESK_V800\.bat"/i);
 const actual=fs.readFileSync(path.join(base,'START_ONE_DESK_V800.bat'),'utf8');
 for(const flag of ['set MOCK=0','set LUNA_DESK_OFFLINE=0','set SOLAR_PUBLIC_QUOTES=1','set LUNA_DESK_NO_REAL_TRADING=1'])assert.ok(actual.includes(flag),flag);
 assert.match(actual,/Get-NetTCPConnection -LocalPort 3020/);assert.match(actual,/node server\.js/);
});
test('archived desktop launcher selects ONLY real market sources',()=>{
 for(const flag of ['set MOCK=0','set LUNA_DESK_OFFLINE=0','set SOLAR_PUBLIC_QUOTES=1','set LUNA_DESK_LAUNCH=live'])assert.ok(src.includes(flag),flag);
 assert.doesNotMatch(src,/set MOCK=1|set LUNA_DESK_OFFLINE=1|set LUNA_DESK_LAUNCH=demo/);
 assert.match(src,/Get-NetTCPConnection -LocalPort 3020/);
 assert.match(src,/print-agent-readiness\.js/);
 assert.match(src,/open-browser\.ps1/);
});
test('archived demonstration is explicitly separated and labelled',()=>{
 assert.match(demo,/set MOCK=1/);assert.match(demo,/set LUNA_DESK_OFFLINE=1/);
 assert.match(demo,/DEMONSTRATION MODE/);
});
test('private chat UI refuses to label missing Ollama as connected',()=>{
 const js=fs.readFileSync(path.join(base,'nexus','public','agentChat.js'),'utf8');
 assert.match(js,/runtime-readiness/);assert.match(js,/model_missing/);assert.match(js,/send\.disabled=true/);
});
test('Mission Control has real backend readiness, public quote pulse, and a separate model inference check',()=>{
 const html=fs.readFileSync(path.join(base,'nexus','public','mission-control.html'),'utf8');
 const js=fs.readFileSync(path.join(base,'nexus','public','live-readiness.js'),'utf8');
 assert.match(html,/id="liveReadiness"/);assert.match(html,/live-readiness\.js/);assert.match(js,/\/api\/runtime-readiness/);
 assert.match(js,/q\.state==='fresh'/);assert.match(js,/\/api\/runtime-readiness\/inference/);
 assert.doesNotMatch(js,/Math\.random\(|mockData/);
});
test('local-only readiness API distinguishes installed model from successful inference, and synthetic vs live feeds',async()=>{
 const {attach}=require('../runtimeReadiness');let get,post,guards=[];
 const routes={get(path,...args){if(path==='/api/runtime-readiness')get=args;},post(path,...args){if(path.endsWith('/inference'))post=args;}};
 let probes=[];
 attach(routes,{checker:async options=>{probes.push(options);return {model:'fixture',status:options.inference?'ready':'not_tested'};},quoteReader:()=>[{product:'BTC-USD',state:'fresh',quote:{price:90000}}]});
 const request={socket:{remoteAddress:'127.0.0.1'},hostname:'127.0.0.1',headers:{host:'127.0.0.1:3020'},protocol:'http'};
 const makeRes=()=>({headers:{},statusCode:200,setHeader(k,v){this.headers[k]=v;},sendStatus(n){this.statusCode=n;return this;},json(j){this.body=j;return this;},status(n){this.statusCode=n;return this;}});
 const prev={MOCK:process.env.MOCK,LUNA_DESK_OFFLINE:process.env.LUNA_DESK_OFFLINE,SOLAR_PUBLIC_QUOTES:process.env.SOLAR_PUBLIC_QUOTES};
 try{
  process.env.MOCK='0';process.env.LUNA_DESK_OFFLINE='0';process.env.SOLAR_PUBLIC_QUOTES='1';
  let r=makeRes();get[0](request,r,()=>get[1](request,r));await new Promise(resolve=>setImmediate(resolve));
  assert.equal(r.body.mode,'LIVE');assert.equal(r.body.syntheticCandles,false);assert.equal(r.body.ollama.status,'not_tested');assert.equal(r.body.quotes[0].quote.price,90000);
  r=makeRes();post[0](request,r,()=>post[1](request,r));await new Promise(resolve=>setImmediate(resolve));
  assert.equal(r.body.status,'ready');assert.deepEqual(probes.map(x=>x.inference),[false,true]);
  r=makeRes();get[0]({...request,headers:{...request.headers,origin:'https://bad.example'}},r,()=>get[1](request,r));assert.equal(r.statusCode,403);
  process.env.MOCK='1';r=makeRes();get[0](request,r,()=>get[1](request,r));await new Promise(resolve=>setImmediate(resolve));assert.equal(r.body.mode,'DEMO');assert.deepEqual(r.body.quotes,[]);
 }finally{for(const k of Object.keys(prev)){if(prev[k]===undefined)delete process.env[k];else process.env[k]=prev[k];}}
});
test('owner can explicitly select an installed model; cannot select an unlisted model',async()=>{
 const {choose}=require('../scripts/select-agent-model');const d=fs.mkdtempSync(path.join(os.tmpdir(),'luna-select-')),configPath=path.join(d,'config.json');
 try{
  const req=async()=>Response.json({models:[{name:'model-one:8b'},{name:'model-two:14b'}]});
  let r=await choose({request:req,ask:async()=> '3',output:()=>{},configPath});assert.equal(r.changed,false);assert.equal(fs.existsSync(configPath),false);
  r=await choose({request:req,ask:async()=> '2',output:()=>{},configPath});assert.equal(r.changed,true);assert.equal(JSON.parse(fs.readFileSync(configPath)).model,'model-two:14b');
 }finally{fs.rmSync(d,{recursive:true,force:true});}
});
