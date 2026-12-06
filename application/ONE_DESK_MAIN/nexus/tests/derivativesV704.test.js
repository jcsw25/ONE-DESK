'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const feed=require('../derivativesMarketV704'),paper=require('../derivativesPaperV704');
const stamp=n=>new Date(n).toISOString();
function raw(s='BTC',n=Date.now(),mark=100,sz=100000){
 const b={coin:s,time:n-1000,levels:[[{px:String(mark-.10),sz:String(sz),n:1},{px:String(mark-.2),sz:String(sz),n:1}],
  [{px:String(mark+.10),sz:String(sz),n:1},{px:String(mark+.2),sz:String(sz),n:1}]]};
 const meta=[{universe:[{name:s,szDecimals:4,maxLeverage:40}]},[{markPx:String(mark),oraclePx:String(mark+0.01),funding:'0.000012',openInterest:'9000',dayNtlVlm:'1000000'}]];
 return {b,meta};
}
function q(s='BTC',n=Date.now(),mark=100,sz=100000){const {meta,b}=raw(s,n,mark,sz);return feed.validateSnapshot(meta,b,s,n);}
function ctx(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v704-perp-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));let n=Date.now();const file=path.join(dir,'ledger.json');
 const account=paper.create({file,now:()=>n});return {a:account,file,now:()=>n,advance:ms=>{n+=ms;},quote:(s='BTC',px=100,sz=100000)=>q(s,n,px,sz)};}
let id=0;const ord=(x={})=>({symbol:'BTC',side:'LONG',type:'MARKET',notionalUsd:1000,leverage:50,stopPct:2,takePct:4,clientOrderId:'v704-order-'+(++id),...x});
const near=(x,y,t=0.03)=>assert(Math.abs(x-y)<t,`${x} != ${y}`);

