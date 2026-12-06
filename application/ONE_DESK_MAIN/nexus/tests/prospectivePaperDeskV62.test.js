'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {create,publicQuote,parseMeridian,parseCircuit,markPnL,verifyRecord,LIMITS}=require('../institution/prospectivePaperDeskV62');
const committee=require('../institution/investmentCommitteeV60');
const folder=()=>fs.mkdtempSync(path.join(os.tmpdir(),'ld-v62-paper-'));
const mVote=(name,dir='LONG')=>`THESIS: [LIVE-1] ${name} independently investigated the current data.\nCOUNTERCASE: Confidence is weak and spreads can expand.\nINVALIDATION: Adverse verified price movement.\nHORIZON: 1–7 days\nUNCERTAINTY: No calibrated probability.\nDIRECTIONAL VOTE: ${dir}\nVOTE CONFIDENCE: 62%${name==='Dimon'?`\nCEO FINAL DIRECTION: ${dir}\nCEO DECISION RATIONALE: Following Rachel's synthesis and strongest dissent, this is the more defensible ${dir} research hypothesis.`:''}`;
const evidence=async()=>({required:true,status:'covered',at:new Date().toISOString(),errors:[],items:[{id:'btc',provider:'Coinbase',kind:'official-data',url:'https://api.exchange.coinbase.com/products/BTC-USD/ticker',retrievedAt:new Date().toISOString(),reportedAt:new Date().toISOString(),sha256:'f'.repeat(64),verifiedFact:true,excerpt:'BTC public source reference.'}]});
function fixture({opportunityService=null,mandate=false,directions={},agent='approve',quotes=[100,100,105],quoteLagMs=0,now0=Date.UTC(2026,10,19,0,0)}={}){
 const directory=folder();let clock=now0,idx=0,calls=[];
 const getQuote=async(symbol)=>({symbol,price:quotes[Math.min(idx++,quotes.length-1)],bid:null,ask:null,provider:'Coinbase Exchange public ticker',at:new Date(clock-quoteLagMs).toISOString(),retrievedAt:new Date(clock).toISOString()});
 const sendAgent=async(name,prompt,emit)=>{calls.push({name,prompt});emit({type:'start'});let reply;
  if(name==='Dimon'&&prompt.includes('CEO PAPER-ORDER INSTRUCTION'))reply='DIRECTION CONFIRMED: '+(prompt.match(/final board decision (LONG|SHORT)/)?.[1]||'LONG')+'\nPAPER NOTIONAL USD: 5000\nADDITIONAL LEVERAGE PCT: 0\nSTOP LOSS PCT: 2\nTAKE PROFIT PCT: 4\nHOLD HOURS: 24\nCEO PAPER RATIONALE: Paper-only notional below risk limits for a measured test.';
  else if(name==='Meridian')reply='DIRECTION CONFIRMED: '+(prompt.match(/CEO Dimon (?:has )?made the FINAL research decision (LONG|SHORT)/)?.[1]||'LONG')+'\nENTRY ORDER: MARKET\nSTOP LOSS PCT: 2\nTAKE PROFIT PCT: 4\nHOLD HOURS: 24\nRATIONALE: Planned 2-to-1 paper-only bracket with a bounded horizon.';
  else if(name==='Circuit')reply=`PAPER VERDICT: ${agent==='block'?'BLOCK':'APPROVE'}\nRISK REASON: ${agent==='block'?'Missing bid and ask depth.':'Strict 1x fictional risk limit.'}\nCAVEATS: No real fills or guaranteed intra-poll stops.`;
  else reply=mVote(name,directions[name]||(mandate?'SHORT':'LONG'));
  if(mandate){if(prompt.includes('CEO PAPER-ORDER INSTRUCTION'))reply+='\nENTRY ORDER: MARKET';else reply+='\nRATIONALE: '+Array.from({length:24},(_,i)=>name+'Synthetic'+i).join(' ');}
  emit({type:'done',message:{status:'complete',content:reply,id:crypto.randomUUID()}});
 };
 const paper=create({directory,now:()=>clock,getQuote,sendAgent,connectionReady:()=>true,autoTimer:false});
 const board=committee.create({directory:folder(),now:()=>clock,fetchEvidence:evidence,sendAgent,connectionReady:()=>true,autoTimer:false,opportunityService,paperDeskService:paper});
 return {paper,board,sendAgent,getQuote,calls,clock:()=>clock,advance:ms=>clock+=ms,directory};
}
const arm=f=>f.paper.settings({enabled:true,approval:'ENABLE BOUNDED AUTOMATIC PAPER TRADES'});
const convene=async f=>{f.board.configure({enabled:true,dayLimit:4,acknowledgement:'AUTHORISE V6 HOURLY RESEARCH'});const s=await f.board.run({manual:true,agendaId:'btc-liquidity'});return f.board.get(s.id);};
test('CEO speaks after Rachel and is the final authenticated directional authority, even against majority',async()=>{
 const f=fixture({directions:{Dimon:'SHORT'}});const r=await convene(f);assert.equal(r.status,'complete');assert.equal(r.turns.at(-2).name,'Rachel');assert.equal(r.turns.at(-1).name,'Dimon');assert.equal(r.decision.stance,'SHORT');assert.equal(r.voteTally.leader,'LONG');assert.equal(r.decision.ceoAgreesWithMajority,false);assert.match(r.decision.ceoRationale,/strongest dissent/);assert.equal(r.paperOfferId!==null,true);assert.equal(f.paper.overview().offers.length,1);assert.equal(f.calls.filter(x=>x.name==='Meridian'||x.name==='Circuit').length,0);
});
test('default disabled: no price calls, no paid Meridian/Circuit inference, no imaginary trades',async()=>{const f=fixture();await convene(f);assert.equal(f.paper.overview().enabled,false);assert.equal(f.paper.overview().trades.length,0);assert.equal(f.paper.overview().offers[0].status,'WAITING_OWNER_ENABLEMENT');assert.equal(f.calls.length,8);assert.throws(()=>f.paper.settings({enabled:true}),/OWNER_PAPER_AUTHORIZATION/);});
test('after consent CEO sizing and Meridian/Circuit complete actual model receipts before 1x simulated entry',async()=>{const f=fixture();await convene(f);arm(f);await f.paper.processQueue();const state=f.paper.overview();assert.equal(state.trades.length,1);const tr=state.trades[0];assert.equal(tr.status,'OPEN');assert.equal(tr.direction,'LONG');assert.equal(tr.marginLeverage,1);assert.equal(tr.borrowedLeveragePct,0);assert.equal(tr.entryPrice,100.05);assert.ok(tr.stopLoss<tr.entryPrice&&tr.takeProfit>tr.entryPrice);assert.ok(tr.notional<=10000);assert.ok(tr.entryFeeUsd>0);assert.equal(tr.agentReceipts.length,3);assert.deepEqual(f.calls.slice(-3).map(x=>x.name),['Dimon','Meridian','Circuit']);assert.equal(tr.ceoTerms.notionalUsd,5000);assert.equal(tr.ceoTerms.additionalLeveragePct,0);assert.equal(f.paper.verify(),true);});
test('take-profit closes on actual observed *simulated* quote, net pnl includes entry fee and exit fee',async()=>{const f=fixture({quotes:[100,100,110]});await convene(f);arm(f);await f.paper.processQueue();f.advance(1000);await f.paper.monitor();const t=f.paper.overview().trades[0];assert.equal(t.status,'CLOSED');assert.equal(t.closeReason,'TAKE_PROFIT');assert.ok(t.realizedNetUsd>0);assert.ok(t.realizedNetUsd<t.realizedGrossUsd);assert.equal(t.exitQuote.price,110);assert.equal(f.paper.overview().metrics.open,0);assert.equal(f.paper.overview().performance.winRatePct,100);assert.equal(f.paper.overview().performance.closed,1);assert.ok(f.paper.overview().performance.realizedReturnPct>0);});
test('short paper loses when market rises to stop and records borrowing fee',async()=>{const f=fixture({quotes:[100,100,104],directions:{Dimon:'SHORT'}});await convene(f);arm(f);await f.paper.processQueue();f.advance(2*3600000);await f.paper.monitor();const t=f.paper.overview().trades[0];assert.equal(t.direction,'SHORT');assert.equal(t.status,'CLOSED');assert.equal(t.closeReason,'STOP_LOSS');assert.ok(t.realizedNetUsd<0);assert.ok(t.borrowCostUsd>0);});
test('time expiry closes only after new verified quote, preserving downtime and no made-up intra-poll fills',async()=>{const f=fixture({quotes:[100,100,100.5]});await convene(f);arm(f);await f.paper.processQueue();f.advance(25*3600000);await f.paper.monitor();const t=f.paper.overview().trades[0];assert.equal(t.closeReason,'TIME_EXPIRY');assert.equal(t.status,'CLOSED');assert.equal(t.exitQuote.price,100.5);assert.equal(t.realizedNetUsd!==null,true);});
test('Circuit BLOCK prevents simulated entry, preserving completed Hermes review receipts',async()=>{const f=fixture({agent:'block'});await convene(f);arm(f);await f.paper.processQueue();const s=f.paper.overview();assert.equal(s.trades.length,0);assert.equal(s.offers[0].status,'BLOCKED');assert.match(s.offers[0].error,/CIRCUIT_BLOCKED/);assert.equal(s.offers[0].agentReceipts.length,3);});
test('stale or unavailable quote fails closed BEFORE additional paid model calls',async()=>{const f=fixture({quoteLagMs:300000});await convene(f);arm(f);await f.paper.processQueue();assert.equal(f.paper.overview().trades.length,0);assert.equal(f.calls.length,8);assert.equal(f.paper.overview().offers[0].status,'WAITING_QUOTE');});
test('duplicate CEO meeting cannot create duplicate paper candidates',async()=>{const f=fixture();const r=await convene(f);const existing=f.paper.acceptMeeting(r);assert.equal(existing.id,r.paperOfferId);assert.equal(f.paper.overview().offers.length,1);});
test('checksummed paper journal survives restart and detects tampered outcome data',async()=>{const f=fixture();await convene(f);arm(f);await f.paper.processQueue();const g=create({directory:f.directory,now:f.clock,getQuote:f.getQuote,sendAgent:f.sendAgent,connectionReady:()=>true,autoTimer:false});assert.equal(g.verify(),true);assert.equal(g.overview().trades.length,1);const p=path.join(f.directory,'paper-desk.json');const raw=JSON.parse(fs.readFileSync(p,'utf8'));raw.trades[0].entryPrice=1;fs.writeFileSync(p,JSON.stringify(raw));const bad=create({directory:f.directory,now:f.clock,getQuote:f.getQuote,connectionReady:()=>true,autoTimer:false});assert.equal(bad.overview().status,'ARCHIVE_INTEGRITY_BLOCKED');assert.throws(()=>bad.settings({enabled:false}),/READ_ONLY/);});
test('Meridian/Circuit strict parsing, invalid brackets rejected',()=>{assert.throws(()=>parseMeridian('DIRECTION CONFIRMED: SHORT\nENTRY ORDER: MARKET\nSTOP LOSS PCT: 0\nTAKE PROFIT PCT: 10\nHOLD HOURS: 24\nRATIONALE: x','SHORT',24),/BRACKET_INVALID/);assert.throws(()=>parseCircuit('PAPER VERDICT: MAYBE'),/VERDICT_INVALID/);});
test('Coinbase quote parser rejects stale time and supports only strictly allowlisted real providers',async()=>{const now=Date.UTC(2026,10,19,1,0);const fetchFn=async(url)=>({ok:true,json:async()=>({price:'111',time:new Date(now).toISOString(),bid:'110',ask:'112'})});const q=await publicQuote('BTC',{fetchFn,now:()=>now});assert.equal(q.price,111);assert.match(q.provider,/Coinbase/);await assert.rejects(()=>publicQuote('OIL',{fetchFn,now:()=>now}),/INSTRUMENT_NOT_SUPPORTED/);await assert.rejects(()=>publicQuote('NVDA',{fetchFn,now:()=>now,token:''}),/EQUITY_QUOTE_PROVIDER_NOT_CONFIGURED/);await assert.rejects(()=>publicQuote('BTC',{fetchFn:async()=>({ok:true,json:async()=>({price:'111',time:new Date(now-300000).toISOString()})}),now:()=>now}),/PRICE_STALE/);});

