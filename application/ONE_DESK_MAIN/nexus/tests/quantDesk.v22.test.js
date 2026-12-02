'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const profiles=require('../quantDeskProfiles'),risk=require('../quantTradeRisk'),desk=require('../tradingDesk'),agents=require('../deskAgents');
const {roster,messengerRoster,allowed,makePrompt}=require('../hermesMessaging');
const groups=require('../messengerGroups');
const now=Date.parse('2026-11-18T11:00:00Z');
const quote={status:'observed',price:100,provider:'TEST-only quote',sourceAt:new Date(now-1000).toISOString(),fetchedAt:new Date(now).toISOString()};
const paper={paperEnabled:true,positions:{},openExposureUsd:500};
const plan={assetId:'btc',side:'long',entryPrice:100,stopPrice:96,targetPrice:108,notionalUsd:1000};
test('two detailed, distinct quant specialist profiles cover all five markets without invented track record',()=>{
 assert.deepEqual(profiles.profiles.map(p=>p.id),['meridian','circuit']);
 for(const p of profiles.profiles){for(const key of ['bio','differentiation','deskTitle'])assert.ok(p[key].length>55||key==='deskTitle');assert.ok(p.methods.length>=6);assert.ok(p.mandates.length>=5);assert.ok(p.deliverables.length>=5);assert.deepEqual(Object.keys(p.coverage),['sp500','btc','gold','oil','nvda']);assert.ok(p.coverage.oil.length>50);}
 assert.match(profiles.byId.meridian.differentiation,/statistical/i);assert.match(profiles.byId.circuit.differentiation,/venue/i);
 assert.equal(profiles.standards.at(-1).state,'disabled');
});
test('desk prompts use professional mandates and never authorize model trading',()=>{
 const meridian=agents.prompt(agents.AGENTS[0],{id:'btc',name:'Bitcoin',instrument:'spot'}, {quote},'asset');
 const circuit=agents.prompt(agents.AGENTS[1],null,{},'venue');
 assert.match(meridian,/walk-forward/i);assert.match(meridian,/falsification/i);assert.match(meridian,/No broker\/account access/);
 assert.match(circuit,/microstructure|execution/i);assert.match(circuit,/NO-TRADE/i);assert.match(circuit,/do not place orders/i);
});
test('research chat adds two desk pilots and independent Grey without altering the canonical 29-seat registry',()=>{
 assert.equal(roster.length,29);assert.equal(messengerRoster.length,32);assert.equal(messengerRoster.filter(a=>a.chatAvailable!==false).length,31);
 assert.equal(allowed('Hale'),false);assert.equal(allowed('Meridian'),true);assert.equal(allowed('Circuit'),true);assert.equal(allowed('Grey'),true);
 assert.equal(groups.eligible.has('Hale'),false);assert.equal(groups.eligible.has('Meridian'),true);assert.equal(groups.eligible.has('Circuit'),true);assert.equal(groups.eligible.has('Grey'),true);
 assert.deepEqual(groups.members(['Meridian','Circuit']),['Meridian','Circuit']);
 assert.throws(()=>groups.members(['Hale']),/Unknown/);
 const m=makePrompt('Meridian','Are there evidence gaps?',[],true);assert.match(m,/independent quantitative|quantitative|falsifiable/i);assert.match(m,/public web research tools/i);assert.match(m,/no.*order/i);
});
test('long paper plan passes conservative math only with fresh server quote and enabled paper ledger',()=>{
 const v=risk.validate(plan,{quote,paper,now});assert.equal(v.verdict,'PAPER_REVIEW_ELIGIBLE');assert.equal(v.executionInitiated,false);assert.equal(v.liveOrderAuthority,false);assert.equal(v.metrics.grossStopLossUsd,40);assert.equal(v.metrics.modeledRoundTripCostsUsd,3);assert.equal(v.metrics.worstCaseLossUsd,43);assert.equal(v.metrics.netRewardRisk,1.79);
});
test('short plan risk model is side-aware and blocks inverted risk levels',()=>{
 const v=risk.validate({...plan,side:'short',stopPrice:104,targetPrice:92},{quote,paper,now});assert.equal(v.verdict,'PAPER_REVIEW_ELIGIBLE');
 assert.match(risk.validate({...plan,side:'short'},{quote,paper,now}).reasons.join(' '),/Short plan/);
 assert.match(risk.validate({...plan,stopPrice:105},{quote,paper,now}).reasons.join(' '),/Long plan/);
});
test('stale or missing quotes, paused paper, excessive loss and poor reward-risk fail closed',()=>{
 const expired={...quote,fetchedAt:new Date(now-1000000).toISOString()};
 assert.equal(risk.validate(plan,{quote:expired,paper,now}).verdict,'BLOCKED');
 assert.equal(risk.validate(plan,{quote:{status:'unavailable'},paper,now}).verdict,'BLOCKED');
 assert.equal(risk.validate(plan,{quote,paper:{...paper,paperEnabled:false},now}).verdict,'BLOCKED');
 assert.match(risk.validate({...plan,stopPrice:65},{quote,paper,now}).reasons.join(' '),/risk budget/);
 assert.match(risk.validate({...plan,targetPrice:102},{quote,paper,now}).reasons.join(' '),/reward-to-risk/);
 assert.match(risk.validate({...plan,notionalUsd:3000},{quote,paper,now}).reasons.join(' '),/Notional/);
 assert.match(risk.validate(plan,{quote,paper:{...paper,positions:{btc:{}}},now}).reasons.join(' '),/existing position/);
});
test('invalid market, impossible values and injected caller-supplied market prices rejected',()=>{
 assert.throws(()=>risk.validate({...plan,assetId:'evil'},{quote,paper,now}),/supported/);
 assert.throws(()=>risk.validate({...plan,entryPrice:NaN},{quote,paper,now}),/positive finite/);
 assert.throws(()=>risk.validate({...plan,targetPrice:'108'},{quote,paper,now}),/positive finite/);
});
test('backend API exposes professional role metadata and risk preview without routes to execute',async()=>{
 const app={getters:new Map(),posters:new Map(),middlewares:[],use(route,middleware){assert.equal(typeof middleware,'function');this.middlewares.push(route);},get(route,fn){this.getters.set(route,fn);},post(route,fn){this.posters.set(route,fn);}};
 const market={ASSETS:{btc:{id:'btc'}},quote:async()=>quote,allAssets:()=>[{id:'btc'}],news:async()=>({items:[]}),indicators:async()=>({})};
 const p={snapshot:()=>paper,toggle:()=>paper,order:()=>{throw Error('paper only')}};
 const agent={overview:()=>({reports:[],jobs:[]}),latest:()=>[],get:()=>null,queue:()=>[]};
 desk.attach(app,{market,venue:{VENUES:[],docs:{},inspect:()=>({status:'unavailable'})},paper:p,agent,notes:{list:()=>[],add:()=>({})}});
 assert.ok(app.getters.has('/api/trading-desk/quant-team'));assert.ok(app.posters.has('/api/trading-desk/quant-risk/preview'));
 assert.ok(![...app.posters.keys()].some(k=>/exchange|live-order|wallet-sign/.test(k)));
 const call=async(fn,req)=>{let response;const res={json(x){response=x;},status(){return this;}};await fn(req,res);return response;};
 const role=await call(app.getters.get('/api/trading-desk/quant-team'),{});assert.equal(role.canonicalInstitutionalSeats,29);assert.equal(role.profilesCertified,false);assert.equal(role.trading,'LIVE OFF');
 const v=await call(app.posters.get('/api/trading-desk/quant-risk/preview'),{body:{...plan,quote:{...quote,price:1}}});
 // Force call quote in test has a different timestamp from the historic fixture:
 assert.equal(v?.executionInitiated,false);assert.equal(v?.source?.referencePrice,100);
});
test('visual experience, profile links, custom groups and old Messenger remain present',()=>{
 const dir=path.resolve(__dirname,'../public');const main=fs.readFileSync(path.join(dir,'quant-team.html'),'utf8');const ui=fs.readFileSync(path.join(dir,'quant-team.js'),'utf8');const desk=fs.readFileSync(path.join(dir,'trading-desk.html'),'utf8');const messenger=fs.readFileSync(path.join(dir,'messaging.html'),'utf8');
 assert.match(main,/Independent risk preview|pre-trade review/i);assert.match(main,/Meridian/);assert.match(main,/Circuit/);assert.match(main,/quant-team.css/);assert.match(main,/(?:ONE DESK|LUNA DESK)/);
 assert.match(ui,/\/quant-risk\/preview/);assert.match(ui,/quant-team/);assert.match(desk,/href="\/quant-team.html"/);
 assert.match(messenger,/id="msgNewGroup"/);assert.match(messenger,/id="msgContactList"/);assert.match(messenger,/Choose 1–31/);
});
