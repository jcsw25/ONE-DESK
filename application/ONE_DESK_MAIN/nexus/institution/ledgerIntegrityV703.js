'use strict';
/** Independent, READ-ONLY account verification. Never fixes an accounting discrepancy. */
const crypto=require('node:crypto');
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const nearly=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=0.02;
function reconcile(account){
 const {events,orders,positions,balanceUsd,balanceSeedUsd}=account;
 if(!Array.isArray(events)||!Array.isArray(orders)||!Array.isArray(positions)||!Number.isFinite(balanceUsd)||!Number.isFinite(balanceSeedUsd))throw Error('V703_LEDGER_INPUT_INVALID');
 let expected=balanceSeedUsd,openFees=0,closedNet=0;const opened=new Map(),closed=new Set(),reduced=new Map(),orderIds=new Set();const errors=[];
 for(const e of events){
  if(e.kind==='OPEN'){
   const id=e.data?.positionId,fee=Number(e.data?.feeUsd);
   if(!id||opened.has(id)||!Number.isFinite(fee)||fee<0)errors.push('INVALID_OR_DUPLICATE_OPEN:'+e.id);
   else {opened.set(id,e);openFees+=fee;expected-=fee;}
  }
  if(e.kind==='REDUCE'){
   const id=e.data?.positionId,net=Number(e.data?.netUsd),qty=Number(e.data?.quantity);
   if(!id||closed.has(id)||!opened.has(id)||!Number.isFinite(net)||!Number.isFinite(qty)||qty<=0)errors.push('INVALID_REDUCTION:'+e.id);
   else {const total=(reduced.get(id)||0)+qty;const orig=Number(opened.get(id).data?.quantity);if(total>=orig-1e-9)errors.push('REDUCTION_MUST_LEAVE_OPEN_QUANTITY:'+e.id);else reduced.set(id,total);expected+=net;closedNet+=net;
    const d=e.data;if([d.grossUsd,d.exitFeeUsd,d.borrowUsd,d.liquidationFeeUsd].every(Number.isFinite)&&!nearly(d.grossUsd-d.exitFeeUsd-d.borrowUsd-d.liquidationFeeUsd,net))errors.push('REDUCE_ARITHMETIC_MISMATCH:'+e.id);}
  }
  if(e.kind==='CLOSE'){
   const id=e.data?.positionId,net=Number(e.data?.netUsd);
   if(!id||closed.has(id)||!Number.isFinite(net)||!opened.has(id))errors.push('ORPHAN_OR_DUPLICATE_CLOSE:'+e.id);
   else{closed.add(id);closedNet+=net;expected+=net;
    const d=e.data;if([d.grossUsd,d.exitFeeUsd,d.borrowUsd,d.liquidationFeeUsd].every(Number.isFinite)){
     const netRecomputed=d.grossUsd-d.exitFeeUsd-d.borrowUsd-d.liquidationFeeUsd;
     if(!nearly(netRecomputed,net))errors.push('CLOSE_ARITHMETIC_MISMATCH:'+e.id);
    }
   }
  }
 }
 for(const p of positions){if(!opened.has(p.id)||closed.has(p.id))errors.push('UNMATCHED_LIVE_POSITION:'+p.id);
  else if(Number.isFinite(opened.get(p.id).data.quantity)&&!nearly(Number(opened.get(p.id).data.quantity)-(reduced.get(p.id)||0),p.quantity))errors.push('REDUCTION_POSITION_QUANTITY_MISMATCH:'+p.id);}
 for(const [id] of opened)if(!closed.has(id)&&!positions.some(p=>p.id===id))errors.push('MISSING_OPEN_POSITION:'+id);
 for(const o of orders){if(orderIds.has(o.id))errors.push('DUPLICATE_ORDER:'+o.id);orderIds.add(o.id);if(!['PENDING','FILLED','CANCELLED','EXPIRED','BLOCKED'].includes(o.status))errors.push('INVALID_ORDER_STATE:'+o.id);if(o.status==='FILLED'&&!opened.has(o.positionId))errors.push('FILLED_ORDER_POSITION_MISSING:'+o.id);}
 if(!nearly(expected,balanceUsd))errors.push('CASH_BALANCE_MISMATCH');
 const equityFromAccount=balanceUsd+account.unrealizedUsd;
 if(Number.isFinite(account.paperEquityUsd)&&!nearly(equityFromAccount,account.paperEquityUsd))errors.push('EQUITY_RECONCILIATION_FAILED');
 const used=positions.reduce((s,p)=>s+Number(p.initialMarginUsd||0),0);
 if(Number.isFinite(account.usedMarginUsd)&&!nearly(used,account.usedMarginUsd))errors.push('USED_MARGIN_RECONCILIATION_FAILED');
 return {status:errors.length?'BLOCKED':'RECONCILED',errors,eventsChecked:events.length,positionsChecked:positions.length,ordersChecked:orders.length,
  balanceSeedUsd,balanceUsd,expectedBalanceUsd:Number(expected.toFixed(6)),openFeesUsd:Number(openFees.toFixed(6)),closeNetUsd:Number(closedNet.toFixed(6)),
  equityUsd:account.paperEquityUsd,unrealizedUsd:account.unrealizedUsd,recordDigest:sha({eventsLastHash:events.at(-1)?.hash||'GENESIS',balanceUsd,orders,positions:positions.map(p=>p.id)}),
  caveat:'Deterministic synthetic ledger verification; not a real venue or broker-account audit.'};
}
function performance(account){
 const rawCloses=account.events.filter(e=>e.kind==='CLOSE'||e.kind==='REDUCE').map(e=>({...e.data,at:e.at,realizationType:e.kind}));
 const closes=rawCloses.filter(e=>Number.isFinite(e.roundTripNetUsd));const unscoredClosedTrades=rawCloses.length-closes.length;
 const closeMetrics=rows=>{const wins=rows.filter(x=>x.roundTripNetUsd>0),losses=rows.filter(x=>x.roundTripNetUsd<0);const total=rows.reduce((s,x)=>s+x.roundTripNetUsd,0);const profit=wins.reduce((s,x)=>s+x.roundTripNetUsd,0),loss=-losses.reduce((s,x)=>s+x.roundTripNetUsd,0);
  return {trades:rows.length,netPnlUsd:Number(total.toFixed(2)),winRatePct:rows.length?100*wins.length/rows.length:null,
   profitFactor:loss>0?profit/loss:null,profitFactorNote:loss===0?'NO_LOSING_CLOSED_TRADES':null,
   averageWinUsd:wins.length?profit/wins.length:null,averageLossUsd:losses.length?-loss/losses.length:null};};
 const groupedReturns=closes.filter(x=>Number.isFinite(x.marginReleasedUsd)&&x.marginReleasedUsd>0).map(x=>100*x.roundTripNetUsd/x.marginReleasedUsd);
 const bySymbol=Object.fromEntries([...new Set(closes.map(x=>x.symbol))].map(s=>[s,closeMetrics(closes.filter(x=>x.symbol===s))]));
 const byResearch=Object.fromEntries([...new Set(closes.filter(x=>x.researchLink?.candidateId).map(x=>x.researchLink.candidateId))].map(id=>[id,closeMetrics(closes.filter(x=>x.researchLink?.candidateId===id))]));
 const snap=account.events.filter(e=>e.kind==='ACCOUNT_SNAPSHOT').map(e=>e.data.equityUsd).filter(Number.isFinite);let peak=account.balanceSeedUsd,maxDrawdownPct=0;
 for(const val of snap){peak=Math.max(peak,val);if(peak>0)maxDrawdownPct=Math.max(maxDrawdownPct,100*(peak-val)/peak);}
 return {closed:closeMetrics(closes),unscoredClosedTrades,meanPerTradeReturnOnInitialMarginPct:groupedReturns.length?groupedReturns.reduce((a,b)=>a+b,0)/groupedReturns.length:null,
  unverifiedObservationGapCloses:closes.filter(x=>x.observationGapUncertain).length,bySymbol,byResearch,maxRecordedSnapshotDrawdownPct:Number(maxDrawdownPct.toFixed(3)),
  openPositions:account.positions.length,openNotionalUsd:account.openNotionalUsd,usedMarginUsd:account.usedMarginUsd,unrealizedUsd:account.unrealizedUsd,accountEquityUsd:account.paperEquityUsd,
  limitations:['Only completed PAPER reductions/closures are included in realized performance; partial reductions are separate realizations, not independent full trades.','Exposure is synthetic, spot-referenced, and may not capture intrapoll liquidation.','Drawdown is from recorded snapshots, not intraday extrema.','Research forecast accuracy and P&L are distinct and cannot be inferred from each other.','This report makes no claim of predictive edge or actual exchange execution.']};
}
module.exports={reconcile,performance};
