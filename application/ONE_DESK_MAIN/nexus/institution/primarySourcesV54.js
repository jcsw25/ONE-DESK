'use strict';
/**
 * v5.4 strictly enumerated public official-source fetches. No arbitrary URLs,
 * no model browsing, no third-party credential forwarding, no investment claims.
 * All external calls require a locally Owner-approved POST; none are scheduled.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {write}=require('../persistJSON');
const {localOnly}=require('../hermesGatewayProbe');
const ROOT=path.join(__dirname,'..','data','primary-sources-v54');
const FORMAT='luna-primary-sources-v54-1';
const SEC_COMPANIES=Object.freeze({'sec-ionq-filings':{cik:1824920,name:'IonQ'},'sec-nvda-filings':{cik:1045810,name:'NVIDIA'},'sec-aapl-filings':{cik:320193,name:'Apple'},'sec-msft-filings':{cik:789019,name:'Microsoft'}});
const TICKER_ASSETS=Object.freeze({'coinbase-btc-ticker':'BTC','coinbase-eth-ticker':'ETH','coinbase-sol-ticker':'SOL','coinbase-doge-ticker':'DOGE'});
const sha=x=>crypto.createHash('sha256').update(Buffer.isBuffer(x)||typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const SOURCES=Object.freeze({
 'sec-ionq-filings':Object.freeze({provider:'SEC EDGAR',category:'company-filings',url:'https://data.sec.gov/submissions/CIK0001824920.json',license:'Public filing metadata; filing title and date do not establish business performance.'}),
 'sec-nvda-filings':Object.freeze({provider:'SEC EDGAR',category:'company-filings',url:'https://data.sec.gov/submissions/CIK0001045810.json',license:'Public SEC submissions metadata; form presence does not verify filing contents.'}),
 'sec-aapl-filings':Object.freeze({provider:'SEC EDGAR',category:'company-filings',url:'https://data.sec.gov/submissions/CIK0000320193.json',license:'Apple SEC submissions; form presence does not verify filing contents.'}),
 'sec-msft-filings':Object.freeze({provider:'SEC EDGAR',category:'company-filings',url:'https://data.sec.gov/submissions/CIK0000789019.json',license:'Microsoft SEC submissions; form presence does not verify filing contents.'}),
 'worldbank-us-inflation':Object.freeze({provider:'World Bank',category:'macro-inflation',url:'https://api.worldbank.org/v2/country/USA/indicator/FP.CPI.TOTL.ZG?format=json&per_page=30&date=2015:2026',license:'Annual CPI inflation (%) indicators; lagged calendar-year estimates, not live monthly US CPI.'}),
 'worldbank-us-gdp':Object.freeze({provider:'World Bank',category:'macro-gdp',url:'https://api.worldbank.org/v2/country/USA/indicator/NY.GDP.MKTP.KD.ZG?format=json&per_page=30&date=2015:2026',license:'Annual real GDP growth (%) indicators; vintage and revisions must be independently checked.'}),
 'coinbase-btc-ticker':Object.freeze({provider:'Coinbase Exchange',category:'market-reference',url:'https://api.exchange.coinbase.com/products/BTC-USD/ticker',license:'Spot market reference only; not a broker-executable price, and no trade is placed.'}),
 'coinbase-eth-ticker':Object.freeze({provider:'Coinbase Exchange',category:'market-reference',url:'https://api.exchange.coinbase.com/products/ETH-USD/ticker',license:'Spot reference quote, not an executable fill or execution authority.'}),
 'coinbase-sol-ticker':Object.freeze({provider:'Coinbase Exchange',category:'market-reference',url:'https://api.exchange.coinbase.com/products/SOL-USD/ticker',license:'Spot reference quote, not an executable fill or execution authority.'}),
 'coinbase-doge-ticker':Object.freeze({provider:'Coinbase Exchange',category:'market-reference',url:'https://api.exchange.coinbase.com/products/DOGE-USD/ticker',license:'Spot reference quote, not an executable fill or execution authority.'})
});
function fail(code){const e=Error(code);e.code=code;throw e;}
function normalize(id,value){
 if(SEC_COMPANIES[id]){
  const company=SEC_COMPANIES[id];
  if((!/^[0-9]{1,10}$/.test(String(value?.cik))||Number(value.cik)!==company.cik)||!value.filings?.recent)fail('SEC_REPORT_SCHEMA_CHANGED');
  const q=value.filings.recent;
  if(![q.form,q.filingDate,q.accessionNumber,q.primaryDocument].every(Array.isArray))fail('SEC_REPORT_SCHEMA_CHANGED');
  const n=Math.min(q.form.length,q.filingDate.length,q.accessionNumber.length,q.primaryDocument.length);
  const rows=[];
  for(let i=0;i<n&&rows.length<16;i++){
   if(!['10-K','10-Q','8-K'].includes(q.form[i]))continue;
   if(!/^\d{4}-\d{2}-\d{2}$/.test(q.filingDate[i])||!/^\d{10}-\d{2}-\d{6}$/.test(q.accessionNumber[i]))continue;
   const doc=q.primaryDocument[i];if(typeof doc!=='string'||!/^[-a-zA-Z0-9_.]{1,130}$/.test(doc))continue;
   rows.push({form:q.form[i],date:q.filingDate[i],accession:q.accessionNumber[i],primaryDocument:doc});
  }
  if(!rows.length)fail('NO_VERIFIABLE_FILING_ROWS');
  return {company:company.name,cik:company.cik,filings:rows,interpretation:'Dated filing existence only; filing contents and stock valuation NOT extracted.'};
 }
 if(id.startsWith('worldbank-')){
  if(!Array.isArray(value)||value.length!==2||!Array.isArray(value[1])||!value[1].length)fail('WORLD_BANK_SCHEMA_CHANGED');
  const expected=id==='worldbank-us-gdp'?'NY.GDP.MKTP.KD.ZG':'FP.CPI.TOTL.ZG';
  const rows=value[1].filter(x=>x?.indicator?.id===expected&&x?.country?.id==='US'&&/^20\d\d$/.test(x.date)&&Number.isFinite(x.value)&&Math.abs(x.value)<1000)
   .map(x=>({year:Number(x.date),value:Number(x.value),decimalUnits:'percent_per_year'})).sort((a,b)=>a.year-b.year);
  if(rows.length<3)fail('WORLD_BANK_INSUFFICIENT_OBSERVATIONS');
  if(new Set(rows.map(x=>x.year)).size!==rows.length)fail('WORLD_BANK_DUPLICATE_PERIOD');
  return {seriesId:expected,country:'United States',unit:'percent',observations:rows,latestAvailableYear:rows.at(-1).year,
   interpretation:'Annual published values. No claims about current month, market forecasts or asset valuations.'};
 }
 if(TICKER_ASSETS[id]){
  const price=Number(value?.price),when=Date.parse(value?.time);
  if(!Number.isFinite(price)||price<=0||price>100_000_000||!Number.isFinite(when))fail('COINBASE_QUOTE_SCHEMA_CHANGED');
  if(typeof value.price!=='string'&&typeof value.price!=='number')fail('COINBASE_QUOTE_SCHEMA_CHANGED');
  return {instrument:TICKER_ASSETS[id]+'-USD spot',price,quoteTime:new Date(when).toISOString(),unit:'USD per '+TICKER_ASSETS[id],
   interpretation:'Dated public exchange reference price; not an executable fill, forecast, or historical dataset.'};
 }
 fail('UNKNOWN_PRIMARY_SOURCE');
}
async function retrieve(id,{fetchFn=globalThis.fetch,clock=()=>new Date().toISOString()}={}){
 if(!Object.hasOwn(SOURCES,id))fail('UNKNOWN_PRIMARY_SOURCE');
 const src=SOURCES[id];let response;
 try{response=await fetchFn(src.url,{method:'GET',redirect:'manual',headers:{Accept:'application/json','User-Agent':'LunaDesk public-research/5.4 (Owner-operated application)'},signal:AbortSignal.timeout(10000)});}catch{fail('OFFICIAL_SOURCE_NETWORK_UNAVAILABLE');}
 if(response.status!==200)fail('OFFICIAL_SOURCE_HTTP_UNAVAILABLE');
 let url;try{url=new URL(response.url||src.url);}catch{fail('OFFICIAL_SOURCE_REDIRECT_REJECTED');}
 if(url.href!==src.url)fail('OFFICIAL_SOURCE_REDIRECT_REJECTED');
 if(!/application\/json/i.test(response.headers?.get?.('content-type')||''))fail('OFFICIAL_SOURCE_CONTENT_TYPE');
 const indicated=Number(response.headers?.get?.('content-length')||0);
 if(indicated>8_000_000)fail('OFFICIAL_SOURCE_RESPONSE_TOO_LARGE');
 let raw;
 if(response.body?.getReader){
  const parts=[],reader=response.body.getReader();let bytes=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>8_000_000)fail('OFFICIAL_SOURCE_RESPONSE_TOO_LARGE');parts.push(Buffer.from(value));}}finally{reader.releaseLock();}
  raw=Buffer.concat(parts);
 }else if(typeof response.arrayBuffer==='function')raw=Buffer.from(await response.arrayBuffer());
 else if(typeof response.text==='function')raw=Buffer.from(await response.text());
 else fail('OFFICIAL_SOURCE_BODY_MISSING');
 if(raw.length>8_000_000||raw.length<5)fail('OFFICIAL_SOURCE_RESPONSE_TOO_LARGE');
 let parsed;try{parsed=JSON.parse(raw.toString('utf8'));}catch{fail('OFFICIAL_SOURCE_INVALID_JSON');}
 const result=normalize(id,parsed),retrievedAt=clock();
 return {sourceId:id,source:{...src,id,url:src.url,retrievedAt,contentSha256:sha(raw),bytes:raw.length,transport:'https-json-owner-request',authenticity:'PROVIDER_DOMAIN_OBSERVED_NOT_INDEPENDENTLY_ATTESTED'},raw,result,resultSha256:sha(result)};
}
function create({directory=ROOT,fetchFn=globalThis.fetch,clock=()=>new Date().toISOString()}={}){
 const file=path.join(directory,'catalog.json'),payloads=path.join(directory,'payloads');
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{format:FORMAT,records:[],events:[]};
 function checked(){
  if(db.format!==FORMAT||!Array.isArray(db.records)||!Array.isArray(db.events))fail('OFFICIAL_RECORD_SHAPE_INVALID');
  let previous='GENESIS';
  for(let i=0;i<db.events.length;i++){const e=db.events[i];if(e.seq!==i+1||e.previous!==previous||e.digest!==sha([e.seq,e.at,e.action,e.data,e.previous]))fail('OFFICIAL_JOURNAL_TAMPERED');previous=e.digest;}
  for(const r of db.records){const {digest,...rest}=r;if(digest!==sha(rest)||!SOURCES[r.sourceId]||r.resultSha256!==sha(r.result))fail('OFFICIAL_RECORD_TAMPERED');
   const bytes=path.join(payloads,r.source.contentSha256+'.json');if(!fs.existsSync(bytes)||sha(fs.readFileSync(bytes))!==r.source.contentSha256)fail('OFFICIAL_PAYLOAD_TAMPERED');
  }
  return {records:db.records.length,events:db.events.length,head:previous,localIntegrity:'hash-linked-not-owner-signed'};
 }
 checked();
 let running=false;
 function save(){fs.mkdirSync(directory,{recursive:true});write(file,db);}
 function evt(action,data){const e={seq:db.events.length+1,at:clock(),action,data,previous:db.events.at(-1)?.digest||'GENESIS'};e.digest=sha([e.seq,e.at,e.action,e.data,e.previous]);db.events.push(e);save();}
 function list(){checked();return db.records.slice(-60).reverse().map(({id,sourceId,at,source,result,resultSha256})=>({id,sourceId,at,url:source.url,provider:source.provider,category:source.category,result,resultSha256,sourceSha256:source.contentSha256}));}
 function get(id){checked();const r=db.records.find(x=>x.id===id);if(!r)fail('OFFICIAL_RECORD_NOT_FOUND');return structuredClone(r);}
 async function collect(sourceId,approval){
  if(!SOURCES[sourceId])fail('UNKNOWN_PRIMARY_SOURCE');
  if(approval!=='FETCH ONE PUBLIC SOURCE')fail('OWNER_PUBLIC_SOURCE_CONSENT_REQUIRED');
  if(running)fail('PRIMARY_SOURCE_FETCH_BUSY');
  if(db.records.length>=100)fail('PRIMARY_SOURCE_STORE_CAPACITY');
  const today=clock().slice(0,10),runs=db.events.filter(e=>e.action==='source.attempt'&&e.at.slice(0,10)===today).length;
  if(runs>=20)fail('PRIMARY_SOURCE_DAILY_CAP');
  const recent=db.records.findLast(x=>x.sourceId===sourceId);
  if(recent&&Date.parse(clock())-Date.parse(recent.at)<20_000)fail('PRIMARY_SOURCE_COOLDOWN');
  running=true;
  try{
   evt('source.attempt',{sourceId});
   const d=await retrieve(sourceId,{fetchFn,clock});
   fs.mkdirSync(payloads,{recursive:true});const p=path.join(payloads,d.source.contentSha256+'.json');
   if(!fs.existsSync(p))fs.writeFileSync(p,d.raw,{flag:'wx',mode:0o600});
   const {raw,...record}=d;record.id=crypto.randomUUID();record.at=clock();record.digest=sha(record);
   db.records.push(record);evt('source.saved',{sourceId,id:record.id,rawSha256:d.source.contentSha256,resultSha256:d.resultSha256});
   return get(record.id);
  }catch(e){evt('source.blocked',{sourceId,code:e.code||'OFFICIAL_SOURCE_UNAVAILABLE'});throw e;}
  finally{running=false;}
 }
 return {list,get,collect,verify:checked,status:()=>({version:'5.4',sources:SOURCES,records:db.records.length,rateLimit:20,modelCalls:0,orderEndpoints:0,trading:'OFF'})};
}
function attach(app,{service,ownerCheck}={}){
 let err=null;try{service||=create();}catch(e){err=e.code||'OFFICIAL_SOURCE_STORE_UNAVAILABLE';}
 app.use('/api/primary-sources-v54',localOnly);
 const owner=req=>{
  if(ownerCheck)return ownerCheck(req);
  try{const guard=require('../governance').current(),auth=req.headers?.authorization;
   return !!guard&&/^Bearer [A-Za-z0-9_-]{32,128}$/.test(auth||'')&&guard.authenticate(auth.slice(7))&&guard.verify()?.healthy===true;}catch{return false;}
 };
 const h=fn=>async(req,res)=>{res.setHeader('Cache-Control','no-store');if(err)return res.status(503).json({error:err});try{res.json(await fn(req));}catch(e){res.status(400).json({error:e.code||e.message});}};
 app.get('/api/primary-sources-v54/status',h(()=>service.status()));
 app.get('/api/primary-sources-v54/verify',h(()=>service.verify()));
 app.get('/api/primary-sources-v54/records',h(()=>({records:service.list()})));
 app.get('/api/primary-sources-v54/records/:id',h(req=>service.get(req.params.id)));
 app.post('/api/primary-sources-v54/collect',function guard(req,res,next){if(!owner(req))return res.status(401).json({error:'OWNER_GOVERNANCE_TOKEN_REQUIRED'});next();},h(req=>service.collect(req.body?.sourceId,req.body?.approval)));
 return service;
}
module.exports={SOURCES,FORMAT,normalize,retrieve,create,attach};

