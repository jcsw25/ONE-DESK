'use strict';
// Synthetic isolated-margin accounting. No broker credentials or order endpoints.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const DEADLINE=Date.parse('2026-11-16T23:59:59.999+11:00');
const INITIAL=10000,FEE=0.0005,SLIPPAGE=0.0002,HOLDING=0.0001;
async function quote(symbol,request=fetch){
 if(!/^[A-Z0-9.^=-]{1,18}$/.test(symbol))throw Error('Invalid symbol');
 if(['BTC-USD','ETH-USD','SOL-USD','DOGE-USD'].includes(symbol)){
  const source='https://api.exchange.coinbase.com/products/'+symbol+'/ticker';
  const r=await require('./dataPipeline').cachedRequest(source,{signal:AbortSignal.timeout(8000)},request);if(!r.ok)throw Error('Coinbase quote HTTP '+r.status);const j=await r.json();
  return {price:Number(j.price),at:Date.parse(j.time),source,currency:'USD'};
 }
 const source='https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(symbol)+'?range=1d&interval=1m';
 const r=await require('./dataPipeline').cachedRequest(source,{signal:AbortSignal.timeout(8000)},request);if(!r.ok)throw Error('Equity quote HTTP '+r.status);const j=await r.json(),m=j.chart?.result?.[0]?.meta;
 if(m?.currency!=='USD')throw Error('Only USD instruments supported in this paper ledger');
 return {price:m.regularMarketPrice,at:m.regularMarketTime*1000,source,currency:m.currency};
}
function validQuote(q,now,age=120000){return Number.isFinite(q?.price)&&q.price>0&&Number.isFinite(q.at)&&q.at<=now+5000&&now-q.at<=age;}
function mark(trade,price,now){
 const side=trade.direction==='LONG'?1:-1,exit=price*(1-side*SLIPPAGE);
 const gross=(exit-trade.entry)*trade.quantity*side;
 const holding=trade.notional*HOLDING*Math.max(0,now-trade.openedAt)/86400000;
 const exitFee=trade.quantity*exit*FEE;
 return {mark:price,estimatedExit:exit,grossPnl:gross,entryFee:trade.entryFee,exitFee,holdingCost:holding,netPnl:gross-trade.entryFee-exitFee-holding,at:now};
}
function create({directory=path.join(__dirname,'data','board-paper'),getQuote=quote,now=Date.now,executionEnabled=true}={}){
 fs.mkdirSync(directory,{recursive:true});const file=path.join(directory,'ledger.json');
 let state;try{state=JSON.parse(fs.readFileSync(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;state={createdAt:now(),deadline:DEADLINE,policy:'At least 5 of each agent’s first 10 paper trades must have strictly positive net P&L at the deadline, including open trades. Fewer than five winners fails.',accounts:Object.fromEntries(['Elon','Dalio'].map(name=>[name,{initial:INITIAL,status:'active',evaluation:null}])),proposals:[],trades:[]};}
 for(const proposal of state.proposals)if(proposal.status==='received'){proposal.status='interrupted';proposal.error='Server restarted before a confirmed paper fill';}
 let busy=false,timer=null;const listeners=new Set();
 function save(){require('./persistJSON').write(file,state);for(const fn of listeners)fn();}
 const active=name=>!executionEnabled||!state.accounts[name]||state.accounts[name].status!=='fired';
 function account(name){const own=state.trades.filter(t=>t.agent===name),closed=own.filter(t=>t.status==='closed'),open=own.filter(t=>t.status==='open');const realized=closed.reduce((s,t)=>s+t.pnl.netPnl,0),unrealized=open.reduce((s,t)=>s+t.pnl.netPnl,0),reserved=open.reduce((s,t)=>s+t.margin,0);return {...state.accounts[name],realized,unrealized,equity:INITIAL+realized+unrealized,availableMargin:Math.max(0,INITIAL+realized-reserved+Math.min(0,unrealized)),reservedMargin:reserved};}
 async function propose(agent,proposal,entry){
  if(!executionEnabled)return {status:'blocked',error:'Recommendation-only mode: automated paper entries are disabled',trading:'OFF'};
  if(!state.accounts[agent])return null;
  const key=entry.at+'-'+agent;if(state.proposals.some(p=>p.key===key))return null;
  const p={id:crypto.randomUUID(),key,agent,at:now(),sessionId:entry.sessionId||null,model:entry.model,reason:entry.finding?.thesis||entry.text,proposal,status:'received'};state.proposals.push(p);save();
  try{
   if(!active(agent))throw Error('Agent fired; new proposals disabled');
   if(now()>state.deadline)throw Error('Accountability trial closed to new entries');
   if(state.trades.filter(t=>t.agent===agent).length>=10)throw Error('First-ten trade limit reached');
   if(!proposal||!['LONG','SHORT'].includes(proposal.direction)||!(/^[A-Z0-9.^=-]{1,18}$/).test(proposal.symbol||''))throw Error('Symbol and LONG/SHORT required');
   if(entry.caseSymbol&&proposal.symbol!==entry.caseSymbol)throw Error('Proposal does not match the discussed asset');
   for(const k of ['marginUsd','leverage','takeProfit','stopLoss'])if(!Number.isFinite(proposal[k]))throw Error('Missing numeric '+k);
   if(proposal.leverage<10||proposal.leverage>25)throw Error('Leverage must be 10–25x');
   if(proposal.marginUsd<=0||proposal.marginUsd>1000||proposal.marginUsd>account(agent).availableMargin)throw Error('Insufficient available margin or US$1,000 trade cap exceeded');
   if(state.trades.some(t=>t.agent===agent&&t.symbol===proposal.symbol&&t.status==='open'))throw Error('An open position for this agent and symbol already exists');
   const q=await getQuote(proposal.symbol);const at=now();if(!validQuote(q,at))throw Error('Fresh quote unavailable; no paper fill at a stale price');
   if(at>state.deadline)throw Error('Trial deadline passed while obtaining entry quote');
   const side=proposal.direction==='LONG'?1:-1,entryPrice=q.price*(1+side*SLIPPAGE);
   if(proposal.takeProfit<=0||proposal.stopLoss<=0||(proposal.takeProfit-entryPrice)*side<=0||(entryPrice-proposal.stopLoss)*side<=0)throw Error('TP/SL must bracket the actual entry in the proposed direction');
   const notional=proposal.marginUsd*proposal.leverage,quantity=notional/entryPrice;
   const trade={id:p.id,agent,symbol:proposal.symbol,direction:proposal.direction,openedAt:at,entry:entryPrice,quoteAt:q.at,source:q.source,margin:proposal.marginUsd,leverage:proposal.leverage,notional,quantity,takeProfit:proposal.takeProfit,stopLoss:proposal.stopLoss,entryFee:notional*FEE,status:'open',confidence:entry.finding?.confidence??null,reason:p.reason,proposalId:p.id,caseRunId:proposal.caseRunId||null,analysis:{thesis:proposal.thesis,catalyst:proposal.catalyst,counterargument:proposal.counterargument,invalidation:proposal.invalidation,horizonDays:proposal.horizonDays,evidence:proposal.evidence||[]}};
   trade.pnl=mark(trade,q.price,at);trade.lastQuoteAt=q.at;trade.deadlineMark={...trade.pnl,quoteAt:q.at};state.trades.push(trade);p.status='filled';p.tradeId=trade.id;
  }catch(error){p.status='rejected';p.error=error.message;}
  save();return p;
 }
 function recordDecision(agent,entry){
  if(!state.accounts[agent]||!entry.finding||entry.paperProposal)return;
  const key=entry.at+'-'+agent;if(state.proposals.some(p=>p.key===key))return;
  state.proposals.push({id:crypto.randomUUID(),key,agent,at:entry.at,loggedAt:now(),model:entry.model,sessionId:entry.sessionId,reason:entry.finding.thesis,proposal:{symbol:entry.caseSymbol,direction:entry.finding.direction,confidence:entry.finding.confidence},status:'needs_trade_plan',error:'No model-supplied margin, leverage, TP and SL; no paper order invented'});save();
 }
 function evaluate(){
  if(now()<=state.deadline)return;
  for(const name of ['Elon','Dalio']){
   if(state.accounts[name].evaluation?.final)continue;
   const first=state.trades.filter(t=>t.agent===name).slice(0,10);
   const scores=first.map(t=>{const m=t.deadlineMark;const usable=m&&m.at<=state.deadline&&((t.closedAt&&t.closedAt<=state.deadline)||state.deadline-m.quoteAt<=120000);const value=usable?(t.closedAt&&t.closedAt<=state.deadline?m.netPnl:mark(t,m.mark,state.deadline).netPnl):null;return {id:t.id,netPnl:value,status:usable?'scored':'missing deadline quote'};});
   const wins=scores.filter(s=>s.netPnl>0).length,missing=scores.filter(s=>s.netPnl===null).length;
   // Missing data cannot be silently treated as a win or a loss. Resolve only mathematically certain results.
   const final=wins>=5||wins+missing<5;
   state.accounts[name].evaluation={at:now(),deadline:state.deadline,final,wins,submitted:first.length,missing,required:5,scores,result:final?(wins>=5?'passed':'failed'):'awaiting deadline evidence'};
   if(final&&wins<5)state.accounts[name].status='fired';
  }
 }
 async function tick(){
  if(!executionEnabled)return;
  if(busy)return;busy=true;
  try{
   const quotes=new Map();for(const symbol of new Set(state.trades.filter(t=>t.status==='open').map(t=>t.symbol))){try{quotes.set(symbol,await getQuote(symbol));}catch(error){quotes.set(symbol,{error:error.message});}}
   for(const trade of state.trades.filter(t=>t.status==='open')){
    const q=quotes.get(trade.symbol),at=now();if(!validQuote(q,at)){trade.quoteError=q?.error||'Quote stale or unavailable; P&L frozen at last observation';continue;}
    trade.quoteError=null;trade.pnl=mark(trade,q.price,at);trade.lastQuoteAt=q.at;
    const side=trade.direction==='LONG'?1:-1;
    const liquidation=trade.pnl.netPnl<=-trade.margin,sl=(q.price-trade.stopLoss)*side<=0,tp=(q.price-trade.takeProfit)*side>=0;
    if(liquidation||sl||tp){trade.status='closed';trade.exit=trade.pnl.estimatedExit;trade.closedAt=at;trade.exitReason=liquidation?'Simulated margin exhausted':sl?'Stop loss observed':'Take profit observed';}
    if(at<=state.deadline)trade.deadlineMark={...trade.pnl,quoteAt:q.at};
   }
   evaluate();save();
  }finally{busy=false;}
 }
 function snapshot(){return {...state,accounts:Object.fromEntries(['Elon','Dalio'].map(n=>[n,account(n)])),trading:'OFF',paperOnly:true,executionEnabled,assumptions:{currency:'USD',initialPerAgent:INITIAL,maxMarginPerTrade:1000,feePerSidePct:FEE*100,slippagePerSidePct:SLIPPAGE*100,holdingPerDayPct:HOLDING*100,execution:'Synthetic leveraged exposure, not broker-supported orders. TP/SL trigger at observed quotes, with gap fills; unseen intratick touches are not reconstructed. Margin-exhaustion exits may exceed initial margin after gaps.',deadline:'Monday 16 November 2026, 23:59:59 Australia/Sydney'}};}
 return {propose,recordDecision,tick,snapshot,active,subscribe:fn=>listeners.add(fn),start(){if(!timer){void tick().catch(()=>{});timer=setInterval(()=>void tick().catch(()=>{}),30000);}},stop(){clearInterval(timer);timer=null;}};
}
module.exports={create,mark,quote,validQuote,DEADLINE};
