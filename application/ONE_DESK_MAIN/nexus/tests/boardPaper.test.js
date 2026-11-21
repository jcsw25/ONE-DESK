'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {create,mark,DEADLINE}=require('../boardPaper');
function fixture(){let clock=DEADLINE-3600000,price=100,stale=false;const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-paper-'));const now=()=>clock;const getQuote=async symbol=>({price:typeof price==='function'?price(symbol):price,at:clock-(stale?180000:0),source:'https://example.com/quote'});const book=create({directory,now,getQuote});return {book,directory,now,getQuote,price:v=>price=v,clock:v=>clock=v,stale:v=>stale=v};}
const plan=(symbol='BTC-USD',direction='LONG')=>({symbol,direction,marginUsd:100,leverage:10,takeProfit:direction==='LONG'?120:80,stopLoss:direction==='LONG'?95:105});
let serial=0;const entry=()=>({at:++serial,model:'test',text:'Fixture research'});
test('paper fill uses fresh quote, charges costs once and preserves entry after restart',async()=>{
 const f=fixture();const p=await f.book.propose('Elon',plan(),entry());assert.equal(p.status,'filled');const t=f.book.snapshot().trades[0];
 assert.equal(t.notional,1000);assert.equal(t.entry,100.02);assert.ok(t.pnl.netPnl<0);
 f.price(102);await f.book.tick();const after=f.book.snapshot().trades[0];const expected=(102*(1-0.0002)-t.entry)*t.quantity-t.entryFee-102*(1-0.0002)*t.quantity*0.0005;assert.ok(Math.abs(after.pnl.netPnl-expected)<1e-8);
 const restored=create({directory:f.directory,now:f.now,getQuote:f.getQuote});assert.equal(restored.snapshot().trades[0].entry,t.entry);
});
test('invalid, duplicate, unfunded and stale plans never create fills',async()=>{
 const f=fixture();assert.equal((await f.book.propose('Elon',{...plan(),leverage:30},entry())).status,'rejected');
 assert.equal((await f.book.propose('Elon',{...plan(),stopLoss:110},entry())).status,'rejected');
 assert.equal((await f.book.propose('Elon',{...plan(),marginUsd:1001},entry())).status,'rejected');
 f.stale(true);assert.equal((await f.book.propose('Elon',plan(),entry())).status,'rejected');f.stale(false);
 await f.book.propose('Elon',plan(),entry());assert.equal((await f.book.propose('Elon',plan(),entry())).status,'rejected');assert.equal(f.book.snapshot().trades.length,1);
});
test('long and short stop/target exits use observed gap price and preserve closed P&L',async()=>{
 const f=fixture();await f.book.propose('Elon',plan('BTC-USD','SHORT'),entry());f.price(79);await f.book.tick();let t=f.book.snapshot().trades[0];assert.equal(t.status,'closed');assert.equal(t.exitReason,'Take profit observed');assert.ok(t.pnl.netPnl>0);const pnl=t.pnl.netPnl;
 f.price(200);await f.book.tick();assert.equal(f.book.snapshot().trades[0].pnl.netPnl,pnl);
 const g=fixture();await g.book.propose('Dalio',{...plan(),leverage:25},entry());g.price(80);await g.book.tick();t=g.book.snapshot().trades[0];assert.equal(t.exitReason,'Simulated margin exhausted');assert.ok(t.pnl.netPnl<-t.margin);
});
test('deadline scores first ten net of costs, includes open marks and fires a failing agent',async()=>{
 const f=fixture();for(let i=0;i<10;i++)await f.book.propose('Elon',plan('TEST'+i),entry());
 assert.equal((await f.book.propose('Elon',plan('EXTRA'),entry())).status,'rejected');
 f.price(symbol=>Number(symbol.slice(4))<5?102:100);f.clock(DEADLINE-500);await f.book.tick();f.clock(DEADLINE+1000);await f.book.tick();
 const state=f.book.snapshot();assert.equal(state.accounts.Elon.evaluation.wins,5);assert.equal(state.accounts.Elon.evaluation.result,'passed');assert.equal(state.accounts.Dalio.status,'fired');assert.equal(f.book.active('Dalio'),false);assert.equal(f.book.active('Maya'),true);
 assert.equal((await f.book.propose('Dalio',plan(),entry())).status,'rejected');
});
test('missing cutoff quotes are not invented and can leave outcome pending',async()=>{
 const f=fixture();for(let i=0;i<5;i++)await f.book.propose('Elon',plan('TEST'+i),entry());f.clock(DEADLINE+1000);f.stale(true);await f.book.tick();const result=f.book.snapshot().accounts.Elon.evaluation;assert.equal(result.final,false);assert.equal(result.missing,5);assert.equal(result.result,'awaiting deadline evidence');
});
test('fired agent cannot invoke inference or submit fresh work',async()=>{
 let called=false;const runtime=require('../boardAgents').create({directory:fs.mkdtempSync(path.join(os.tmpdir(),'solar-fired-')),paper:{active:()=>false,snapshot:()=>({accounts:{Elon:{}},proposals:[],trades:[]})},request:async()=>{called=true;throw Error('must not run');}});
 assert.equal(await runtime.turn('Elon',{}),null);assert.equal(called,false);assert.equal(runtime.profile('Elon').status,'fired');
});
test('paper research requires a plan or an explicit blocked outcome in its output contract',()=>{
 const schema=require('../boardPrompt').schema({agentName:'Elon',phase:{id:'research'},caseFile:{symbol:'BTC-USD'},paperMandate:{},assignedTask:{id:'trial'},finalOnly:true});
 assert.ok(schema.properties.paperProposal);assert.deepEqual(schema.anyOf[0].required,['paperProposal']);assert.equal(schema.anyOf[1].properties.taskUpdate.properties.status.const,'blocked');
});