test('GD07 synthetic typed BTC mandate reaches a tracked SHORT and exits at target',async()=>{
 const f=fixture({mandate:true,quotes:[100,100,100,90]});arm(f);
 f.board.configure({enabled:true,dayLimit:4,acknowledgement:'AUTHORISE V6 HOURLY RESEARCH'});
 const result=await f.board.run({manual:true,debate:true,researchBrief:'Synthetic Bitcoin liquidity research',paperSymbol:'BTC'});
 const row=f.board.get(result.id);assert.equal(row.status,'complete',JSON.stringify([row.error,row.decision,row.turns.map(t=>t.review?.issue)]));assert.ok(row.paperOfferId,row.paperRoutingError);
 await f.paper.processQueue();const state=f.paper.overview();assert.equal(state.trades.length,1,JSON.stringify(state.offers));const t=state.trades[0];assert.equal(t.direction,'SHORT');assert.ok(t.stopLoss>t.entryPrice&&t.takeProfit<t.entryPrice);assert.equal(t.agentReceipts.length,3);
 assert.equal(f.paper.acceptMeeting(row).id,row.paperOfferId);f.advance(1000);await f.paper.monitor();assert.equal(f.paper.overview().trades[0].closeReason,'TAKE_PROFIT');
});

test('GD7.1 single-meeting mandate books exactly one SHORT despite a separate invalid specialist ballot',async()=>{
 const f=fixture({mandate:true,quotes:[100,101,90],directions:{Isabel:'INVALID'}});
 assert.equal(f.board.status().enabled,false);
 const terms={notionalUsd:500,stopPct:2,targetPct:4,holdHours:6};
 const r=await f.board.run({manual:true,debate:true,researchBrief:'BTC funding outlook',paperSymbol:'BTC',ownerBracket:terms});
 assert.equal(r.status,'needs-review');assert.ok(r.paperTradeId,r.paperRoutingError);
 const first=f.paper.meetingPosition(r.id).trade;assert.equal(first.id,r.paperTradeId);
 assert.equal(first.direction,'SHORT');assert.equal(first.orderAuthority,'OWNER_SINGLE_PAPER_TICKET');
 assert.ok(first.takeProfit<first.entryPrice&&first.entryPrice<first.stopLoss);assert.equal(first.notional,500);
 assert.equal(Date.parse(first.expiresAt)-Date.parse(first.openedAt),6*3600000);
 const accepted=await f.paper.placeOwnerTicket(f.board.get(r.id),{approval:'PLACE ONE MEETING PAPER ORDER',symbol:'BTC',direction:'SHORT',...terms});
 assert.equal(accepted.id,first.id);assert.equal(f.calls.length,10);assert.equal(f.paper.overview().enabled,false);
 f.advance(1000);await f.paper.monitor();assert.equal(f.paper.meetingPosition(r.id).trade.closeReason,'TAKE_PROFIT');
});

