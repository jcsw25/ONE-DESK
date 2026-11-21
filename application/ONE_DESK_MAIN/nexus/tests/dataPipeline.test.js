'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {create,normalise}=require('../dataPipeline');
function setup(jobs,request){const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-pipeline-')),configFile=path.join(directory,'config.json');fs.writeFileSync(configFile,JSON.stringify({version:1,enabled:true,minRequestGapMs:250,briefsEnabled:false,briefIntervalSeconds:300,jobs}));let clock=Date.parse('2026-11-16T00:00:00Z');return {directory,configFile,now:()=>clock,advance:n=>clock+=n,request};}
const job={id:'quote-BTC-USD',kind:'crypto_quote',asset:'BTC-USD',url:'https://api.exchange.coinbase.com/products/BTC-USD/ticker',intervalSeconds:60,maxAgeSeconds:120,enabled:true};
test('automatic fetch persists evidence/raw payload; lookup never fetches; restart retains due schedule',async()=>{
 let calls=0;const f=setup([job],async()=>{calls++;return Response.json({price:'100',time:new Date(f.now()).toISOString()});}),p=create(f);
 await p.tick();const r=p.lookup({asset:'BTC-USD'})[0];assert.equal(r.value.price,100);assert.match(r.id,/^data-/);assert.ok(p.raw(r.id).raw.includes('100'));
 await p.cachedRequest(job.url);assert.equal(calls,1);const restarted=create(f);await restarted.tick();assert.equal(calls,1);assert.equal(restarted.lookup({})[0].id,r.id);
 f.advance(180000);assert.equal(restarted.lookup({})[0].status,'stale');await assert.rejects(restarted.cachedRequest(job.url),/overdue/);fs.rmSync(f.directory,{recursive:true,force:true});
});
test('rate limits replace current result with unavailable and honour Retry-After',async()=>{
 let fail=false;const f=setup([job],async()=>fail?new Response('rate limited',{status:429,headers:{'Retry-After':'600'}}):Response.json({price:'100',time:new Date(f.now()).toISOString()})),p=create(f);
 await p.tick();fail=true;f.advance(61000);await p.tick();const r=p.lookup({})[0];assert.equal(r.status,'unavailable');assert.equal(r.value,null);assert.match(r.error,/429/);assert.ok(p.snapshot().sourceHealth[0].nextAt>=f.now()+600000);await assert.rejects(p.cachedRequest(job.url),/429/);fs.rmSync(f.directory,{recursive:true,force:true});
});
test('tampered raw payload is refused instead of supplied as cached evidence',async()=>{
 const f=setup([job],async()=>Response.json({price:100,time:new Date(f.now()).toISOString()})),p=create(f);await p.tick();const record=p.lookup({})[0];
 fs.writeFileSync(path.join(f.directory,'raw',record.rawRef),'altered source');
 await assert.rejects(p.cachedRequest(job.url),/integrity check/);assert.throws(()=>p.raw(record.id),/integrity check/);fs.rmSync(f.directory,{recursive:true,force:true});
});
test('disabled/unconfigured sources never fetch; source changes cannot relabel old evidence',async()=>{
 const f=setup([job],async()=>Response.json({price:100,time:new Date(f.now()).toISOString()})),p=create(f);await p.tick();const config=p.config();config.jobs[0].enabled=false;p.update(config);await assert.rejects(p.cachedRequest(job.url),/disabled/);
 config.jobs[0]={...job,url:'https://api.exchange.coinbase.com/products/ETH-USD/ticker',asset:'ETH-USD'};p.update(config);assert.equal(p.lookup({})[0].value,undefined);assert.equal(p.lookup({})[0].status,'pending');await assert.rejects(p.cachedRequest('https://example.com/secret'),/not an Owner/);
 assert.throws(()=>p.update({...config,jobs:[{...job,url:'http://127.0.0.1/private'}]}),/Invalid source/);fs.rmSync(f.directory,{recursive:true,force:true});
});
test('missing SEC identity is explicitly blocked without a network request',async()=>{
 const f=setup([{...job,id:'filings',kind:'filings',asset:'TSLA',url:'https://data.sec.gov/submissions/CIK0001318605.json'}],async()=>{throw Error('Should not fetch');}),p=create(f);await p.tick();assert.match(p.lookup({})[0].error,/contact email/);fs.rmSync(f.directory,{recursive:true,force:true});
});
test('SEC submissions register the actual financial document without bypassing Owner disable controls',async()=>{
 const filing={...job,id:'filings-TSLA',asset:'TSLA',kind:'filings',url:'https://data.sec.gov/submissions/CIK0001318605.json'};
 const f=setup([filing],async()=>Response.json({name:'Tesla',cik:'1318605',filings:{recent:{accessionNumber:['0001318605-26-000001'],form:['10-Q'],filingDate:['2026-11-01'],reportDate:['2026-09-30'],primaryDocument:['report.htm']}}}));
 const p=create({...f,secContact:'test@example.test'});await p.tick();const config=p.config(),child=config.jobs.find(j=>j.id==='filing-document-TSLA');assert.match(child.url,/Archives\/edgar\/data\/1318605\/000131860526000001\/report.htm/);child.enabled=false;p.update(config);
 assert.equal(p.lookup({id:child.id})[0].status,'disabled');assert.equal(create(f).config().jobs.find(j=>j.id===child.id).enabled,false);fs.rmSync(f.directory,{recursive:true,force:true});
});
test('normalisation rejects future prices and labels filing metadata rather than inventing full-document analysis',()=>{
 const now=Date.parse('2026-11-16T00:00:00Z');assert.throws(()=>normalise(job,JSON.stringify({price:100,time:'2030-01-01'}),now),/future/);
 const r=normalise({...job,kind:'filings'},JSON.stringify({name:'Example',cik:'123',filings:{recent:{accessionNumber:['001-26-01'],form:['10-Q'],filingDate:['2026-11-01'],reportDate:['2026-09-30'],primaryDocument:['example.htm']}}}),now);assert.match(r.limitation,/metadata/);assert.equal(r.value.filings[0].form,'10-Q');
});
test('briefs require real source references and persist, never fabricated summaries',async()=>{
 const rss={...job,id:'news',kind:'rss',url:'https://news.google.com/rss/search?q=test'},f=setup([rss],async()=>new Response('<rss><channel><item><title>Example announcement</title><link>https://example.com/a</link><pubDate>Sun, 15 Nov 2026 23:00:00 GMT</pubDate></item></channel></rss>'));
 const p=create({...f,canSummarise:()=>true,summarise:async records=>({text:'A headline was retrieved.',sourceIds:[records[0].id]})}),config=p.config();config.briefsEnabled=true;p.update(config);await p.tick();assert.equal(p.snapshot().briefs[0].status,'UNVERIFIED');assert.match(p.snapshot().briefs[0].sourceIds[0],/^data-/);assert.equal(create(f).snapshot().briefs.length,1);fs.rmSync(f.directory,{recursive:true,force:true});
});
