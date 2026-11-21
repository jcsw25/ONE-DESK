'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const market=require('../terminalMarketV691'),paper=require('../terminalPaperV691'),agent=require('../terminalAgentsV691'),social=require('../socialHub');
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-terminal-v691-'));
const q=(symbol,price,at)=>({symbol,price,provider:'Coinbase Exchange public ticker',at:new Date(at).toISOString(),retrievedAt:new Date(at).toISOString(),status:'observed'});
const req=(x={})=>({symbol:'BTC',side:'LONG',type:'MARKET',notionalUsd:250,stopPct:1.5,takePct:3,clientOrderId:'test-order-'+Math.random().toString(36).slice(2),...x});
test('Coinbase ticker/candle/L2 validators reject stale or malformed data',async()=>{
 let n=Date.now();const fake=async url=>({ok:true,json:async()=>url.includes('/ticker')?{price:'100',bid:'99',ask:'101',time:new Date(n).toISOString()}:url.includes('/book')?{asks:[['101','4','2']],bids:[['99','3','1']]}:url.includes('/stats')?{open:'90',high:'110',low:'85',volume:'1500'}:[...Array(100)].map((_,i)=>[Math.floor(n/1000)-i*60,95,103,96,100,10])});
 const m=market.create({fetchFn:fake,now:()=>n});assert.equal((await m.quote('BTC')).price,100);assert.equal((await m.candles('BTC',60)).bars.length,100);assert.equal((await m.book('BTC')).spreadUsd,2);assert.equal((await m.stats('BTC')).open24h,90);
 await assert.rejects(m.candles('BTC',42),/UNSUPPORTED_CANDLE/);await assert.rejects(m.quote('LTC'),/UNSUPPORTED_MARKET/);
 const bad=market.create({now:()=>n,fetchFn:async()=>({ok:true,json:async()=>({price:'100',time:new Date(n-120000).toISOString()})})});await assert.rejects(bad.quote('BTC'),/STALE/);
});
test('manual market paper entry, duplicate client ID, 1x risk, hash verification, close, restart paused',t=>{
 let n=Date.now(),dir=tmp();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const file=path.join(dir,'paper.json');const x=paper.create({file,now:()=>n});assert.equal(x.summary().enabled,false);
 assert.throws(()=>x.submit(req(),q('BTC',100,n)),/ENABLE_TERMINAL/);x.toggle(true);
 const r=req({clientOrderId:'manual-12345678'}),a=x.submit(r,q('BTC',100,n));assert.equal(a.order.status,'FILLED');assert.equal(a.summary.positions.length,1);assert.equal(a.summary.positions[0].side,'LONG');
 assert.equal(x.submit(r,q('BTC',100,n)).duplicate,true);assert.throws(()=>x.submit(req({notionalUsd:2500,stopPct:6}),q('BTC',100,n)),/STOP_LOSS/);
 const p=x.close('BTC',q('BTC',103,n));assert.equal(p.reason,'OWNER_CLOSE');assert(p.roundTripNetUsd>0);assert.equal(x.summary().positions.length,0);assert.equal(x.verify().length,64);
 const reopened=paper.create({file,now:()=>n});assert.equal(reopened.summary().enabled,false);assert.equal(reopened.summary().orders.length,1);assert.equal(reopened.verify().length,64);
});
test('manual limit gets filled only after observed quote, stop closes on later quote, not fictional candle touch',async t=>{
 let n=Date.now(),dir=tmp();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const x=paper.create({file:path.join(dir,'paper.json'),now:()=>n});x.toggle(true);const pending=x.submit(req({symbol:'ETH',type:'LIMIT',limitPrice:90,clientOrderId:'limit-123456789'}),q('ETH',100,n));assert.equal(pending.order.status,'PENDING');assert.equal(x.summary().positions.length,0);
 n+=30000;await x.monitor(async symbol=>q(symbol,95,n));assert.equal(x.summary().positions.length,0);
 n+=30000;await x.monitor(async symbol=>q(symbol,90,n));assert.equal(x.summary().positions.length,1);assert.equal(x.summary().orders[0].status,'FILLED');
 n+=30000;await x.monitor(async symbol=>q(symbol,87,n));assert.equal(x.summary().positions.length,0);assert(x.summary().events.some(e=>e.kind==='CLOSE'&&e.data.reason==='STOP_LOSS_OBSERVED'));
});
test('short paper order and manual cancel, explicit mode controls',t=>{
 let n=Date.now(),dir=tmp();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const x=paper.create({file:path.join(dir,'p.json'),now:()=>n});x.toggle(true);
 const o=x.submit(req({side:'SHORT',type:'LIMIT',limitPrice:110,clientOrderId:'short-123456789'}),q('BTC',100,n));assert.equal(o.order.status,'PENDING');x.cancel(o.order.id);assert.equal(x.summary().orders[0].status,'CANCELLED');
 const a=x.submit(req({side:'SHORT',clientOrderId:'short-456789012'}),q('BTC',100,n));assert.equal(a.order.status,'FILLED');const closed=x.close('BTC',q('BTC',95,n));assert(closed.roundTripNetUsd>0);
});
test('agent paper order requires two real completed responses and explicit Owner consent',async t=>{
 let n=Date.now(),dir=tmp();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const p=paper.create({file:path.join(dir,'p.json'),now:()=>n});p.toggle(true);
 const m={quote:async(symbol)=>q(symbol,100,n)};const calls=[];
 const respond=async(name,prompt,files,emit)=>{calls.push(name);emit({type:'done',message:{id:'receipt-'+name,status:'complete',at:n,content:name==='Meridian'?JSON.stringify({verdict:'TRADE',side:'LONG',notionalUsd:250,stopPct:1,takePct:2,reason:'Experimental signal; unproven alpha'}):JSON.stringify({verdict:'APPROVE',reason:'Small fictional trade within fixed bounds; no live venue access'})}});};
 const a=agent.create({file:path.join(dir,'agents.json'),market:m,paper:p,respond,now:()=>n});await assert.rejects(a.start({symbol:'BTC',approval:'none'}),/OWNER_APPROVAL/);
 const result=await a.start({symbol:'BTC',approval:'RUN TWO HERMES PAPER AGENTS'});assert.equal(result.status,'PAPER_FILLED');assert.deepEqual(calls,['Meridian','Circuit']);assert.equal(p.summary().positions[0].source,'MERIDIAN_CIRCUIT_REVIEWED');assert.equal(p.summary().positions[0].agentEvidence.length,2);assert.equal(a.jobs()[0].comments[0].receipt.id,'receipt-Meridian');
});
test('dual-agent paper trade blocks on veto and missing true Hermes completion',async t=>{
 let n=Date.now(),dir=tmp();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const p=paper.create({file:path.join(dir,'p.json'),now:()=>n});p.toggle(true);const m={quote:async(symbol)=>q(symbol,100,n)};
 const r=async(name,prompt,files,emit)=>emit({type:'done',message:{id:'r-'+name,status:'complete',content:name==='Meridian'?JSON.stringify({verdict:'TRADE',side:'LONG',notionalUsd:200,stopPct:2,takePct:4,reason:'test'}):JSON.stringify({verdict:'BLOCK',reason:'insufficient evidence'})}});
 const a=agent.create({file:path.join(dir,'agent.json'),market:m,paper:p,respond:r,now:()=>n});const x=await a.start({symbol:'BTC',approval:'RUN TWO HERMES PAPER AGENTS'});assert.equal(x.status,'BLOCKED');assert.equal(p.summary().positions.length,0);
 const missing=agent.create({file:path.join(dir,'missing.json'),market:m,paper:p,respond:async()=>{},now:()=>n});const y=await missing.start({symbol:'BTC',approval:'RUN TWO HERMES PAPER AGENTS'});assert.equal(y.status,'FAILED');assert.match(y.error,/NO_AUTHENTIC_HERMES_COMPLETION/);assert.equal(p.summary().positions.length,0);
});
test('Community requested replies work without implicit introduction job, and errors visible',async t=>{
 const old=process.env.LUNA_HERMES_PROBE;process.env.LUNA_HERMES_PROBE='1';t.after(()=>{if(old==null)delete process.env.LUNA_HERMES_PROBE;else process.env.LUNA_HERMES_PROBE=old;});
 const dir=tmp();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const respond=async(name,prompt,files,emit)=>emit({type:'done',message:{status:'complete',content:'[REACT:👍] This public post benefits from an independent numerical validation.'}});
 const hub=social.create({directory:dir,respond,timerEnabled:false});const p=hub.post({title:'What should we research?',body:'Discuss the observed thesis.',category:'research'});
 hub.queueReplies(p.id,['Rachel']);await hub.tick();const s=hub.publicState();assert.equal(s.posts[0].comments.length,1);assert.equal(s.counts.done,1);assert.equal(s.counts.failed,0);assert.equal(s.queues[0].kind,'comment');assert.equal(s.dispatchHealth.ready,true);
});
test('Frontend contains actual analysis controls and no live broker execution action',()=>{
 const root=path.join(__dirname,'../public'),html=fs.readFileSync(path.join(root,'trading-terminal-v691.html'),'utf8'),js=fs.readFileSync(path.join(root,'trading-terminal-v691.js'),'utf8'),src=fs.readFileSync(path.join(__dirname,'../terminalRoutesV691.js'),'utf8');
 for(const id of ['priceCanvas','oscCanvas','showSma','showEma','showBb','drawingTools','orderForm','limitPrice','paperToggle','runAgents','ledgerContent'])assert(html.includes(`id="${id}"`));
 assert.match(js,/function rsi\(/);assert.match(js,/function macd\(/);assert.match(js,/function bollinger\(/);assert.match(src,/require\('\.\/hermesGatewayProbe'\)\.localOnly/);assert.doesNotMatch(src,/private_key|\/api\/live-execution/i);
});
test('new terminal routes expose local-only paper actions, not broker execution, and enforce confirmation',async t=>{
 const dir=tmp();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));let n=Date.now();
 const marketStub={quote:async(symbol)=>q(symbol,100,n),candles:async()=>({bars:[]}),book:async()=>({asks:[],bids:[]}),stats:async()=>({})};
 const ledger=paper.create({file:path.join(dir,'p.json'),now:()=>n});const agentStub={state:()=>({busy:false,jobs:[]}),start:async()=>({status:'NO_TRADE'})};
 const app={handlers:{},use(url,fn){this.localOnly=fn;},get(url,fn){this.handlers['GET '+url]=fn;},post(url,fn){this.handlers['POST '+url]=fn;}};
 require('../terminalRoutesV691').attach(app,{market:marketStub,paper:ledger,agents:agentStub,timerEnabled:false});
 async function call(path,body={}){let code=200,result=null;const res={status(n){code=n;return this;},set(){return this;},json(x){result=x;return this;}};await app.handlers['POST '+path]({body},res);return {code,result};}
 const denied=await call('/api/terminal-v691/paper/order',{symbol:'BTC',confirm:'not confirmed'});assert.equal(denied.code,400);
 const on=await call('/api/terminal-v691/paper/control',{enabled:true,acknowledge:'SIMULATION ONLY'});assert.equal(on.code,200);
 const order=await call('/api/terminal-v691/paper/order',{...req({clientOrderId:'integration-12345678'}),confirm:'PAPER ORDER'});assert.equal(order.code,200);assert.equal(order.result.order.status,'FILLED');
 const denyClose=await call('/api/terminal-v691/paper/close',{symbol:'BTC'});assert.equal(denyClose.code,400);
 const allowClose=await call('/api/terminal-v691/paper/close',{symbol:'BTC',confirm:'CLOSE PAPER POSITION'});assert.equal(allowClose.code,200);assert.equal(allowClose.result.closed.reason,'OWNER_CLOSE');
 assert.equal(Object.keys(app.handlers).filter(k=>/broker|exchange|live-execution/i.test(k)).length,0);
 assert.equal(typeof app.localOnly,'function');
});
test('opt-in local data import copies nonsecret history, preserves old source and never overwrites destination',t=>{
 const temp=tmp();t.after(()=>fs.rmSync(temp,{recursive:true,force:true}));const old=path.join(temp,'OLD_LunaDesk_MAIN'),dst=path.join(temp,'NEW_LunaDesk_MAIN');fs.mkdirSync(path.join(old,'nexus','data','hermes-messaging'),{recursive:true});fs.mkdirSync(path.join(dst,'nexus','data','hermes-messaging'),{recursive:true});
 const f=path.join('hermes-messaging','Rachel.json');fs.writeFileSync(path.join(old,'nexus','data',f),'old chats');fs.writeFileSync(path.join(dst,'nexus','data',f),'new chats');fs.mkdirSync(path.join(old,'nexus','data','community'),{recursive:true});fs.writeFileSync(path.join(old,'nexus','data','community','Grey.json'),'old community record');fs.writeFileSync(path.join(old,'nexus','data','api_keys.json'),'never copy');
 const {migrate}=require('../../scripts/import-v691-history');const preview=migrate(old,dst,{dryRun:true});assert.equal(preview.copied,1);assert.equal(preview.skipped,1);
 const result=migrate(old,dst);assert.equal(result.copied,1);assert.equal(result.skipped,1);assert.equal(fs.readFileSync(path.join(dst,'nexus','data',f),'utf8'),'new chats');assert.equal(fs.readFileSync(path.join(dst,'nexus','data','community','Grey.json'),'utf8'),'old community record');assert.equal(fs.existsSync(path.join(dst,'nexus','data','api_keys.json')),false);assert.equal(fs.readFileSync(path.join(old,'nexus','data',f),'utf8'),'old chats');
});
