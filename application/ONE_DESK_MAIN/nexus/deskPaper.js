'use strict';
/** Paper-only deterministic order simulation; NO brokerage imports, wallets, account keys or external order routes. */
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {write}=require('./persistJSON');
const DEFAULT=path.join(__dirname,'data','trading-desk','paper.json');
const LIMITS=Object.freeze({initialEquity:100000,maxOpenExposureUsd:10000,maxOrderNotionalUsd:2500,maxOpenPerAssetUsd:4000,maximumLeverage:1,maxDailyRealizedLossUsd:1000,feeBps:10,slippageBps:5,minOrderUsd:25});
const round=n=>Number(n.toFixed(6));
function sha(s){return crypto.createHash('sha256').update(JSON.stringify(s)).digest('hex');}
function create({file=DEFAULT,now=()=>new Date().toISOString()}={}){
 let s=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{schema:1,paperEnabled:false,account:'FICTIONAL PAPER USD',startingEquity:LIMITS.initialEquity,cash:LIMITS.initialEquity,positions:{},events:[],version:0};
 if(s.schema!==1||!Array.isArray(s.events)||!s.positions||typeof s.cash!=='number')throw Error('Paper journal invalid. Original file preserved, never reset automatically');
 function persist(){write(file,s);}
 function checkJournal(){let last='GENESIS';for(const e of s.events){if(e.previousHash!==last||sha({previousHash:e.previousHash,id:e.id,at:e.at,type:e.type,details:e.details})!==e.hash)throw Error('Paper journal hash chain mismatch; refusing writes');last=e.hash;}return last;}
 checkJournal();
 function record(type,details){const previousHash=checkJournal();const e={id:crypto.randomUUID(),at:now(),type,details,previousHash};e.hash=sha({previousHash:e.previousHash,id:e.id,at:e.at,type:e.type,details:e.details});s.events.push(e);s.version++;persist();return e;}
 function snapshot(){checkJournal();let exposure=0;for(const p of Object.values(s.positions))exposure+=p.entryPrice*p.qty;return {mode:'PAPER ONLY',paperEnabled:s.paperEnabled,account:s.account,startingEquity:s.startingEquity,cash:round(s.cash),positions:s.positions,events:s.events.slice(-35).reverse(),openExposureUsd:round(exposure),limits:LIMITS,version:s.version,lastHash:s.events.at(-1)?.hash||'GENESIS',trading:'LIVE ORDERS OFF',userFundsConnected:false,notes:'Fills are deterministic slippage/fee illustrations, not exchange executions; prices must come from recently observed public quotes.'};}
 function toggle(enabled){if(typeof enabled!=='boolean')throw Error('Invalid paper mode toggle');if(s.paperEnabled===enabled)return snapshot();s.paperEnabled=enabled;record(enabled?'paper.enabled':'paper.paused',{enabled});return snapshot();}
 function validateMarket(q,at=Date.now()){
  if(!q||q.status!=='observed'||!Number.isFinite(q.price)||q.price<=0||typeof q.sourceAt!=='string'||typeof q.fetchedAt!=='string')throw Error('Observed market price required; no synthetic or unavailable fills');
  const src=Date.parse(q.sourceAt),fetch=Date.parse(q.fetchedAt);
  if(!Number.isFinite(src)||!Number.isFinite(fetch)||fetch>at+30000||at-fetch>90000||src>at+30000||at-src>72*3600000)throw Error('Market quote expired/stale; no paper fill');
  return q.price;
 }
 function dailyLoss(date){return s.events.filter(e=>e.type==='paper.closed'&&e.at.slice(0,10)===date).reduce((acc,e)=>acc+Math.min(0,e.details.realizedNet),0);}
 function order({assetId,action,side,notionalUsd}={},quote,{at=Date.now()}={}){
  if(!s.paperEnabled)throw Error('Paper trading is paused. Explicitly enable paper simulation first');
  if(!['sp500','btc','gold','oil','nvda'].includes(assetId)||!['open','close'].includes(action))throw Error('Unsupported paper order');
  if(typeof side!=='string'||!['long','short'].includes(side))throw Error('Side must be long or short');
  const mark=validateMarket(quote,at),existing=s.positions[assetId];
  const stamp=new Date(at).toISOString();if(dailyLoss(stamp.slice(0,10))<=-LIMITS.maxDailyRealizedLossUsd)throw Error('Daily realized loss circuit breaker engaged');
  const slip=LIMITS.slippageBps/10000,fee=LIMITS.feeBps/10000;
  if(action==='open'){
   if(existing)throw Error('Close existing paper position before opening another in this asset');
   if(typeof notionalUsd!=='number'||!Number.isFinite(notionalUsd)||notionalUsd<LIMITS.minOrderUsd||notionalUsd>LIMITS.maxOrderNotionalUsd)throw Error('Order notional outside paper limits');
   const gross=Object.values(s.positions).reduce((a,p)=>a+p.entryPrice*p.qty,0);
   if(gross+notionalUsd>LIMITS.maxOpenExposureUsd||notionalUsd>LIMITS.maxOpenPerAssetUsd)throw Error('Open exposure limit exceeded');
   const entryPrice=mark*(side==='long'?1+slip:1-slip),qty=notionalUsd/entryPrice,entryFee=notionalUsd*fee;
   if(s.cash<entryFee)throw Error('Paper cash insufficient for fee');
   s.cash-=entryFee;
   s.positions[assetId]={assetId,side,qty:round(qty),entryPrice:round(entryPrice),notionalUsd,entryFee:round(entryFee),openedAt:stamp,referencePrice:mark,sourceAt:quote.sourceAt,source:quote.provider};
   record('paper.opened',{assetId,side,notionalUsd,qty:round(qty),referencePrice:mark,fillPrice:round(entryPrice),entryFee:round(entryFee),quoteSource:quote.provider,quoteTime:quote.sourceAt,simulation:true});
  } else {
   if(!existing)throw Error('No open paper position to close');if(existing.side!==side)throw Error('Close with existing position side');
   const fill=mark*(side==='long'?1-slip:1+slip);
   const grossPnl=(fill-existing.entryPrice)*existing.qty*(side==='long'?1:-1);
   const exitFee=fill*existing.qty*fee;
   // Entry fee was already charged on opening. This closing event records exit-only net;
   // lifetime position performance also includes the entry fee for complete P&L.
   const realizedNet=round(grossPnl-exitFee);
   s.cash+=realizedNet;
   delete s.positions[assetId];
   record('paper.closed',{assetId,side,referencePrice:mark,fillPrice:round(fill),exitFee:round(exitFee),grossPnl:round(grossPnl),realizedNet,roundTripNet:round(realizedNet-existing.entryFee),quoteSource:quote.provider,quoteTime:quote.sourceAt,simulation:true});
  }
  return snapshot();
 }
 return {toggle,order,snapshot,checkJournal,LIMITS};
}
module.exports={create,LIMITS};
