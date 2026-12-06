'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {DatabaseSync}=require('node:sqlite');
const {create}=require('../officerCore');
const {service}=require('../officerHale');
const {create:governanceCreate}=require('../governance');
function fixture(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'luna-officer-test-'));
 const privateDirectory=path.join(root,'.luna-officer');
 const governDir=path.join(root,'data','governance'),ownerDir=path.join(root,'owner');
 const g=governanceCreate({directory:governDir,ownerDirectory:ownerDir});
 const ledgerPath=path.join(governDir,'ledger.sqlite');
 const officer=create({privateDirectory,ledgerPath});
 const token=JSON.parse(fs.readFileSync(path.join(privateDirectory,'credentials.json'),'utf8')).ownerToken;
 const governanceToken=JSON.parse(fs.readFileSync(path.join(ownerDir,'credentials.json'),'utf8')).ownerToken;
 return {root,g,officer,privateDirectory,ledgerPath,token,governanceToken,cleanup(){g.close();fs.rmSync(root,{recursive:true,force:true});}};
}
test('Hale uses separate cryptographic Owner credentials from research governance',()=>{
 const f=fixture();try{
  assert.notEqual(f.token,f.governanceToken);
  assert.doesNotThrow(()=>f.officer.requireOwner(f.token));
  assert.throws(()=>f.officer.requireOwner(f.governanceToken),/Officer Owner authentication/);
  assert.throws(()=>f.officer.requireOwner('nonsense'),/Officer Owner authentication/);
  const files=fs.readdirSync(f.privateDirectory);
  assert.deepEqual(files,['credentials.json']);
 }finally{f.cleanup();}
});
test('Hale observes ledger in read-only mode, without modifying or convicting agents',()=>{
 const f=fixture();try{
  f.g.append('message','Maya','shared',{text:'Market data temporarily unavailable'});
  f.g.append('permission_denied','Elon','owner',{operation:'publish',policy:{tier:2}});
  const original=f.g.verify().entries;
  const scan=f.officer.scan();assert.equal(scan.sourceStatus,'reading');assert.equal(scan.eventsObserved,2);
  const s=f.officer.status();assert.equal(s.observedEvents,2);assert.equal(s.flags,1);assert.equal(s.activeInvestigations,0);
  assert.equal(s.researchLedgerVerification,'sha256_continuity_only');
  assert.equal(f.g.verify().entries,original);
  assert.equal(f.officer.scan().eventsObserved,0);
  const flags=f.officer.activity().filter(x=>x.type==='review_flag');
  assert.equal(flags.length,1);assert.equal(flags[0].caseState,'review_only');
 }finally{f.cleanup();}
});
test('Officer spot-check samples real data but does not claim semantic validation',()=>{
 const f=fixture();try{
  f.g.append('message','Rhea','shared',{text:'Fact statement'});
  f.officer.scan();const record=f.officer.spotCheck();
  assert.equal(record.kind,'spot_check');assert.equal(record.body.result,'digest_only_checked');
  assert.equal(record.body.integrityChecks,1);
  assert.match(record.body.limitations,/not verified/);
  const s=f.officer.status();assert.equal(s.checksCompleted,1);
 }finally{f.cleanup();}
});
test('Owner-only private Officer chat is signed and does not invent findings',async()=>{
 const f=fixture();try{
  f.officer.scan();const a=await f.officer.chat({text:'What is your monitoring status?'});
  assert.match(a.reply,/SHA|isolation|event/i);assert.equal(a.model,null);
  assert.equal(f.officer.activity().some(x=>x.type==='owner_chat'),true);
  assert.equal(f.officer.verifyLog().healthy,true);
  assert.equal(f.g.verify().entries,0);
 }finally{f.cleanup();}
});
test('Officer log tampering is detected on restart and keys cannot be silently replaced',()=>{
 const f=fixture();try{
  f.officer.scan();const log=path.join(f.privateDirectory,'officer-ledger.jsonl');
  const src=fs.readFileSync(log,'utf8');fs.writeFileSync(log,src.replace('scan_progress','fake_scan'));
  assert.throws(()=>create({privateDirectory:f.privateDirectory,ledgerPath:f.ledgerPath}),/Officer signed log signature failure/);
  fs.rmSync(path.join(f.privateDirectory,'credentials.json'));
  assert.throws(()=>create({privateDirectory:f.privateDirectory,ledgerPath:f.ledgerPath}),/refusing to reset/);
 }finally{f.cleanup();}
});
test('Officer degrades safely when a research ledger is unavailable',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'luna-officer-no-db-'));
 try{
  const officer=create({privateDirectory:path.join(root,'private'),ledgerPath:path.join(root,'missing.sqlite')});
  assert.equal(officer.scan().sourceStatus,'unavailable');
  assert.equal(officer.status().state,'degraded');
  assert.equal(officer.spotCheck().body.result,'unavailable');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('Officer detects a modified research-ledger digest without treating that as conviction',()=>{
 const f=fixture();try{
  f.g.append('message','Maya','shared',{text:'Original'});f.g.close();
  const db=new DatabaseSync(f.ledgerPath);db.prepare("UPDATE events SET body=? WHERE seq=1").run('{"at":0,"text":"Changed"}');db.close();
  const scan=f.officer.scan();assert.equal(scan.sourceStatus,'critical');assert.match(scan.error,/hash-chain/);
  assert.equal(f.officer.status().activeInvestigations,0);
 }finally{fs.rmSync(f.root,{recursive:true,force:true});}
});
test('Independent HTTP service rejects main Owner token, cross-origin requests and unauthenticated chat',async()=>{
 const f=fixture(),svc=service({core:f.officer,port:0});
 try{
  const {address}=await svc.start();const base='http://127.0.0.1:'+address.port;
  const get=(route,token,origin)=>fetch(base+route,{headers:{...(token?{Authorization:'Bearer '+token}:{}),...(origin?{Origin:origin}:{})}});
  let r=await get('/api/officer/status');assert.equal(r.status,401);
  r=await get('/api/officer/status',f.governanceToken);assert.equal(r.status,401);
  r=await get('/api/officer/status',f.token,'https://evil.example');assert.equal(r.status,403);
  r=await get('/api/officer/status',f.token,'http://127.0.0.1:3020');assert.equal(r.status,200);
  const s=await r.json();assert.equal(s.signedOfficerLog,true);assert.equal(s.isolation,'separate_process_only_windows_acl_not_verified');
  r=await fetch(base+'/api/officer/chat',{method:'POST',headers:{Authorization:'Bearer '+f.token,'Content-Type':'application/json'},body:JSON.stringify({text:'How many checks are recorded?'})});
  assert.equal(r.status,200);assert.match((await r.json()).reply,/check/i);
  assert.equal((await get('/api/officer/conversation')).status,401);
  const history=await (await get('/api/officer/conversation',f.token)).json();assert.equal(history.messages.at(-1).question,'How many checks are recorded?');
  const station=await get('/');assert.match(await station.text(),/id="claimForm"/);assert.match(station.headers.get('content-security-policy'),/frame-ancestors/);
  r=await fetch(base+'/api/officer/check',{method:'POST',headers:{Authorization:'Bearer '+f.token,'Content-Type':'application/json'},body:'{}'});assert.equal(r.status,200);
  assert.equal(f.officer.verifyLog().healthy,true);
 }finally{await svc.stop();f.cleanup();}
});
test('Bounded log verification reports no_record without asserting a conversation never happened',()=>{
 const f=fixture();try{
  f.g.append('message','Maya','shared',{text:'Inflation assumptions need revisions'});
  const found=f.officer.verifyClaim({agent:'Maya',phrase:'assumptions'});
  assert.equal(found.answerStatus,'record_found');assert.equal(found.records.length,1);
  const missing=f.officer.verifyClaim({agent:'Maya',phrase:'specific nonexistent quote'});
  assert.equal(missing.answerStatus,'no_record_in_bounded_search');assert.match(missing.limitation,/not proof/);
 }finally{f.cleanup();}
});
test('Random scheduler chooses a covert check within each hour, without repeating the checked hour',()=>{
 const {chooseNextSpotAt}=require('../officerHale');
 const hour=Date.parse('2026-11-16T14:00:00Z'),now=hour+12*60000;
 const first=chooseNextSpotAt(now,null,()=>6*60000);
 assert.equal(first,now+6*60000);
 assert.ok(first>=hour&&first<hour+3600000);
 const next=chooseNextSpotAt(first,new Date(first).toISOString(),()=>10*60000);
 assert.equal(next,hour+3600000+10*60000);
});
test('Signed Officer checkpoint rejects deletion of log tail',()=>{
 const f=fixture();try{
  f.officer.scan();f.officer.spotCheck();
  const log=path.join(f.privateDirectory,'officer-ledger.jsonl');
  const lines=fs.readFileSync(log,'utf8').trimEnd().split('\n');fs.writeFileSync(log,lines[0]+'\n');
  assert.throws(()=>create({privateDirectory:f.privateDirectory,ledgerPath:f.ledgerPath}),/checkpoint mismatch or truncation/);
 }finally{f.cleanup();}
});
