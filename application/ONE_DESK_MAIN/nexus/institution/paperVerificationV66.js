'use strict';
/** Independent arithmetic/reconciliation against the existing fictional ledger.
 * Read-only: never invokes a broker, invents prices, or changes a trade.
 * Provider and model provenance remain separately unverified unless evidenced.
 */
const crypto=require('node:crypto');
const {LIMITS}=require('./prospectivePaperDeskV62');
const round=(x,n=6)=>Number(Number(x).toFixed(n));
const n=x=>typeof x==='number'&&Number.isFinite(x);
function verifyTrade(t){
 const issues=[],warn=[];
 if(!t||typeof t!=='object')return {status:'UNVERIFIABLE',issues:['MISSING_TRADE']};
 if(!['LONG','SHORT'].includes(t.direction)||!(t.quantity>0)||!(t.entryPrice>0)||!(t.notional>0))issues.push('INVALID_POSITION_FIELDS');
 if(t.mode!=='QUOTE_BASED_FICTIONAL_PAPER_MARKET_ORDER'||t.marginLeverage!==1||t.borrowedLeveragePct!==0)issues.push('INVALID_FICTIONAL_EXECUTION_MODE');
 if(!t.entryQuote||t.entryQuote.realBrokerFill!==false||!t.entryQuote.provider||!n(Date.parse(t.entryQuote.at)))issues.push('INVALID_ENTRY_SOURCE');
 if(n(t.notional)&&n(t.quantity)&&n(t.entryPrice)&&Math.abs(t.quantity*t.entryPrice-t.notional)>0.03)issues.push('ENTRY_NOTIONAL_MISMATCH');
 if(n(t.entryFeeUsd)&&n(t.notional)&&Math.abs(t.entryFeeUsd-round(t.notional*LIMITS.feeBps/10000))>0.011)issues.push('ENTRY_FEE_MISMATCH');
 if(!Array.isArray(t.marks)||!t.marks.length)issues.push('NO_PRICE_MARKS');
 else {
   const stamps=[];
   for(const m of t.marks){const ts=Date.parse(m.at);if(!n(ts)||!(m.price>0))issues.push('INVALID_MARK');else stamps.push(ts);}
   if(stamps.some((x,i)=>i>0&&x<=stamps[i-1]))issues.push('REPEATED_OR_NONMONOTONIC_QUOTE_TIMESTAMPS');
   if(stamps.some((x,i)=>i>0&&x-stamps[i-1]>120000))warn.push('QUOTE_GAPS_EXCEED_TWO_MINUTES');
   if(stamps.length<2)warn.push('ONLY_ENTRY_QUOTE_NO_PROSPECTIVE_MARK');
 }
 if(t.status==='CLOSED'){
   if(!t.exitQuote||!n(t.exitPrice)||!n(t.exitFeeUsd)||!n(t.realizedNetUsd)||!n(t.borrowCostUsd)||!n(t.realizedGrossUsd))issues.push('CLOSURE_ARITHMETIC_UNAVAILABLE');
   else {
    const gross=t.direction==='LONG'?t.quantity*(t.exitPrice-t.entryPrice):t.quantity*(t.entryPrice-t.exitPrice);
    const exitFee=t.quantity*t.exitPrice*LIMITS.feeBps/10000;
    const borrow=t.direction==='SHORT'?t.notional*(LIMITS.syntheticBorrowBpsAnnual/10000)*Math.max(0,(Date.parse(t.closedAt)-Date.parse(t.openedAt))/3600000)/(365*24):0;
    const net=gross-t.entryFeeUsd-exitFee-borrow;
    if(Math.abs(t.realizedGrossUsd-gross)>0.011)issues.push('GROSS_PNL_MISMATCH');
    if(Math.abs(t.exitFeeUsd-exitFee)>0.011)issues.push('EXIT_FEE_MISMATCH');
    if(Math.abs(t.borrowCostUsd-borrow)>0.011)issues.push('FINANCING_MISMATCH');
    if(Math.abs(t.realizedNetUsd-net)>0.012)issues.push('NET_PNL_MISMATCH');
    if(!['STOP_LOSS','TAKE_PROFIT','TIME_EXPIRY'].includes(t.closeReason))issues.push('UNKNOWN_EXIT_REASON');
    if(t.exitQuote.realBrokerFill!==false)issues.push('EXIT_QUOTE_NOT_EXPLICITLY_FICTIONAL');
    if(Date.parse(t.exitQuote.at)<Date.parse(t.entryQuote?.at))issues.push('EXIT_BEFORE_ENTRY_QUOTE');
   }
 }else if(t.status!=='OPEN')issues.push('UNKNOWN_TRADE_STATUS');
 if(t.offlineGap)warn.push('OFFLINE_OR_GAP_INTERVAL_UNOBSERVED');
 if(t.status==='OPEN'&&t.lastQuoteError)warn.push('LATEST_MARK_UNAVAILABLE');
 return {tradeId:t.id,status:issues.length?'FAIL':t.status==='CLOSED'?'CLOSED_RECONCILED':'OPEN_PRELIMINARY',issues,warnings:warn,
  realMoneyOrders:0,independentQuoteFeedReconciliation:false,source:'READ_ONLY_LOCAL_LEDGER',
  digest:crypto.createHash('sha256').update(JSON.stringify({tradeId:t.id,issues,warn,net:t.realizedNetUsd})).digest('hex')};
}
function summarize(trades){const list=(trades||[]).map(verifyTrade);return {version:'6.6',trades:list,verifiedCloseCount:list.filter(x=>x.status==='CLOSED_RECONCILED').length,
  openCount:list.filter(x=>x.status==='OPEN_PRELIMINARY').length,failedCount:list.filter(x=>x.status==='FAIL').length,
  liveGatewayAndQuoteAcceptance:'NOT_CERTIFIED_BY_STATIC_RECONCILIATION',brokerOrders:0};}
function attach(app,{paperDeskService}={}){const {localOnly}=require('../hermesGatewayProbe');app.get('/api/paper-verification-v66',localOnly,(_req,res)=>{
 try{paperDeskService?.verify();res.set('Cache-Control','no-store').json(summarize(paperDeskService?.db?.trades||[]));}
 catch(e){res.status(409).json({error:'PAPER_LEDGER_NOT_VERIFIABLE',detail:String(e.message).slice(0,120)});}
 });}
module.exports={verifyTrade,summarize,attach};
