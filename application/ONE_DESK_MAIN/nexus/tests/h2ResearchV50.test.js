'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const h2=require('../institution/h2ResearchV50');
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-h2-v50-'));
const clean=dir=>fs.rmSync(dir,{recursive:true,force:true});
const sample={title:'Reproducible population statistics',question:'Compute the exact population variance and standard deviation, describe the method and uncertainty.',mode:'numeric-check',values:[4,7,9,10,15]};
const sec={cik:1045810,facts:{'us-gaap':{RevenueFromContractWithCustomerExcludingAssessedTax:{units:{USD:[
 {start:'2024-01-29',end:'2025-01-26',val:130497000000,form:'10-K',filed:'2025-02-26',accn:'test-2025'},
 {start:'2023-01-29',end:'2024-01-28',val:60922000000,form:'10-K',filed:'2025-02-26',accn:'test-2024'}]}}}}};
const fakeFetch=async()=>({status:200,url:h2.URL,headers:{get:()=> 'application/json'},arrayBuffer:async()=>Buffer.from(JSON.stringify(sec))});
function enabled(fn){const old=process.env.LUNA_HERMES_PROBE,exe=process.env.LUNA_HERMES_ATTACH_EXE;process.env.LUNA_HERMES_PROBE='1';process.env.LUNA_HERMES_ATTACH_EXE='C:\\OwnerVerifiedHermes\\hermes.exe';return Promise.resolve().then(fn).finally(()=>{if(old===undefined)delete process.env.LUNA_HERMES_PROBE;else process.env.LUNA_HERMES_PROBE=old;if(exe===undefined)delete process.env.LUNA_HERMES_ATTACH_EXE;else process.env.LUNA_HERMES_ATTACH_EXE=exe;});}
test('statistics and official SEC fiscal-period extraction require real inputs',()=>{
 assert.equal(h2.statistics([4,7,9,10,15]).mean,9);
 assert.ok(Math.abs(h2.statistics([4,7,9,10,15]).populationStdev-3.63318042491699)<1e-12);
 assert.equal(h2.extractSecRevenues(sec).fy2025,130497000000);
 assert.equal(h2.growth(130497,60922).percentage.toFixed(2),'114.20');
 assert.throws(()=>h2.statistics([3,NaN]),/INVALID_NUMERIC_INPUT/);
 assert.throws(()=>h2.extractSecRevenues({...sec,cik:42}),/UNEXPECTED_OFFICIAL_SOURCE/);
});
test('official read requires direct SEC JSON 200, no redirect, bounded body, and expected filing',async()=>{
 const report=await h2.secDownload({fetcher:fakeFetch});assert.equal(report.source.domain,'data.sec.gov');assert.ok(report.source.contentSha256);
 await assert.rejects(()=>h2.secDownload({fetcher:async()=>({status:302})}),/OFFICIAL_SOURCE_UNAVAILABLE/);
 await assert.rejects(()=>h2.secDownload({fetcher:async()=>({...({status:200,url:h2.URL,headers:{get:()=> 'text/html'}})})}),/OFFICIAL_SOURCE_NOT_JSON/);
});
test('owner-approved numeric task persists real tool receipts + verified model completion, restart memory',async()=>enabled(async()=>{
 const dir=temp();try{let called=0;const s=h2.create({directory:dir,modelRun:async(name,prompt,files,emit,options)=>{
  called++;assert.equal(name,'Rachel');assert.deepEqual(files,[]);assert.equal(options.safeResearchOnly,true);
  assert.match(prompt,/Evidence ID/);assert.match(prompt,/9/);emit({type:'start'});emit({type:'done',message:{id:'hermes-observed-1',status:'complete',content:'Recorded calculation: mean 9, population stdev 3.6331804. Limitations: no external data.'}});
 }});
  const t=s.createTask(sample);assert.equal(t.status,'draft');await assert.rejects(()=>s.start(t.id,'wrong'),/OWNER_CONFIRMATION_REQUIRED/);assert.equal(called,0);
  const done=await s.start(t.id,'START ONE RESEARCH PILOT');assert.equal(done.status,'complete');assert.equal(called,1);
  assert.equal(done.evidence.toolReceipts.length,2);assert.equal(done.receipt.provider,'not independently attested');assert.equal(done.evidence.result.statistics.populationStdev,h2.statistics(sample.values).populationStdev);
  assert.equal(s.verify().chainVerified,true);assert.equal(s.memory('population').length,1);
  const reloaded=h2.create({directory:dir});assert.equal(reloaded.get(t.id).status,'complete');
  await assert.rejects(()=>reloaded.start(t.id,'START ONE RESEARCH PILOT'),/TASK_NOT_STARTABLE/);
  const saved=JSON.parse(fs.readFileSync(path.join(dir,'research.json')));saved.records[0].evidence.result.statistics.mean=777;
  fs.writeFileSync(path.join(dir,'research.json'),JSON.stringify(saved));assert.throws(()=>h2.create({directory:dir}),/RESEARCH_EVIDENCE_TAMPERED/);
 }finally{clean(dir);}
}));
test('official SEC task records retrieved source and derived tool facts, retains independent receipts',async()=>enabled(async()=>{
 const dir=temp();try{let prompt='';const s=h2.create({directory:dir,fetcher:fakeFetch,modelRun:async(_name,p,_files,emit)=>{prompt=p;emit({type:'start'});emit({type:'done',message:{id:'local-receipt-2',status:'complete',content:'FY2025 revenue grew 114.20%. Source is SEC companyfacts; tools were executed by Luna Desk.'}});}});
 const t=s.createTask({mode:'nvidia-sec-fy2025',title:'NVIDIA FY2025 sourced research',question:'What official revenue was reported for NVIDIA for FY2025 and FY2024, and what changed?'});
 const done=await s.start(t.id,'START ONE RESEARCH PILOT');assert.equal(done.status,'complete');
 assert.match(prompt,/data.sec.gov/);assert.match(prompt,/114.20/);assert.equal(done.evidence.result.reported.fy2025,130497000000);
 const sourceFile=path.join(dir,'sources',done.evidence.source.contentSha256+'.json');assert.ok(fs.existsSync(sourceFile));assert.ok(done.evidence.toolReceipts.every(x=>x.status==='complete'));
 }finally{clean(dir);}
}));
test('failed retrieval, unadmitted model, and corrupted history fail closed without fake success',async()=>enabled(async()=>{
 const dir=temp();try{
 let modelCalls=0;const s=h2.create({directory:dir,fetcher:async()=>({status:403}),modelRun:async()=>modelCalls++});
 const t=s.createTask({mode:'nvidia-sec-fy2025',title:'SEC access test',question:'Retrieve official revenue figures and report only verifiable facts with checksums.'});
 const result=await s.start(t.id,'START ONE RESEARCH PILOT');assert.equal(result.status,'blocked');assert.equal(result.lastError,'OFFICIAL_SOURCE_UNAVAILABLE');assert.equal(modelCalls,0);assert.equal(result.evidence,null);
 const w=s.createTask(sample);const bad=await s.start(w.id,'START ONE RESEARCH PILOT',{run:async(_n,_p,_f,emit)=>emit({type:'done',message:{id:'fake',status:'complete',content:'Cannot promote this'}})});
 assert.equal(bad.status,'blocked');assert.equal(bad.response,null);assert.ok(bad.evidence);await assert.rejects(()=>s.start(w.id,'START ONE RESEARCH PILOT'),/EXISTING_EVIDENCE_REQUIRES_MANUAL_RECONCILIATION/);
 const doc=JSON.parse(fs.readFileSync(path.join(dir,'research.json'),'utf8'));doc.events[0].digest='forged';fs.writeFileSync(path.join(dir,'research.json'),JSON.stringify(doc));assert.throws(()=>h2.create({directory:dir}),/RESEARCH_JOURNAL_TAMPERED/);
 }finally{clean(dir);}
}));
test('no Hale, brokerage, arbitrary URLs, arbitrary tool instructions or secret input fields in H2 contract',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../institution/h2ResearchV50.js'),'utf8');
 assert.match(src,/LUNA_HERMES_PROBE/);assert.match(src,/safeResearchOnly:true/);assert.doesNotMatch(src,/exchange\.placeOrder|wallet\.sign|sendTransaction/);
 const dir=temp();try{const s=h2.create({directory:dir});assert.throws(()=>s.createTask({...sample,mode:'https://evil.example.com'}),/UNSUPPORTED_RESEARCH_MODE/);assert.throws(()=>s.createTask({...sample,values:[1,Infinity]}),/INVALID_NUMERIC_INPUT/);assert.equal(s.verify().trading,'OFF');}finally{clean(dir);}
});
