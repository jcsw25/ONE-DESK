'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const v51=require('../institution/researchMissionsV51');
const h2=require('../institution/h2ResearchV50');
function temp(){return fs.mkdtempSync(path.join(os.tmpdir(),'luna-v51-'));}
function clean(d){fs.rmSync(d,{recursive:true,force:true});}
const numeric={title:'Statistical sensitivity exercise',question:'What population descriptive statistics do these values support, and which inferences are unwarranted?',mode:'numeric-check',values:[4,7,9,10,15]};
const company={title:'NVIDIA public filing review',question:'Assess year-over-year revenue from official SEC FY2025 data, peer critique and limitations.',mode:'nvidia-sec-fy2025'};
const sec={cik:1045810,facts:{'us-gaap':{RevenueFromContractWithCustomerExcludingAssessedTax:{units:{USD:[
 {start:'2024-01-29',end:'2025-01-26',val:130497000000,form:'10-K',filed:'2025-02-26',accn:'sample-2025'},
 {start:'2023-01-29',end:'2024-01-28',val:60922000000,form:'10-K',filed:'2025-02-26',accn:'sample-2024'}]}}}}};
const fakeFetch=async()=>({status:200,url:h2.URL,headers:{get:()=> 'application/json'},arrayBuffer:async()=>Buffer.from(JSON.stringify(sec))});
function enabled(fn){const a=process.env.LUNA_HERMES_PROBE,b=process.env.LUNA_HERMES_ATTACH_EXE;
 process.env.LUNA_HERMES_PROBE='1';process.env.LUNA_HERMES_ATTACH_EXE='C:\\MyExistingHermes\\hermes.exe';
 return Promise.resolve().then(fn).finally(()=>{if(a===undefined)delete process.env.LUNA_HERMES_PROBE;else process.env.LUNA_HERMES_PROBE=a;if(b===undefined)delete process.env.LUNA_HERMES_ATTACH_EXE;else process.env.LUNA_HERMES_ATTACH_EXE=b;});}
