'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {create,LIMITS,validRequest}=require('../terminalPaperV691');
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'lunadesk-cross-'));
const make=(t)=>{let clock=Date.now();const dir=temp();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return {account:create({file:path.join(dir,'ledger.json'),now:()=>clock}),file:path.join(dir,'ledger.json'),clock:()=>clock,advance:ms=>{clock+=ms;},quote:(symbol,price)=>({symbol,price,provider:'Coinbase Exchange public ticker',at:new Date(clock).toISOString(),retrievedAt:new Date(clock).toISOString()})};};
const newOrder=(opts={})=>({symbol:'BTC',side:'LONG',type:'MARKET',notionalUsd:1000,leverage:5,stopPct:1,takePct:3,clientOrderId:'cross-'+Math.random().toString(36).slice(2),...opts});
const near=(a,b,tolerance=.01)=>assert(Math.abs(a-b)<=tolerance,`${a} != ${b}`);

test('A single shared $100,000 balance starts with 50x leverage available on all four markets',t=>{
 const f=make(t),a=f.account,s=a.summary();assert.equal(s.marginMode,'CROSS');assert.equal(s.balanceUsd,100000);assert.equal(s.paperEquityUsd,100000);assert.equal(s.availableMarginUsd,100000);assert.equal(s.usedMarginUsd,0);assert.equal(s.limits.maxLeverage,50);assert.equal(s.enabled,false);
 for(const symbol of ['BTC','ETH','SOL','DOGE'])validRequest(newOrder({symbol,leverage:50}));
 assert.throws(()=>validRequest(newOrder({leverage:51})),/LEVERAGE/);assert.throws(()=>validRequest(newOrder({leverage:0})),/LEVERAGE/);assert.throws(()=>validRequest(newOrder({leverage:2.5})),/LEVERAGE/);
});

test('50x cross-margin LONG: notional, shared margin, opening fee, mark P&L and realized cash balance reconcile',async t=>{
 const f=make(t),a=f.account;a.toggle(true);const r=a.submit(newOrder({notionalUsd:200000,leverage:50,stopPct:1.5,takePct:3}),f.quote('BTC',100));
 assert.equal(r.order.status,'FILLED');assert.equal(r.summary.positions[0].leverage,50);near(r.summary.usedMarginUsd,4000);near(r.summary.reservedMarginUsd,0);
 near(r.summary.balanceUsd,99800);near(r.summary.availableMarginUsd,r.summary.paperEquityUsd-r.summary.usedMarginUsd); // mark-to-market includes simulated entry slippage + estimated closing costs
 f.advance(30000);await a.monitor(async symbol=>f.quote(symbol,100.5));const m=a.summary();
 assert(m.paperEquityUsd>99800);assert(m.unrealizedUsd>0);near(m.paperEquityUsd,m.balanceUsd+m.unrealizedUsd);
 const pos=m.positions[0];near(pos.unrealizedGrossUsd,pos.quantity*(100.5-pos.entry),.01);near(pos.initialMarginUsd,4000);
 const result=a.close('BTC',f.quote('BTC',101));const end=a.summary();near(end.balanceUsd,100000+result.roundTripNetUsd,.02);near(end.paperEquityUsd,end.balanceUsd);assert.equal(end.usedMarginUsd,0);assert.equal(end.positions.length,0);assert.equal(end.orders[0].status,'FILLED');assert(end.equityHistory.length>=3);assert.equal(a.verify().length,64);
});

test('shared cross margin supports simultaneous gains and losses across instruments without separate $100k wallets',async t=>{
 const f=make(t),a=f.account;a.toggle(true);
 a.submit(newOrder({symbol:'BTC',notionalUsd:50000,leverage:10,stopPct:4,takePct:10}),f.quote('BTC',100));
 a.submit(newOrder({symbol:'ETH',side:'SHORT',notionalUsd:50000,leverage:25,stopPct:4,takePct:10}),f.quote('ETH',100));
 const s=a.summary();near(s.balanceUsd,99900);near(s.usedMarginUsd,7000);assert.equal(s.positions.length,2);
 f.advance(30000);await a.monitor(async x=>f.quote(x,x==='BTC'?101:101));const v=a.summary();
 // BTC +~$500, ETH -~$500, net almost flat (minus fees and synthetic short carry)
 assert(Math.abs(v.unrealizedUsd)<300);near(v.paperEquityUsd,v.balanceUsd+v.unrealizedUsd);assert.equal(v.positions.length,2);
 const btc=a.close('BTC',f.quote('BTC',101)),eth=a.close('ETH',f.quote('ETH',99));
 const end=a.summary();near(end.balanceUsd,100000+btc.roundTripNetUsd+eth.roundTripNetUsd,.03);assert(end.balanceUsd>100000);near(end.availableMarginUsd,end.paperEquityUsd);
});

