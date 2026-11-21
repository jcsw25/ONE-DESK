'use strict';
/** Forward-only HISTORICAL PAPER REPLAY. No network, broker, wallets, or unrestricted agent orders. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {write}=require('./persistJSON');const {positionSignal,RULES}=require('./quantResearchV4');const {hash}=require('./quantDataV4');
const LIMITS=Object.freeze({startingCash:100000,maxSinglePositionPct:10,maxDrawdownPct:5,maxDailyLossPct:2,maxStepsPerRequest:30,feeBps:10,slippageBps:5});
const round=x=>Number(Number(x).toFixed(6));
function create({directory=path.join(__dirname,'data','quant-v4'),catalog,clock=()=>new Date().toISOString()}={}){
 if(!catalog)throw Error('Data catalogue required');fs.mkdirSync(directory,{recursive:true});const file=path.join(directory,'paper-replay.json');
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{schema:4,accounts:[]};if(db.schema!==4||!Array.isArray(db.accounts))throw Error('Paper archive invalid; no reset performed');
 function check(a){let prev='GENESIS';for(const e of a.events){if(e.prev!==prev||hash({prev:e.prev,kind:e.kind,date:e.date,details:e.details})!==e.hash)throw Error('Paper event hash-chain mismatch');prev=e.hash;}if(a.lastHash!==prev)throw Error('Paper event head mismatch');return true;}
 db.accounts.forEach(check);
 const pub=a=>({id:a.id,createdAt:a.createdAt,assetId:a.assetId,datasetId:a.datasetId,strategy:a.strategy,mode:'HISTORICAL BAR REPLAY ONLY',capitalIsFictional:true,liveTrading:'OFF',status:a.status,reason:a.reason,processedBars:a.processedBars,cursor:a.cursor,lastDate:a.lastDate,firstReplayDate:a.firstReplayDate,cash:round(a.cash),quantity:round(a.quantity),markPrice:a.markPrice,equity:round(a.equity),peakEquity:round(a.peakEquity),maxDrawdownPct:round(a.maxDrawdownPct),lastHash:a.lastHash,events:a.events.slice(-30).reverse(),limits:LIMITS,disclaimer:'Historical bar-by-bar hypothetical fills based on previously imported data. NOT prospective paper trading, exchange-testnet fills or live execution. Data may contain hindsight bias.'});
 function list(){db.accounts.forEach(check);return db.accounts.slice().reverse().map(pub);}
 function get(id){const a=db.accounts.find(x=>x.id===id);if(!a)throw Error('Paper replay account not found');check(a);return a;}
 function save(){write(file,db);}
 function event(a,kind,date,details){const e={kind,date,details,prev:a.lastHash};e.hash=hash({prev:e.prev,kind:e.kind,date:e.date,details:e.details});a.events.push(e);a.lastHash=e.hash;if(a.events.length>7000)throw Error('Paper journal event bound reached');}
 function start({datasetId,strategy='ma-crossover',confirm}={}){
  if(confirm!=='CREATE FICTIONAL PAPER REPLAY')throw Error('Explicit fictional-paper acknowledgement required');
  if(!RULES[strategy])throw Error('Unsupported fixed paper strategy');const d=catalog.get(datasetId);
  if(db.accounts.length>=12)throw Error('Paper research archive at capacity; export before more accounts');
  const cursor=Math.max(100,Math.floor(d.rows.length*.6));if(cursor>=d.rows.length-25)throw Error('Insufficient forward replay observations');
  const a={id:crypto.randomUUID(),assetId:d.assetId,datasetId,strategy,createdAt:clock(),status:'READY',reason:null,cursor,processedBars:0,firstReplayDate:d.rows[cursor].date,lastDate:null,cash:LIMITS.startingCash,quantity:0,entryCost:0,entryFees:0,markPrice:d.rows[cursor-1].close,equity:LIMITS.startingCash,peakEquity:LIMITS.startingCash,maxDrawdownPct:0,lastHash:'GENESIS',events:[]};
  event(a,'paper.created',d.rows[cursor-1].date,{sourceDatasetHash:d.contentHash,sourceType:d.sourceType,synthetic:d.synthetic,rule:strategy,initialCash:LIMITS.startingCash});db.accounts.push(a);save();return pub(a);
 }
 function advance({id,steps=1,confirm}={}){
  if(confirm!=='ADVANCE HISTORICAL REPLAY')throw Error('Explicit historical replay confirmation required');
  if(!Number.isInteger(steps)||steps<1||steps>LIMITS.maxStepsPerRequest)throw Error('Advance only 1–30 historical bars per request');
  const a=get(id);if(a.status==='STOPPED'||a.status==='COMPLETE')throw Error('Paper replay stopped/completed; cannot continue');
  const d=catalog.get(a.datasetId);const prices=d.rows.map(x=>x.close),fee=LIMITS.feeBps/10000,slip=LIMITS.slippageBps/10000;
  for(let n=0;n<steps&&a.cursor<prices.length;n++){
   const t=a.cursor,prevPrice=prices[t-1],currentPrice=prices[t],date=d.rows[t].date,oldEquity=a.equity;
   // Compute target strictly from observations ending at t-2, not using the replay bar t or execution bar t-1.
   const desired=positionSignal(a.strategy,prices,t-2,a.quantity>0?1:0);
   if(desired&&!a.quantity){
    const budget=Math.min(a.cash*.10,a.equity*LIMITS.maxSinglePositionPct/100),execution=prevPrice*(1+slip),quantity=budget/execution,feeUsd=budget*fee;
    if(budget<25||a.cash<budget+feeUsd){a.status='STOPPED';a.reason='Insufficient fictional cash';event(a,'risk.blocked',date,{reason:a.reason});break;}
    a.cash-=budget+feeUsd;a.quantity=quantity;a.entryCost=budget;a.entryFees=feeUsd;
    event(a,'paper.open',date,{signalThrough:d.rows[t-2].date,fillReference:d.rows[t-1].date,fill:round(execution),quantity:round(quantity),fee:round(feeUsd),slippageBps:LIMITS.slippageBps,notional:round(budget),simulated:true});
   }else if(!desired&&a.quantity){
    const execution=prevPrice*(1-slip),proceeds=a.quantity*execution,feeUsd=proceeds*fee;
    const realized=proceeds-feeUsd-a.entryCost-a.entryFees;
    a.cash+=proceeds-feeUsd;
    event(a,'paper.close',date,{signalThrough:d.rows[t-2].date,fillReference:d.rows[t-1].date,fill:round(execution),quantity:round(a.quantity),fee:round(feeUsd),realizedNet:round(realized),simulated:true});
    a.quantity=0;a.entryCost=0;a.entryFees=0;
   }
   a.equity=a.cash+a.quantity*currentPrice;a.markPrice=currentPrice;
   if(!Number.isFinite(a.equity)||a.equity<=0)throw Error('Paper account equity invalid');
   a.peakEquity=Math.max(a.peakEquity,a.equity);a.maxDrawdownPct=Math.max(a.maxDrawdownPct,100*(1-a.equity/a.peakEquity));
   a.lastDate=date;a.cursor++;a.processedBars++;
   event(a,'paper.mark',date,{price:round(currentPrice),equity:round(a.equity),pnlFromPrevious:round(a.equity-oldEquity),quantity:round(a.quantity),dateSource:d.sourceName,simulated:true});
   if(a.maxDrawdownPct>=LIMITS.maxDrawdownPct||oldEquity-a.equity>=LIMITS.startingCash*LIMITS.maxDailyLossPct/100){
    a.status='STOPPED';a.reason='Deterministic drawdown/loss circuit breaker';event(a,'risk.stop',date,{drawdownPct:round(a.maxDrawdownPct),loss:round(oldEquity-a.equity),openPositionUnwound:false,note:'Trading stopped; any open simulated position remains marked, not silently closed.'});break;
   }
  }
  if(a.cursor>=prices.length&&a.status!=='STOPPED'){a.status='COMPLETE';a.reason='No additional historical observations';event(a,'paper.complete',a.lastDate,{remainingPositionMarkedNotClosed:!!a.quantity});}
  save();return pub(a);
 }
 return {start,advance,list,get:id=>pub(get(id)),check:()=>db.accounts.every(check),file,LIMITS};
}
module.exports={create,LIMITS};
