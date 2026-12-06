'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const intel=require('../institution/primarySourcesV54'),v51=require('../institution/researchMissionsV51');
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'ld-v54-'));
const wb=[{page:1,pages:1},[{indicator:{id:'FP.CPI.TOTL.ZG'},country:{id:'US'},date:'2022',value:8.0},{indicator:{id:'FP.CPI.TOTL.ZG'},country:{id:'US'},date:'2023',value:4.1},{indicator:{id:'FP.CPI.TOTL.ZG'},country:{id:'US'},date:'2024',value:2.9}]];
function mock(body,{url,redirect=false}={}){const raw=Buffer.from(JSON.stringify(body));return async u=>({status:200,url:redirect?'https://evil.example/metadata':url||u,headers:{get:k=>k==='content-type'?'application/json':k==='content-length'?String(raw.length):null},arrayBuffer:async()=>raw});}
test('ten allowlisted independent public sources only; WDI annual data never treated as live',async()=>{
 assert.deepEqual(Object.keys(intel.SOURCES).sort(),['sec-ionq-filings','sec-nvda-filings','sec-aapl-filings','sec-msft-filings','worldbank-us-inflation','worldbank-us-gdp','coinbase-btc-ticker','coinbase-eth-ticker','coinbase-sol-ticker','coinbase-doge-ticker'].sort());
 const d=await intel.retrieve('worldbank-us-inflation',{fetchFn:mock(wb)});
 assert.equal(d.result.latestAvailableYear,2024);assert.equal(d.result.observations.length,3);assert.equal(d.source.category,'macro-inflation');
 await assert.rejects(()=>intel.retrieve('http://localhost:22/private',{fetchFn:mock(wb)}),/UNKNOWN_PRIMARY_SOURCE/);
 await assert.rejects(()=>intel.retrieve('worldbank-us-inflation',{fetchFn:mock(wb,{redirect:true})}),/OFFICIAL_SOURCE_REDIRECT_REJECTED/);
});
test('SEC filings represent presence, not imagined article content; market quote is not a fill',()=>{
 assert.deepEqual(intel.normalize('sec-nvda-filings',{cik:1045810,filings:{recent:{form:['8-K','S-1'],filingDate:['2026-11-01','2026-10-30'],accessionNumber:['0001045810-26-123456','foo'],primaryDocument:['nvda.htm','other.htm']}}}).filings.map(x=>x.form),['8-K']);
 assert.equal(intel.normalize('coinbase-btc-ticker',{price:'99000.1',time:'2026-11-18T10:00:00.000Z'}).price,99000.1);
 assert.equal(intel.normalize('coinbase-eth-ticker',{price:'3400',time:'2026-11-18T10:00:00.000Z'}).instrument,'ETH-USD spot');
 assert.equal(intel.normalize('sec-aapl-filings',{cik:320193,filings:{recent:{form:['10-Q'],filingDate:['2026-10-01'],accessionNumber:['0000320193-26-123456'],primaryDocument:['aapl.htm']}}}).company,'Apple');
 assert.throws(()=>intel.normalize('coinbase-btc-ticker',{price:'NaN',time:'tomorrow'}),/COINBASE_QUOTE_SCHEMA_CHANGED/);
});
test('durable source ledger detects raw-file and record tampering, and requires explicit confirmation',async()=>{
 const dir=temp();try{
  let calls=0;const s=intel.create({directory:dir,fetchFn:async(...args)=>{calls++;return mock(wb)(...args);}});
  await assert.rejects(()=>s.collect('worldbank-us-inflation','maybe'),/OWNER_PUBLIC_SOURCE_CONSENT_REQUIRED/);assert.equal(calls,0);
  const r=await s.collect('worldbank-us-inflation','FETCH ONE PUBLIC SOURCE');assert.equal(calls,1);
  assert.equal(s.verify().records,1);assert.equal(intel.create({directory:dir}).get(r.id).id,r.id);
  const raw=path.join(dir,'payloads',r.source.contentSha256+'.json');fs.appendFileSync(raw,' ');
  assert.throws(()=>intel.create({directory:dir}),/OFFICIAL_PAYLOAD_TAMPERED/);
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test('mission registry includes four-person World Bank macro mode without granting tools',()=>{
 assert.deepEqual(v51.PLANS['worldbank-us-inflation'].map(p=>p.agent),['Lucas','Ethan','Victor','Rachel']);
 assert.equal(JSON.stringify(v51.PLANS).includes('Hale'),false);
});