test('public perp feed: metadata, mark, book and provenance never assert an exchange mark timestamp',()=>{
 const f=q();assert.equal(f.marketType,'PERPETUAL');assert.equal(f.symbol,'BTC');assert.equal(f.markPx,100);assert.equal(f.markProviderSourceTimestamp,null);assert.equal(f.maxVenueLeverage,40);assert.equal(f.fundingRate,.000012);assert.equal(f.venueMarginTierVerified,false);
});
test('reject unsupported assets, stale books, malformed mark, inverted depth and crossed markets',()=>{
 const n=Date.now(),{meta,b}=raw();assert.throws(()=>feed.validateSnapshot(meta,b,'XRP',n),/UNSUPPORTED/);
 b.time=n-27000;assert.throws(()=>feed.validateSnapshot(meta,b,'BTC',n),/STALE/);b.time=n-1000;
 meta[1][0].markPx=null;assert.throws(()=>feed.validateSnapshot(meta,b,'BTC',n),/UNVERIFIED/);meta[1][0].markPx='100';
 b.levels[0][0].px='104';assert.throws(()=>feed.validateSnapshot(meta,b,'BTC',n),/SORTED|CROSSED/);
});
test('read-only /info client posts only allowed info payloads and validates response',async()=>{
 const n=Date.now(),{meta,b}=raw('ETH',n);let calls=[];const client=feed.create({now:()=>n,fetchFn:async(url,o)=>{calls.push({url,method:o.method,body:JSON.parse(o.body)});return {ok:true,json:async()=>JSON.parse(o.body).type==='metaAndAssetCtxs'?meta:b};}});
 const x=await client.quote('ETH');assert.equal(x.instrument,'ETH-USD-PERP');assert.equal(calls.length,2);assert(calls.every(z=>z.url==='https://api.hyperliquid.xyz/info'&&z.method==='POST'));assert.deepEqual(calls.map(x=>x.body.type).sort(),['l2Book','metaAndAssetCtxs'].sort());
});
test('candles exclude unclosed bar and preserve actual OHLCV; reject unsupported interval',async()=>{
 let n=Date.now();const data=[{t:n-120000,T:n-60001,o:'100',h:'102',l:'99',c:'101',v:'120'},{t:n-60000,T:n+50,o:'101',h:'104',l:'100',c:'103',v:'75'}];
 const x=feed.create({now:()=>n,fetchFn:async()=>({ok:true,json:async()=>data})});const r=await x.candles('BTC','1m');assert.equal(r.bars.length,1);assert.equal(r.bars[0].volume,120);await assert.rejects(()=>x.candles('BTC','13m'),/INTERVAL/);
});
test('separate derivatives account cannot touch old $100k spot account',t=>{
 const f=ctx(t),old=path.join(path.dirname(f.file),'spot.json');fs.writeFileSync(old,'{"protected":true}');const before=fs.readFileSync(old,'utf8');
 assert.equal(f.a.summary().balanceUsd,100000);assert.equal(f.a.summary().mode,'DERIVATIVES_REFERENCED_PAPER');assert.equal(f.a.summary().enabled,false);
 f.a.control(true);f.a.submit(ord(),f.quote());assert.equal(fs.readFileSync(old,'utf8'),before);assert.equal(f.a.summary().positions.length,1);
});
test('market book-walk requires observed liquidity and applies adverse slippage; no imaginary partial fills',t=>{
 const f=ctx(t);f.a.control(true);assert.throws(()=>f.a.submit(ord({notionalUsd:300000}),f.quote('BTC',100,5)),/BOOK_DEPTH_INSUFFICIENT/);
 assert.equal(f.a.summary().positions.length,0);assert.equal(f.a.summary().balanceUsd,100000);
 f.a.submit(ord(),f.quote());assert(f.a.summary().positions[0].entry>100.1);assert(f.a.summary().balanceUsd<100000);
});
test('margin levels 1x 5x 10x 25x 50x; leverage never multiplies price PnL twice',t=>{
 for(const leverage of [1,5,10,25,50]){const f=ctx(t);f.a.control(true);f.a.submit(ord({notionalUsd:1000,leverage}),f.quote());
  near(f.a.summary().usedMarginUsd,1000/leverage,.00001);const p=f.a.summary().positions[0];
  f.advance(5000);const result=f.a.close('BTC',f.quote('BTC',101));near(f.a.summary().balanceUsd,100000-p.entryFeeUsd+result.netUsd);assert.equal(f.a.audit().reconciliation.status,'RECONCILED');
 }
});
test('limit orders reserve margin, do not pretend passive touches fill, can cancel',async t=>{
 const f=ctx(t);f.a.control(true);const r=f.a.submit(ord({type:'LIMIT',limitPrice:99,leverage:10}),f.quote());assert.equal(r.order.status,'PENDING');near(f.a.summary().reservedMarginUsd,100);
 f.advance(8000);await f.a.observe(async()=>f.quote('BTC',99.2));assert.equal(f.a.summary().positions.length,0);
 f.a.cancel(r.order.id);assert.equal(f.a.summary().reservedMarginUsd,0);
});
test('marketable limit only fills when book-walk price is within limit',t=>{
 const f=ctx(t);f.a.control(true);const r=f.a.submit(ord({type:'LIMIT',limitPrice:100.5}),f.quote());assert.equal(r.order.status,'FILLED');
 const g=ctx(t);g.a.control(true);const s=g.a.submit(ord({type:'LIMIT',limitPrice:100.1}),g.quote());assert.equal(s.order.status,'PENDING');
});
test('observed stop exits at simulated executable book and not guaranteed stop price',async t=>{
 const f=ctx(t);f.a.control(true);f.a.submit(ord({stopPct:1}),f.quote());const p=f.a.summary().positions[0];f.advance(8000);
 await f.a.observe(async()=>f.quote('BTC',98.5));const s=f.a.summary();assert.equal(s.positions.length,0);
 const close=s.events.find(x=>x.kind==='CLOSE');assert(close.data.fill<p.stop);assert.equal(close.data.performanceStatus,'PROVISIONAL_FUNDING_UNSETTLED');
});
test('unknown price path freezes high leverage without booking a favourable exit',async t=>{
 const f=ctx(t);f.a.control(true);f.a.submit(ord(),f.quote());const old=f.a.summary().balanceUsd;
 f.advance(40000);await f.a.observe(async()=>f.quote('BTC',110));const s=f.a.summary();assert.equal(s.riskHalt,true);assert.equal(s.enabled,false);assert.equal(s.positions.length,1);near(s.balanceUsd,old);assert(s.events.some(x=>x.kind==='EXECUTION_OUTCOME_UNCERTAIN'));
 assert.throws(()=>f.a.control(true),/RISK_HALTED/);
 assert.throws(()=>f.a.close('BTC',f.quote('BTC',110)),/REQUIRES_EXPLICIT|MODE_DISABLED/);
 const result=f.a.close('BTC',f.quote('BTC',110),{acknowledgeUncertainty:true});assert.equal(result.performanceStatus,'EXECUTION_OUTCOME_UNCERTAIN');
 assert.equal(f.a.audit().performance.uncertainCloses,1);
});
test('restart pauses paper trading but preserves recorded PnL and journal',t=>{
 const f=ctx(t);f.a.control(true);f.a.submit(ord(),f.quote());f.advance(3000);f.a.close('BTC',f.quote('BTC',101));const s=f.a.summary(),hash=f.a.verify();
 const fresh=paper.create({file:f.file,now:f.now});near(fresh.summary().balanceUsd,s.balanceUsd);assert.equal(fresh.summary().enabled,false);assert.equal(fresh.verify(),hash);
});
test('duplicate client order ID is idempotent',t=>{
 const f=ctx(t);f.a.control(true);const r=ord();f.a.submit(r,f.quote());const s=f.a.submit(r,f.quote());assert.equal(s.duplicate,true);assert.equal(f.a.summary().orders.length,1);
});
test('tampering with event data or cash blocks reload',t=>{
 const f=ctx(t);f.a.control(true);f.a.submit(ord(),f.quote());const raw=JSON.parse(fs.readFileSync(f.file,'utf8'));raw.balanceUsd=100000;
 fs.writeFileSync(f.file,JSON.stringify(raw));assert.throws(()=>paper.create({file:f.file,now:f.now}),/STATE_DIGEST|BALANCE_RECONCILIATION/);
});
test('derivatives routes are local-only, protect all mutations and expose no live exchange orders',async t=>{
 const f=ctx(t),market={quote:async()=>f.quote(),candles:async()=>({bars:[]})};const app={handlers:{},use(path,fn){this.middleware={path,fn};},get(path,fn){this.handlers['GET '+path]=fn;},post(path,fn){this.handlers['POST '+path]=fn;}};
 require('../derivativesRoutesV704').attach(app,{market,paper:f.a,timerEnabled:false});const call=async(x,body={})=>{let status=200,result;await app.handlers['POST '+x]({body},{set(){return this;},status(n){status=n;return this;},json(obj){result=obj;}});return {status,result};};
 assert.equal(typeof app.middleware.fn,'function');assert.equal((await call('/api/derivatives-v704/paper/order',ord())).status,400);
 assert.equal((await call('/api/derivatives-v704/paper/control',{enabled:true,acknowledge:'SIMULATION ONLY'})).status,200);
 assert.equal((await call('/api/derivatives-v704/paper/order',{...ord(),confirm:'PAPER ORDER'})).status,200);
 assert.equal(Object.keys(app.handlers).filter(x=>/\b(exchange|broker|real-order)\b/i.test(x)).length,0);
});
test('provider outage beyond risk window halts account before a profitable synthetic exit can be recorded',async t=>{
 const f=ctx(t);f.a.control(true);f.a.submit(ord(),f.quote());f.advance(45000);
 await f.a.observe(async()=>{throw Error('PERP_NETWORK_DOWN')});const x=f.a.summary();assert.equal(x.riskHalt,true);assert.equal(x.enabled,false);assert.equal(x.positions.length,1);
 assert(x.events.some(e=>e.kind==='EXECUTION_OUTCOME_UNCERTAIN'&&e.data.reason==='PROVIDER_UNAVAILABLE_BEYOND_RISK_WINDOW'));
});
test('two correlated positions share margin, and cross liquidation with uncertain sequence freezes without invented fills',async t=>{
 const f=ctx(t);f.a.control(true);f.a.submit(ord({symbol:'BTC',notionalUsd:200000,leverage:50,stopPct:.2}),f.quote('BTC',100));
 f.a.submit(ord({symbol:'ETH',notionalUsd:200000,leverage:50,stopPct:.2}),f.quote('ETH',100));
 const x=f.a.summary();assert.equal(x.positions.length,2);near(x.usedMarginUsd,8000);
 f.advance(8000);await f.a.observe(async s=>f.quote(s,50));
 const result=f.a.summary();assert.equal(result.riskHalt,true);assert(result.positions.length>=1);
 assert(result.events.some(e=>e.kind==='EXECUTION_OUTCOME_UNCERTAIN'&&e.data.reason==='MULTI_MARKET_CROSS_LIQUIDATION_SEQUENCE_UNOBSERVED'));
});
test('invalid funding and missing mark context fail closed, not defaulted to a plausible zero rate',()=>{
 const n=Date.now(),{meta,b}=raw();meta[1][0].funding=null;
 assert.throws(()=>feed.validateSnapshot(meta,b,'BTC',n),/UNVERIFIED/);
});
test('strict order preflight rejects leverage > 50 and expenses beyond shared cash',t=>{
 const f=ctx(t);f.a.control(true);assert.throws(()=>f.a.submit(ord({leverage:51}),f.quote()),/LEVERAGE/);
 assert.throws(()=>f.a.submit(ord({notionalUsd:3000000,leverage:50,stopPct:5}),f.quote()),/MAX_STOP_RISK|INSUFFICIENT/);
 assert.equal(f.a.summary().positions.length,0);
});
test('all completed forecasts and the existing v703 integration service remain registered',()=>{
 const src=fs.readFileSync(path.join(__dirname,'../server.js'),'utf8');assert.match(src,/require\('\.\/institution\/tradingIntegrityV703'\)\.attach\(app/);
 assert.match(src,/require\('\.\/derivativesRoutesV704'\)\.attach\(app\)/);
 const html=fs.readFileSync(path.join(__dirname,'../public/derivatives-terminal-v704.html'),'utf8');const js=fs.readFileSync(path.join(__dirname,'../public/derivatives-terminal-v704.js'),'utf8');
 for(const id of ['candles','volume','rsiCanvas','orderForm','positions','orders','leverage','audit','quality'])assert(html.includes('id="'+id+'"'));
 assert.match(js,/function render\(/);assert.match(js,/const sma=/);assert.doesNotMatch(js,/exchange\/order|wallet\/sign/i);
});
test('restarting after a price-monitoring blackout flags open exposure as uncertain before re-enabling',t=>{
 const f=ctx(t);f.a.control(true);f.a.submit(ord(),f.quote());f.advance(35000);
 const restored=paper.create({file:f.file,now:f.now});const x=restored.summary();assert.equal(x.riskHalt,true);assert.equal(x.enabled,false);
 assert(x.events.some(e=>e.kind==='EXECUTION_OUTCOME_UNCERTAIN'&&e.data.reason==='APPLICATION_DOWNTIME_WITH_OPEN_POSITIONS'));
 assert.throws(()=>restored.control(true),/RISK_HALTED/);
});
test('immutable book evidence independently replays synthetic entry and exit prices',t=>{
 const f=ctx(t);f.a.control(true);f.a.submit(ord(),f.quote());f.advance(3000);f.a.close('BTC',f.quote('BTC',102));
 const a=f.a.audit();assert.equal(a.reconciliation.status,'RECONCILED');assert.equal(a.reconciliation.fillEventsReplayed,2);
 const events=f.a.summary().events;for(const e of events.filter(x=>x.kind==='OPEN'||x.kind==='CLOSE')){
  assert(e.data.executionBookEvidence.sourceDigest);assert(e.data.executionBookEvidence.bids.length);
 }
});
test('market directory includes newly listed and USDC venue contracts and the ledger accepts a fresh qualified book',async t=>{
 const n=Date.now(),{meta,b}=raw('xyz:ABC',n);
 meta[0].collateralToken=0;
 const client=feed.create({now:()=>n,fetchFn:async(url,opt)=>{
  const req=JSON.parse(opt.body);
  const data={perpDexs:[null,{name:'xyz'}],spotMeta:{tokens:[{name:'USDC',index:0}]},meta:req.dex?meta[0]:{universe:[{name:'XRP'},{name:'OLD',isDelisted:true}]},metaAndAssetCtxs:meta,l2Book:b};
  return {ok:true,json:async()=>data[req.type]};
 }});
 assert.deepEqual((await client.markets()).symbols,['XRP','xyz:ABC']);
 const ticket=ctx(t);ticket.a.control(true);const snap=await client.quote('xyz:ABC');const order=ticket.a.submit(ord({symbol:'xyz:ABC',leverage:2}),snap);
 assert.equal(order.order.status,'FILLED');assert.equal(order.order.symbol,'xyz:ABC');
});