test('GD7.1 stale quotes block a single-ticket mandate before booking or mutating the account',async()=>{
 const f=fixture({mandate:true,quoteLagMs:300000});const r=await convene(f);
 const old=f.board.get(r.id);const {digest,...copy}=structuredClone(old);
 copy.id='synthetic-research-meeting';copy.agenda.symbol='RESEARCH';
 copy.digest=crypto.createHash('sha256').update(JSON.stringify(copy)).digest('hex');
 const terms={approval:'PLACE ONE MEETING PAPER ORDER',symbol:'BTC',direction:'SHORT',notionalUsd:500,stopPct:2,targetPct:4,holdHours:5};
 await assert.rejects(f.paper.placeOwnerTicket(copy,{...terms,approval:''}),/approval/);
 await assert.rejects(f.paper.placeOwnerTicket(copy,{...terms,direction:'LONG'}),/direction/);
 await assert.rejects(f.paper.placeOwnerTicket(copy,{...terms,notionalUsd:20000}),/LIMITS/);
 await assert.rejects(f.paper.placeOwnerTicket(copy,terms),/STALE/);
 assert.equal(f.paper.overview().trades.length,0);assert.equal(f.paper.overview().enabled,false);
});

test('GD09 hourly worker ranks three source-backed topics, prepares Rachel dossier, runs board, opens and monitors one trade',async()=>{
 let f,reviewCalls=0;
 const pipeline=require('../institution/researchOriginationV61').create({directory:folder(),now:()=>f.clock(),autoTimer:false,connectionReady:()=>true,
 fetchEvidence:async()=>{const p=await evidence();p.items[0].primaryDocument=true;return p;},
 sendAgent:async(agent,prompt,emit)=>{
  reviewCalls++;let content;
  if(prompt.startsWith('You are CIO Rachel.')){
   const entries=JSON.parse(prompt.split('Inputs: ')[1]);entries.sort((a,b)=>Number(b.market==='BTC')-Number(a.market==='BTC'));
   content=JSON.stringify({topics:entries.map(p=>({id:p.id,question:'What does the dated '+p.market+' observation imply?',why:'Synthetic source shows a changing research input.'}))});
  }else if(agent==='Sophia')content='SCREENING: ESCALATE\nRATIONALE: Worth review';
  else if(agent==='Rachel')content='COMMITTEE: APPROVE\nPORTFOLIO RELEVANCE: Synthetic concentration risk';
  else if(agent==='Alex')content='DOSSIER QUESTION: BTC outlook on supplied spot observations?\nSELECTED SPECIALISTS: Isabel, Lucas, Ethan, Axiom, Victor, Chloe\nREQUIRED INPUTS: dated evidence\nDOSSIER RATIONALE: independent challenge';
  else content='RESEARCH IDEA: Synthetic market question\nPROPOSED DIRECTION: SHORT';
  emit({type:'start'});emit({type:'done',message:{id:crypto.randomUUID(),status:'complete',content}});
 }});
 f=fixture({opportunityService:pipeline,mandate:true,quotes:[100,90]});
 await f.board.tick();assert.equal(reviewCalls,0);
 pipeline.cio.configure({enabled:true,dailyLimit:1,approval:'AUTHORISE HOURLY CIO PAPER RESEARCH',notionalUsd:500,stopPct:2,targetPct:4,holdHours:6});
 await f.board.tick();const first=pipeline.cio.view();assert.equal(first.topics.length,3,JSON.stringify(first.runs));assert.equal(first.stage,'Paper order placed',JSON.stringify(first.runs));assert.equal(reviewCalls,5);
 const tr=f.paper.meetingPosition(first.runs[0].meetingId).trade;assert.equal(tr.direction,'SHORT');assert.equal(tr.notional,500);assert.equal(f.calls.length,10);
 await f.board.tick();assert.equal(reviewCalls,5);
 f.advance(3600000);await f.paper.monitor();assert.equal(f.paper.meetingPosition(first.runs[0].meetingId).trade.closeReason,'TAKE_PROFIT');
 await f.board.tick();assert.equal(pipeline.cio.view().stage,'Topics refreshed · daily board budget reached');assert.equal(f.calls.length,10);
 pipeline.cio.configure({enabled:false});assert.equal(pipeline.cio.enabled(),false);
});
