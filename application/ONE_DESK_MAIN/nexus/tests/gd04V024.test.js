'use strict';
/** GD04 offline contract tests. Fake sources are explicit fixtures, NOT Hermes executions. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const serviceModule=require('../institution/researchRoomV024');
const marketModule=require('../institution/globalMarketCatalogV024');
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'one-desk-gd04-'));
function fixtureAutonomy() {
 const jobs=[],eventsByJob=new Map(),calls=[];
 const api={
   jobs,eventsByJob,calls,
   status:()=>({jobs:jobs.map(j=>({id:j.id,status:j.status})),mandate:null}),
   detail:id=>{const job=jobs.find(j=>j.id===id);if(!job)throw Error('UNKNOWN_SOURCE_JOB');return structuredClone(job);},
   events:id=>eventsByJob.get(id)||[],
   propose:input=>{calls.push(input);const job={id:'stub-job-'+calls.length,title:input.title,question:input.question,symbol:input.symbol,origin:input.origin,
     sourceDigest:input.sourceDigest,createdAt:'2026-11-22T00:00:00.000Z',updatedAt:'2026-11-22T00:00:00.000Z',status:'PROPOSED',steps:[],modelCalls:[]};jobs.push(job);return structuredClone(job);},
 };
 return api;
}
const init=(a=fixtureAutonomy(),dir=temp())=>({directory:dir,autonomy:a,now:()=>Date.parse('2026-11-22T00:00:12.000Z')});
const topic={title:'Bitcoin funding and liquidity',objective:'Identify a falsifiable BTC funding dislocation and test contrary hypotheses',symbol:'BTC'};
test('GD04 durable intake accepts broad industry research without fabricated instruments or execution',()=>{
 const a=fixtureAutonomy(),s=serviceModule.create(init(a)),c=s.submit({title:'Quantum computing industry',objective:'Find investment candidates and verify industry revenue exposure'});
 assert.match(c.id,/^GD04-RC-/);assert.equal(c.jobId,null);assert.equal(c.source.messages.length,0);assert.equal(c.deskRoster.every(x=>x.status==='GRAY'),true);
 assert.equal(s.status().market.status,'UNCONFIGURED');assert.equal(a.calls.length,0);assert.match(c.source.status,/NO_SOURCE/);
});
test('GD04 validates question, priority and origin and deduplicates exact same case',()=>{
 const s=serviceModule.create(init());const first=s.submit(topic),again=s.submit(topic);assert.equal(first.id,again.id);assert.equal(s.list().length,1);
 assert.throws(()=>s.submit({...topic,objective:'short'}),/OBJECTIVE/);
 assert.throws(()=>s.submit({...topic,priority:'SUPER'}),/PRIORITY/);
 assert.throws(()=>s.submit(topic,{origin:'MEETING'}),/MEETING_RECORD/);
 assert.throws(()=>s.submit(topic,{origin:'AGENT'}),/ORIGIN/);
});
test('GD04 case survives application restart without auto-starting Hermes',()=>{
 const a=fixtureAutonomy(),config=init(a),s=serviceModule.create(config);const one=s.submit(topic);
 const reloaded=serviceModule.create(config);assert.equal(reloaded.detail(one.id).objective,topic.objective);assert.equal(a.calls.length,0);
});
test('GD04 read-through links a real existing-engine proposal with no paid dispatch',()=>{
 const a=fixtureAutonomy(),s=serviceModule.create(init(a)),c=s.submit(topic);const one=s.proposeExistingCase(c.id);assert.equal(one.jobId,'stub-job-1');
 assert.equal(a.calls.length,1);assert.equal(a.calls[0].sourceDigest,'GD04_CASE:'+c.id);
 assert.equal(s.proposeExistingCase(c.id).jobId,one.jobId);assert.equal(a.calls.length,1);
});
test('GD04 recovery from journal/link gap finds matching V830 source idempotently',()=>{
 const a=fixtureAutonomy(),config=init(a),s=serviceModule.create(config),c=s.submit(topic);
 a.propose({...topic,title:topic.title,question:topic.objective,symbol:'BTC',origin:'OWNER',sourceDigest:'GD04_CASE:'+c.id});
 assert.equal(s.sync().linked,1);assert.equal(s.detail(c.id).jobId,'stub-job-1');assert.equal(s.list().length,1);
 const restored=serviceModule.create(config);assert.equal(restored.proposeExistingCase(c.id).jobId,'stub-job-1');assert.equal(a.calls.length,1);
});
test('GD04 does not pretend industry intake has a supported V830 research adapter',()=>{
 const a=fixtureAutonomy(),s=serviceModule.create(init(a)),c=s.submit({title:'Semiconductor industry',objective:'Assess global company value and shareholder dilution',symbol:'NVDA'});
 assert.equal(c.blockedBecause,'V830_ASSET_NOT_SUPPORTED');assert.throws(()=>s.proposeExistingCase(c.id),/BROAD_TOPIC/);assert.equal(a.calls.length,0);
});
test('GD04 preserves source-backed challenge, receipts and evidence, never treats fixture as real external evidence',()=>{
 const a=fixtureAutonomy(),s=serviceModule.create(init(a));
 const job={id:'job-live-fixture',title:'Recorded BTC study',question:'Evaluate funding anomaly evidence across specialists',symbol:'BTC',origin:'EVENT_DETECTOR',sourceDigest:'provider-digest',
  createdAt:'2026-11-22T00:00:00.000Z',updatedAt:'2026-11-22T00:00:11.000Z',status:'COMPLETED',steps:[
   {id:'step-1',kind:'TOOL',tool:'PERPETUAL_QUOTE',status:'COMPLETED',result:{sourceDigest:'source-one',sourceRefs:['source-one'],data:{provider:'fixture'}}},
   {id:'step-2',kind:'AGENT',agent:'Rachel',question:'Study financial context',status:'COMPLETED',receipt:{receiptId:'receipt-2',responseHash:'hash-2'},result:{finding:'Price regime is stable but source age must be checked.',sourceRefs:['step-1'],uncertainties:['External provenance not independently attested']}},
   {id:'step-3',kind:'CHALLENGE',agent:'Sigma',question:'Challenge step-2 source reliability',status:'COMPLETED',receipt:{receiptId:'receipt-3'},result:{finding:'The prior evidence references a source without independent confirmation; request a second observation.',sourceRefs:['step-1'],uncertainties:['Still subject to provider validation']}},
   {id:'step-4',kind:'SYNTHESIS',agent:'Rachel',question:'Reconcile',status:'COMPLETED',receipt:{receiptId:'receipt-4'},result:{finding:'No independently qualified trading signal demonstrated.',sourceRefs:['step-1'],uncertainties:['Unverified quote']}}
  ],modelCalls:[2,3,4].map(i=>({status:'COMPLETED',receiptId:'receipt-'+i}))};a.jobs.push(job);
 a.eventsByJob.set(job.id,[{type:'LOCAL_TOOL_COMPLETED',ordinal:1,at:job.createdAt,details:{stepId:'step-1',sourceDigest:'source-one'}},
  ...[2,3,4].map(i=>({type:'MODEL_COMPLETED',ordinal:i,at:job.createdAt,details:{receiptId:'receipt-'+i}}))]);
 const list=s.list();assert.equal(list.length,1);assert.equal(list[0].origin,'AUTONOMOUS_V830');assert.equal(list[0].collaboration,'EVIDENCED_AGENT_CHALLENGE');
 const c=s.detail(list[0].id);assert.equal(c.source.messages.length,3);assert.equal(c.source.evidence.length,1);
 assert.equal(c.source.report.committeeEligible,false);assert.match(c.source.report.decision,/NO_TRADE/);
 assert.equal(s.status().substantiveChallengeCases,1);assert.equal(s.committeePacket(list[0].id).tradeAuthorised,false);assert.equal(a.calls.length,0);
});
test('GD04 refuses to show unreceipted model prose as an authenticated agent contribution',()=>{
 const a=fixtureAutonomy(),s=serviceModule.create(init(a));a.jobs.push({id:'j',title:'Source job',question:'Review source discrepancies',symbol:'BTC',origin:'OWNER',
  status:'COMPLETED',steps:[{id:'step-1',kind:'CHALLENGE',agent:'Sigma',question:'Weak source',status:'COMPLETED',result:{finding:'Claim is dubious and should be withdrawn immediately',sourceRefs:['step-1']}}]});
 const c=s.list()[0],d=s.detail(c.id);assert.equal(d.source.messages.length,0);assert.equal(c.collaboration,'NOT_EVIDENCED');
});
test('GD04 journal tampering blocks reload rather than resetting historic case records',()=>{
 const config=init(),s=serviceModule.create(config);s.submit(topic);
 const disk=JSON.parse(fs.readFileSync(s.file,'utf8'));disk.cases[0].title='Tampered';fs.writeFileSync(s.file,JSON.stringify(disk));
 assert.throws(()=>serviceModule.create(config),/TAMPERED/);
});
test('GD04 standalone providers remain unconfigured and make zero network calls by default',async()=>{
 let calls=0;const cat=marketModule.create({env:{},now:()=>100000,fetchImpl:()=>{calls++;throw Error('should not run');}});
 const result=await cat.search('quantum');assert.equal(result.status,'BLOCKED');assert.equal(calls,0);
 assert.equal(cat.status().actualVerifiedTradableCoverage,0);assert.equal(cat.status().providers.every(p=>!p.configured),true);
});
test('GD04 provider normalizes instrument identity by exchange and records lack of verified fundamentals',()=>{
 const a=marketModule.canonical({symbol:'ABC',name:'Example',exchange:'XNAS',currency:'USD',type:'Common Stock'},'Twelve Data','2026-11-22T00:00:00Z');
 const b=marketModule.canonical({symbol:'ABC',name:'Example',exchange:'ASX',currency:'AUD',type:'Common Stock'},'Twelve Data','2026-11-22T00:00:00Z');
 assert.notEqual(a.id,b.id);assert.equal(a.quoteVerified,false);assert.equal(a.fundamentalsVerified,false);assert.equal(marketModule.canonical({symbol:'ABC',name:'No exchange'},'X','2026-11-22T00:00:00Z'),null);
});
test('GD04 on-demand provider returns only genuine parsed API fixture and rejects repeated expensive requests',async()=>{
 let n=0;let ms=100000;const cat=marketModule.create({env:{TWELVE_DATA_API_KEY:'test-key-do-not-use'},now:()=>ms,minIntervalMs:1500,
 fetchImpl:async()=>{n++;return {ok:true,json:async()=>({data:[{symbol:'IBM',instrument_name:'International Business Machines',exchange:'NYSE',currency:'USD',instrument_type:'Common Stock'}]})};}});
 const x=await cat.search('IBM');assert.equal(x.items.length,1);assert.equal(x.status,'DISCOVERED_NOT_VERIFIED_AS_TRADABLE');
 assert.equal(n,1);assert.equal((await cat.search('IBM')).cached,true);assert.equal(n,1);
 const limited=await cat.search('MSFT');assert.equal(limited.status,'BLOCKED');assert.equal(limited.reason,'SOURCE_RATE_LIMIT_OR_INFLIGHT');
 ms+=3000;const next=await cat.search('MSFT');assert.equal(next.items.length,1);assert.equal(n,2);
});
test('GD04 source file integration preserves legacy V830/V022 and adds new navigation without new trade routes',()=>{
 const root=path.join(__dirname,'..'),server=fs.readFileSync(path.join(root,'server.js'),'utf8'),html=fs.readFileSync(path.join(root,'public','one-desk.html'),'utf8');
 assert.match(server,/autonomyV830Service.subscribe/);assert.match(server,/integrityOversightV022/);assert.match(server,/researchRoomV024\.attach/);
 assert.match(html,/<a href="#room">Living Research Room/);assert.match(html,/id="view-room"/);assert.match(html,/research-room-v024\.html/);
 const frontend=fs.readFileSync(path.join(root,'public','one-desk-v800.js'),'utf8');assert.match(frontend,/room:'Living Research Room'/);
});

test('GD04 verified meeting referrals require an existing original committee record',()=>{
 const a=fixtureAutonomy(),meeting={get:id=>id==='original-meeting'?{id,status:'complete'}:null};
 const s=serviceModule.create({...init(a),meetingService:meeting});
 assert.throws(()=>s.submit(topic,{origin:'MEETING',verifiedMeetingId:'invented'}),/MEETING_NOT_VERIFIED/);
 const c=s.submit({...topic,title:'Follow-up risk inquiry'},{origin:'MEETING',verifiedMeetingId:'original-meeting'});
 assert.equal(c.origin,'MEETING');assert.equal(c.verifiedMeetingId,'original-meeting');assert.equal(a.calls.length,0);
});
