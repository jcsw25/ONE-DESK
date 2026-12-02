'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const feed=require('../deskMarketFeed'),paper=require('../deskPaper'),venues=require('../deskVenues'),agents=require('../deskAgents'),tradingDesk=require('../tradingDesk');
const fixture=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-desk-v18-'));
const observed=(at=Date.now())=>({status:'observed',price:100,provider:'test-only observed quote',sourceAt:new Date(at-1000).toISOString(),fetchedAt:new Date(at).toISOString()});
test('five clear instruments with separate primary references and TradingView symbols',()=>{
 assert.deepEqual(Object.keys(feed.ASSETS),['sp500','btc','gold','oil','nvda']);assert.equal(feed.ASSETS.nvda.chart,'NASDAQ:NVDA');assert.ok(feed.ASSETS.gold.instrument.includes('futures'));assert.ok(feed.ASSETS.sp500.instrument.includes('not directly tradable'));
});
test('Yahoo quote validates source and does not fabricate inaccessible data',async()=>{
 const now=Date.UTC(2026,10,18,12);
 const result=feed.yQuote({chart:{result:[{meta:{regularMarketPrice:123.45,regularMarketTime:now/1000,chartPreviousClose:120,currency:'USD'}}]}},feed.ASSETS.nvda,now);assert.equal(result.price,123.45);assert.ok(result.changePct>0);
 const failure=await feed.quote('oil',{http:async()=>{throw Error('HTTP 403');},now:()=>now,force:true});assert.equal(failure.status,'unavailable');assert.equal(failure.price,null);
});
test('Coinbase BTC quote has spot reference rather than fictional perp price',()=>{
 const q=feed.cQuote({price:'100000.13',time:'2026-11-18T12:00:00.000Z'},feed.ASSETS.btc,Date.UTC(2026,10,18,12,1));assert.equal(q.price,100000.13);assert.equal(q.isDerivative,false);assert.match(q.instrument,/spot/);
});
test('20/50 SMA, RSI and volatility derived strictly from historical bars',()=>{
 const start=Date.UTC(2026,0,1);const bars=Array.from({length:91},(_,i)=>({time:start+i*86400000,close:90+i,high:91+i,low:89+i}));
 const r=feed.summarizeBars(bars,feed.ASSETS.btc);assert.equal(r.bars,91);assert.equal(r.rsi14,100);assert.ok(r.sma20>r.sma50);assert.ok(r.volatility20Pct>0);assert.ok(r.range20.high>r.range20.low);
 assert.throws(()=>feed.summarizeBars(bars.slice(0,30),feed.ASSETS.btc),/Insufficient/);
});
test('malformed or off-domain RSS articles cannot be injected into news feed',()=>{
 const now=Date.parse('2026-11-18T12:00:00Z');const xml=`<rss><channel><item><title>Primary source &amp; verification</title><link>https://news.google.com/rss/articles/a</link><source>Provider</source><pubDate>Wed, 18 Nov 2026 10:00:00 GMT</pubDate></item><item><title>Untrusted</title><link>https://evil.example/track</link><pubDate>Wed, 18 Nov 2026 10:00:00 GMT</pubDate></item></channel></rss>`;
 const out=feed.parseRss(xml,now);assert.equal(out.length,1);assert.match(out[0].title,/& verification/);assert.equal(out[0].verifiedArticle,false);
});
test('paper simulator starts paused, records audit chain, stays separate from live execution',()=>{
 const folder=fixture(),file=path.join(folder,'paper.json');const p=paper.create({file});
 assert.equal(p.snapshot().paperEnabled,false);assert.throws(()=>p.order({assetId:'btc',action:'open',side:'long',notionalUsd:100},observed()),/paused/);
 p.toggle(true);const opened=p.order({assetId:'btc',action:'open',side:'long',notionalUsd:250},observed());assert.ok(opened.positions.btc);assert.equal(opened.trading,'LIVE ORDERS OFF');assert.ok(opened.cash<100000);
 const closed=p.order({assetId:'btc',action:'close',side:'long'},observed());assert.equal(Object.keys(closed.positions).length,0);assert.ok(closed.events.length>=3);
 const reload=paper.create({file});assert.equal(reload.checkJournal(),closed.lastHash);fs.rmSync(folder,{recursive:true,force:true});
});
test('paper cannot use stale, synthetic or user-supplied quotes; strict notional/exposure limits',()=>{
 const folder=fixture(),p=paper.create({file:path.join(folder,'paper.json')});p.toggle(true);
 assert.throws(()=>p.order({assetId:'btc',action:'open',side:'long',notionalUsd:100},{status:'unavailable',price:100}),/Observed/);
 assert.throws(()=>p.order({assetId:'btc',action:'open',side:'long',notionalUsd:100},observed(Date.now()-5*86400000)),/expired/);
 assert.throws(()=>p.order({assetId:'btc',action:'open',side:'long',notionalUsd:3000},observed()),/outside/);
 assert.throws(()=>p.order({assetId:'btc',action:'open',side:'long',notionalUsd:0},observed()),/outside/);fs.rmSync(folder,{recursive:true,force:true});
});
test('tampering with paper receipts causes failure rather than silent reset',()=>{
 const folder=fixture(),file=path.join(folder,'paper.json');const p=paper.create({file});p.toggle(true);const raw=JSON.parse(fs.readFileSync(file,'utf8'));raw.events[0].details.enabled='tampered';fs.writeFileSync(file,JSON.stringify(raw));assert.throws(()=>paper.create({file}),/hash chain mismatch/);fs.rmSync(folder,{recursive:true,force:true});
});
test('venue inspection dynamically enumerates native and builder-deployed perps via unsigned public /info',async()=>{
 const calls=[];const result=await venues.inspect({fetchFn:async(url,opts)=>{calls.push({url,opts});const input=JSON.parse(opts.body);
   if(input.type==='perpDexs')return {ok:true,json:async()=>[null,{name:'xyz',fullName:'Example DEX'},{name:'abc'}]};
   if(input.type==='allPerpMetas')return {ok:true,json:async()=>[
    [{universe:[{name:'BTC',maxLeverage:20}]},[{markPx:'65000',funding:'0.0001'}]],
    [{universe:[{name:'xyz:NVDA',maxLeverage:5},{name:'xyz:SP500'}]},[{markPx:'150',oraclePx:'149'},{markPx:'7000'}]],
    [{universe:[{name:'abc:WTI'},{name:'abc:XYZ100'}]},[{markPx:'71'},{markPx:'999'}]]
   ]};throw Error('unexpected request');}});
 assert.equal(result.status,'observed');assert.equal(result.ordersPlaced,0);assert.equal(result.credentialsUsed,false);
 assert.equal(result.markets.length,4);assert.equal(result.markets.find(m=>m.assetId==='nvda').dex,'Example DEX');
 assert.equal(result.markets.find(m=>m.assetId==='oil').name,'abc:WTI');assert.equal(calls.length,2);
 assert.ok(calls.every(c=>c.url.endsWith('/info')&&['allPerpMetas','perpDexs'].includes(JSON.parse(c.opts.body).type)));
});
test('venue metadata failure is explicit and never misrepresented as a confirmed listing',async()=>{
 const x=await venues.inspect({fetchFn:async()=>({ok:false,status:403})});
 assert.equal(x.status,'unavailable');assert.match(x.error,/403/);assert.equal(x.ordersPlaced,0);
});
test('five detailed research dossiers have distinctive scenarios, measurement and instrument distinctions',()=>{
 const data=require('../deskDossiers');assert.deepEqual(Object.keys(data.DOSSIERS),Object.keys(feed.ASSETS));
 for(const [id,d] of Object.entries(data.DOSSIERS)){
  assert.equal(d.scenarios.length,3,id);assert.ok(d.datasets.length>=4,id);assert.ok(d.catalystChecklist.length>=4,id);
  assert.ok(d.riskChecklist.length>=4,id);assert.ok(d.recommendedSources.length>=3,id);
  assert.ok(d.executionPath.length>100,id);assert.ok(d.scenarios.every(s=>s.trigger&&s.test&&s.disproof));
 }
 assert.match(data.get('oil').executionPath,/futures/i);assert.match(data.get('nvda').executionPath,/broker/i);
 assert.equal(data.get('notanasset'),null);
});
test('desk agents are unique pilot identities and their prompts disallow trading',()=>{
 assert.equal(agents.AGENTS.length,2);assert.notEqual(agents.AGENTS[0].id,agents.AGENTS[1].id);const text=agents.prompt(agents.AGENTS[0],feed.ASSETS.nvda,{quote:observed()},'asset');assert.match(text,/No broker\/account access/);assert.match(text,/NVIDIA/);const venue=agents.prompt(agents.AGENTS[1],null,{},'venue');assert.match(venue,/MetaMask/);assert.match(venue,/public web research only/i);
});
test('no Hermes call if disabled; never silent local model fallback',async()=>{
 const old=process.env.LUNA_HERMES_PROBE;process.env.LUNA_HERMES_PROBE='0';try{await assert.rejects(()=>agents.runHermes(agents.AGENTS[0],'test'),/disabled/);}finally{if(old===undefined)delete process.env.LUNA_HERMES_PROBE;else process.env.LUNA_HERMES_PROBE=old;}
});
test('desk agent report queue stores model responses only on actually completed runner',async()=>{
 const folder=fixture(),file=path.join(folder,'reports.json');const service=agents.create({file,runner:async(agent)=>({text:'Actual model fixture for '+agent.name,sessionId:'fixture:'+agent.id,modelRequested:'test-model'})});
 service.queue({kind:'venue',agentIds:['meridian','circuit']});await service.processQueue();const s=service.overview();assert.equal(s.reports.length,2);assert.equal(s.jobs.filter(x=>x.status==='completed').length,2);assert.equal(service.get(s.reports[0].id).verification,'MODEL TEXT / NOT INDEPENDENTLY VERIFIED');fs.rmSync(folder,{recursive:true,force:true});
});
test('desk reports failed tool/model calls as errors, without fabricated reports',async()=>{
 const folder=fixture(),service=agents.create({file:path.join(folder,'reports.json'),runner:async()=>{throw Error('TEST_PROVIDER_OUTAGE');}});
 service.queue({kind:'venue',agentIds:['circuit']});await service.processQueue();const s=service.overview();assert.equal(s.reports.length,0);assert.equal(s.jobs[0].status,'failed');assert.match(s.jobs[0].error,/TEST_PROVIDER_OUTAGE/);fs.rmSync(folder,{recursive:true,force:true});
});
test('notes never claim an Agent identity and reject non-HTTPS links',()=>{
 const folder=fixture(),file=path.join(folder,'notes.json');const s=tradingDesk.makeNotes(file);
 assert.throws(()=>s.add({assetId:'nvda',text:'note',sourceUrl:'javascript:alert(1)'}),/HTTPS/);const n=s.add({assetId:'nvda',text:'Caution',sourceUrl:'https://investor.nvidia.com/'});assert.equal(n.author,'Owner');assert.equal(n.kind,'owner_note');assert.equal(s.list('nvda').length,1);fs.rmSync(folder,{recursive:true,force:true});
});
test('no live order API or wallet signing code in desk modules',()=>{
 const main=['../deskMarketFeed.js','../deskPaper.js','../deskVenues.js','../deskAgents.js','../tradingDesk.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n');assert.doesNotMatch(main,/fetch\(\s*['"`]https:\/\/api\.hyperliquid\.xyz\/exchange/);assert.doesNotMatch(main,/privateKey\s*[:=]/);assert.doesNotMatch(main,/eth_sendTransaction/);assert.match(main,/NO \/exchange endpoint/);
});
test('Hermes live-request adapter uses real exported gateway connector and accepts a completed isolated session',async()=>{
 const {EventEmitter}=require('node:events');const old=process.env.LUNA_HERMES_PROBE;process.env.LUNA_HERMES_PROBE='1';let opened=false;let methods=[];
 const socket=new EventEmitter();socket.close=()=>{};socket.send=payload=>{const x=JSON.parse(payload);methods.push(x.method);
  if(x.method==='runtime.describe')process.nextTick(()=>socket.emit('message',JSON.stringify({jsonrpc:'2.0',id:x.id,result:{session_create:{parameters:['model','toolsets','safe_mode','ignore_user_config','yolo','accept_hooks','max_turns','checkpoints']}}})));
  if(x.method==='session.create')process.nextTick(()=>socket.emit('message',JSON.stringify({jsonrpc:'2.0',id:x.id,result:{session_id:'desk-test-session',info:{enabled_toolsets:['web']}}})));
  if(x.method==='prompt.submit')process.nextTick(()=>{socket.emit('message',JSON.stringify({jsonrpc:'2.0',id:x.id,result:{accepted:true}}));socket.emit('message',JSON.stringify({jsonrpc:'2.0',method:'event',params:{session_id:'desk-test-session',type:'message.complete',payload:{text:'Controlled research test only'}}}));});};
 try{const result=await agents.runHermes(agents.AGENTS[0],'Research hypothesis only',{getConnection:async()=>({state:'attached',connection:{url:'ws://127.0.0.1:8642/api/ws',protocols:['hermes-gateway-v1','hermes-gateway-ticket.mock']}}),connect:async()=>{opened=true;return socket;},timeout:2000});assert.ok(opened);assert.equal(result.text,'Controlled research test only');assert.deepEqual(methods,['runtime.describe','session.create','prompt.submit']);}finally{if(old===undefined)delete process.env.LUNA_HERMES_PROBE;else process.env.LUNA_HERMES_PROBE=old;}
});