test('reserved limit margin is blocked until cancel or fill, with a final margin sufficiency check',async t=>{
 const f=make(t),a=f.account;a.toggle(true);
 const request=newOrder({type:'LIMIT',limitPrice:90,notionalUsd:100000,leverage:50,stopPct:1,takePct:4});
 const o=a.submit(request,f.quote('BTC',100));assert.equal(o.order.status,'PENDING');near(a.summary().reservedMarginUsd,2000);near(a.summary().availableMarginUsd,98000);
 f.advance(30000);await a.monitor(async symbol=>f.quote(symbol,95));assert.equal(a.summary().positions.length,0);
 f.advance(30000);await a.monitor(async symbol=>f.quote(symbol,90));assert.equal(a.summary().positions.length,1);near(a.summary().reservedMarginUsd,0);near(a.summary().usedMarginUsd,2000);assert.equal(a.summary().orders[0].status,'FILLED');
 a.close('BTC',f.quote('BTC',90));const x=a.submit(newOrder({symbol:'DOGE',type:'LIMIT',limitPrice:90,notionalUsd:100000,leverage:50,stopPct:1,takePct:4}),f.quote('DOGE',100));a.cancel(x.order.id);assert.equal(a.summary().reservedMarginUsd,0);
});

test('unfunded margin and excessive account risk rejected even at high leverage',t=>{
 const f=make(t),a=f.account;a.toggle(true);
 assert.throws(()=>a.submit(newOrder({notionalUsd:6000000,leverage:50,stopPct:.2}),f.quote('BTC',100)),/MAXIMUM_EQUITY_RISK|INSUFFICIENT_CROSS_MARGIN/);
 assert.throws(()=>a.submit(newOrder({notionalUsd:300000,leverage:50,stopPct:5}),f.quote('BTC',100)),/MAXIMUM_EQUITY_RISK/);
 assert.throws(()=>a.submit(newOrder({notionalUsd:600000,leverage:1,stopPct:.2}),f.quote('BTC',100)),/INSUFFICIENT_CROSS_MARGIN/);
 assert.equal(a.summary().orders.length,0);near(a.summary().balanceUsd,100000);
});

test('large adverse sampled jump triggers cross-margin liquidation and records loss, not fictional stop fill',async t=>{
 const f=make(t),a=f.account;a.toggle(true);
 a.submit(newOrder({symbol:'BTC',notionalUsd:150000,leverage:50,stopPct:5,takePct:10}),f.quote('BTC',100));
 a.submit(newOrder({symbol:'ETH',notionalUsd:150000,leverage:50,stopPct:5,takePct:10}),f.quote('ETH',100));
 f.advance(30000);await a.monitor(async symbol=>f.quote(symbol,50)); // 50% gap overwhelms cross collateral
 const s=a.summary();assert.equal(s.positions.length,0);assert(s.balanceUsd<100000);assert(s.events.some(e=>e.kind==='CROSS_LIQUIDATION_TRIGGER'));
 const closes=s.events.filter(e=>e.kind==='CLOSE'&&e.data.reason==='CROSS_LIQUIDATION');assert.equal(closes.length,2);for(const e of closes)assert(e.data.liquidationFeeUsd>0);
 near(s.paperEquityUsd,s.balanceUsd);assert.equal(s.usedMarginUsd,0);
});

test('journal and wallet survive restart without resetting to $100k or modifying existing events',t=>{
 const f=make(t),a=f.account;a.toggle(true);a.submit(newOrder({notionalUsd:1000,leverage:10}),f.quote('BTC',100));const pnl=a.close('BTC',f.quote('BTC',102));const final=a.summary(),hash=a.verify();
 const reopened=create({file:f.file,now:f.clock});assert.equal(reopened.summary().enabled,false);near(reopened.summary().balanceUsd,100000+pnl.roundTripNetUsd,.02);assert.equal(reopened.verify(),hash);assert.equal(reopened.summary().marginMode,'CROSS');
 const raw=JSON.parse(fs.readFileSync(f.file,'utf8'));raw.events[0].data.enabled=false;fs.writeFileSync(f.file,JSON.stringify(raw));assert.throws(()=>create({file:f.file,now:f.clock}),/TERMINAL_JOURNAL_INTEGRITY_ERROR/);
});

test('legacy schema1 paper wallet and hash history migrate once without losing old P&L',t=>{
 const f=make(t);const old={schema:1,enabled:true,balanceUsd:102345.67,orders:[],positions:{},events:[],createdAt:new Date(f.clock()).toISOString()};fs.writeFileSync(f.file,JSON.stringify(old));
 const a=create({file:f.file,now:f.clock});assert.equal(a.summary().balanceUsd,102345.67);assert.equal(a.summary().schema,2);assert(a.summary().events.some(e=>e.kind==='CROSS_MARGIN_MIGRATION'));const first=a.summary().events.filter(e=>e.kind==='CROSS_MARGIN_MIGRATION').length;
 const b=create({file:f.file,now:f.clock});assert.equal(b.summary().balanceUsd,102345.67);assert.equal(b.summary().events.filter(e=>e.kind==='CROSS_MARGIN_MIGRATION').length,first);
});

test('cross-margin UI has leverage slider and account metrics but no live-order endpoints',()=>{
 const root=path.join(__dirname,'../public'),html=fs.readFileSync(path.join(root,'trading-terminal-v691.html'),'utf8'),js=fs.readFileSync(path.join(root,'trading-terminal-v691.js'),'utf8');
 for(const id of ['equityCurve','walletBalance','availableMargin','usedMargin','reservedMargin','maintenanceMargin','marginHealth','orderLeverage','leverageSlider','previewMargin','previewRemaining','previewAccountRisk'])assert(html.includes(`id="${id}"`));
 assert.match(js,/function renderEquityCurve/);assert.match(js,/function getPreview/);assert.match(js,/r\.allowed/);assert.doesNotMatch(js,/api\/live-execution/);
});