function fakeRun(log){return async(name,prompt,files,emit,opts)=>{
 assert.deepEqual(files,[]);assert.equal(opts.safeResearchOnly,true);assert.equal(opts.initiator,'owner');assert.ok(opts.storageDirectory.includes('hermes-sessions'));
 assert.match(prompt,/EVIDENCE ID/);assert.match(prompt,/Trading is OFF/);assert.ok(prompt.length<6000);
 log.push({name,prompt});emit({type:'start'});emit({type:'done',message:{id:'hermes-'+log.length,status:'complete',content:`${name} reviewed the supplied evidence ID and identified uncertainty in the interpretation.`}});
};}
test('exactly four named, authorised specialists per evidence method; Hale excluded',()=>{
 assert.deepEqual(v51.PLANS['numeric-check'].map(p=>p.agent),['Ethan','Sigma','Axiom','Rachel']);
 assert.deepEqual(v51.PLANS['nvidia-sec-fy2025'].map(p=>p.agent),['Sophia','Lucas','Victor','Rachel']);
 assert.equal(Object.values(v51.PLANS).flat().some(p=>p.agent==='Hale'),false);
});
test('draft is free; approval literal, Hermes config and bounded inputs are enforced',async()=>{
 const dir=temp();try{
 const s=v51.create({directory:dir});const t=s.createMission(numeric);assert.equal(t.status,'draft');
 await assert.rejects(()=>s.start(t.id,'maybe'),/EXPLICIT_OWNER_CONFIRMATION_REQUIRED/);
 await assert.rejects(()=>s.start(t.id,v51.APPROVAL),/HERMES_NOT_CONFIGURED/);
 assert.equal(s.get(t.id).attempts,0);assert.equal(s.get(t.id).responses.length,0);
 assert.throws(()=>s.createMission({...numeric,mode:'https://arbitrary.example.org'}),/UNSUPPORTED_MISSION_METHOD/);
 assert.throws(()=>s.createMission({...numeric,values:[1,Infinity]}),/INVALID_NUMERIC_INPUT/);
 assert.throws(()=>s.createMission({...numeric,values:[1,2],title:'Hi'}),/INVALID_MISSION_TITLE/);
 assert.equal(s.status().trading,'OFF');assert.equal(s.status().ownerSigned,false);
 }finally{clean(dir);}
});
test('four sequential real-observed completion packets, distinct agents and no auto-replay; persistence',async()=>enabled(async()=>{
 const dir=temp();try{const calls=[];const s=v51.create({directory:dir,modelRun:fakeRun(calls)});const t=s.createMission(numeric);
 const done=await s.start(t.id,v51.APPROVAL);assert.equal(done.status,'complete');assert.equal(calls.length,4);
 assert.deepEqual(calls.map(x=>x.name),['Ethan','Sigma','Axiom','Rachel']);
 assert.equal(calls[0].prompt.includes('Sigma observed'),false);assert.equal(calls[1].prompt.includes('Ethan observed'),false);
 assert.ok(calls[2].prompt.includes('Ethan observed'));assert.ok(calls[3].prompt.includes('Axiom observed'));
 assert.equal(done.evidence.result.statistics.mean,9);assert.equal(done.receipt.actualProvider,'UNVERIFIED');
 assert.equal(s.verify().chainVerified,true);assert.equal(s.verify().missions,1);
 const reload=v51.create({directory:dir});assert.equal(reload.get(t.id).status,'complete');
 await assert.rejects(()=>reload.start(t.id,v51.APPROVAL),/MISSION_ALREADY_ATTEMPTED_OR_UNSAFE_TO_REPLAY/);
 }finally{clean(dir);}
}));
test('SEC source is locally checked, stored and source hash verified before model responses',async()=>enabled(async()=>{
 const dir=temp();try{const calls=[];const s=v51.create({directory:dir,fetcher:fakeFetch,modelRun:fakeRun(calls)});
 const t=s.createMission(company),done=await s.start(t.id,v51.APPROVAL);
 assert.equal(done.status,'complete');assert.equal(done.evidence.result.reported.fy2025,130497000000);
 assert.equal(done.evidence.source.domain,'data.sec.gov');assert.deepEqual(calls.map(x=>x.name),['Sophia','Lucas','Victor','Rachel']);
 const raw=path.join(dir,'sources',done.evidence.source.contentSha256+'.json');assert.ok(fs.existsSync(raw));
 fs.appendFileSync(raw,' ');assert.throws(()=>v51.create({directory:dir}),/MISSION_SOURCE_TAMPERED/);
 }finally{clean(dir);}
}));
test('HTTP 403 leaves source task blocked without inventing findings or model calls',async()=>enabled(async()=>{
 const dir=temp();try{const calls=[];const s=v51.create({directory:dir,fetcher:async()=>({status:403}),modelRun:fakeRun(calls)});
 const t=s.createMission(company),r=await s.start(t.id,v51.APPROVAL);assert.equal(r.status,'blocked');assert.equal(r.error,'OFFICIAL_SOURCE_UNAVAILABLE');assert.equal(r.evidence,null);assert.equal(calls.length,0);
 assert.equal(s.verify().chainVerified,true);
 }finally{clean(dir);}
}));
test('missing start or done receipt fails closed with retained evidence and no replay',async()=>enabled(async()=>{
 const dir=temp();try{const s=v51.create({directory:dir,modelRun:async(_n,_p,_f,emit)=>emit({type:'done',message:{id:'unknown',status:'complete',content:'not admitted'}})});
 const t=s.createMission(numeric),r=await s.start(t.id,v51.APPROVAL);assert.equal(r.status,'blocked');assert.equal(r.error,'HERMES_STAGE_COMPLETION_UNATTESTED');assert.equal(r.responses.length,0);
 assert.ok(r.evidence);await assert.rejects(()=>s.start(t.id,v51.APPROVAL),/MISSION_ALREADY_ATTEMPTED_OR_UNSAFE_TO_REPLAY/);
 }finally{clean(dir);}
}));
test('a failed later stage retains earlier real responses and does not fake a completed mission',async()=>enabled(async()=>{
 const dir=temp();try{let calls=0;const s=v51.create({directory:dir,modelRun:async(name,prompt,files,emit,opts)=>{
 calls++;emit({type:'start'});if(calls===3)throw Error('Gateway unavailable');emit({type:'done',message:{id:'hermes-'+name,status:'complete',content:'Evidence reviewed; assumptions and caveats noted.'}});
 }});const t=s.createMission(numeric),r=await s.start(t.id,v51.APPROVAL);
 assert.equal(r.status,'blocked');assert.equal(r.responses.length,2);assert.equal(r.receipt,null);assert.equal(s.verify().chainVerified,true);
 assert.equal(v51.create({directory:dir}).get(t.id).responses.length,2);
 }finally{clean(dir);}
}));
test('start on interrupted record after application restart never replays paid work',async()=>enabled(async()=>{
 const dir=temp();try{const s=v51.create({directory:dir});const t=s.createMission(numeric);
 const raw=JSON.parse(fs.readFileSync(path.join(dir,'missions.json'),'utf8'));
 raw.missions[0].status='running';raw.missions[0].digest=require('node:crypto').createHash('sha256').update(JSON.stringify(Object.fromEntries(Object.entries(raw.missions[0]).filter(([key])=>key!=='digest')))).digest('hex');
 fs.writeFileSync(path.join(dir,'missions.json'),JSON.stringify(raw));
 const resumed=v51.create({directory:dir});assert.equal(resumed.get(t.id).status,'interrupted');await assert.rejects(()=>resumed.start(t.id,v51.APPROVAL),/MISSION_ALREADY_ATTEMPTED_OR_UNSAFE_TO_REPLAY/);
 }finally{clean(dir);}
}));
test('tampered event chain, response text, or task record blocks store',async()=>enabled(async()=>{
 const dir=temp();try{const s=v51.create({directory:dir,modelRun:fakeRun([])});const t=s.createMission(numeric);await s.start(t.id,v51.APPROVAL);
 const file=path.join(dir,'missions.json'),original=fs.readFileSync(file,'utf8');let raw=JSON.parse(original);
 raw.events[0].digest='forged';fs.writeFileSync(file,JSON.stringify(raw));assert.throws(()=>v51.create({directory:dir}),/MISSION_JOURNAL_TAMPERED/);
 raw=JSON.parse(original);raw.missions[0].responses[0].text='hacked';fs.writeFileSync(file,JSON.stringify(raw));assert.throws(()=>v51.create({directory:dir}),/MISSION_RECORD_TAMPERED|MISSION_RESPONSE_TAMPERED/);
 }finally{clean(dir);}
}));
test('routes are mounted, owner-confirmed and browser-only with zero Hermes and trading assertions',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../server.js'),'utf8');const ui=fs.readFileSync(path.join(__dirname,'../public/research-missions-v51.html'),'utf8');
 assert.match(src,/researchMissionsV51'\)\.attach\(app\)/);assert.match(ui,/research-missions-v51\.js/);
 const code=fs.readFileSync(path.join(__dirname,'../institution/researchMissionsV51.js'),'utf8');
 assert.match(code,/localOnly/);assert.match(code,/safeResearchOnly:true/);assert.doesNotMatch(code,/placeOrder\(|wallet\.sign|sendTransaction/);
});
test('memory lookup shares verified evidence identifiers only, and rejects corrupted records',async()=>enabled(async()=>{
 const dir=temp();try{const s=v51.create({directory:dir,modelRun:fakeRun([])});
 const t=s.createMission(numeric);assert.deepEqual(v51.readSharedMemory('statistics',{directory:dir}),[]);
 await s.start(t.id,v51.APPROVAL);
 const memo=s.memory('statistics');assert.equal(memo.length,1);assert.equal(memo[0].agentReceipts.length,4);
 const shared=v51.readSharedMemory('statistics',{directory:dir});assert.equal(shared.length,1);
 assert.deepEqual(Object.keys(shared[0]).sort(),['agentCount','at','evidenceId','evidenceSha256','missionId','source'].sort());
 assert.equal(JSON.stringify(shared).includes('Ethan reviewed'),false);
 const p=path.join(dir,'missions.json'),raw=JSON.parse(fs.readFileSync(p,'utf8'));
 raw.events[0].digest='forged';fs.writeFileSync(p,JSON.stringify(raw));assert.deepEqual(v51.readSharedMemory('statistics',{directory:dir}),[]);
 }finally{clean(dir);}
}));
test('v5.1 HTTP handlers expose status and saved-record lookup using a supplied service',async()=>{
 const dir=temp();try{const service=v51.create({directory:dir});const routes=new Map(),middlewares=[];
 const app={use:(name,fn)=>middlewares.push({name,fn}),get:(name,fn)=>routes.set('GET '+name,fn),post:(name,fn)=>routes.set('POST '+name,fn)};
 v51.attach(app,{service});assert.equal(middlewares[0].name,'/api/research-missions-v51');
 const run=async(method,uri,body={},query={})=>{
  let statusCode=200,payload=null;
  const res={setHeader(){},status(x){statusCode=x;return res;},json(x){payload=x;return res;}};
  await routes.get(method+' /api/research-missions-v51/'+uri)({body,query,params:{}},res);
  return {statusCode,payload};
 };
 assert.equal((await run('GET','status')).payload.modelCallsPerMission,4);
 const draft=await run('POST','missions',numeric);assert.equal(draft.statusCode,200);
 assert.equal((await run('GET','missions')).payload.missions.length,1);
 assert.deepEqual((await run('GET','memory',{},{q:'statistical'})).payload.items,[]);
 }finally{clean(dir);}
});
