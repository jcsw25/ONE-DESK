'use strict';
/**
 * Luna Desk v6.9.2 — ONE fictional $100,000 USD CROSS-margin account.
 * Coinbase public SPOT quotes are used as references for a SYNTHETIC perpetual-like
 * P&L model. No authenticated exchange API and no real brokerage execution.
 * Retains and migrates the v6.9.1 paper ledger, including its hash-chained history.
 * Margin = a reservation, not a wallet debit; only fees and realized P&L change cash.
 */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {write}=require('./persistJSON');
const {validateSymbol}=require('./terminalMarketV691');
const ledgerIntegrity=require('./institution/ledgerIntegrityV703');
const DEFAULT=path.join(__dirname,'data','terminal-v691','ledger.json');
const LIMITS=Object.freeze({
 startingUsd:100000,minNotionalUsd:25,maxLeverage:50,maxPositions:4,maxPending:12,
 maxDailyLossUsd:10000,maxStopPct:5,minStopPct:0.2,maxTargetPct:15,minTargetPct:0.2,
 maxRiskPctEquity:10,feeBps:10,slippageBps:5,liquidationFeeBps:15,
 maintenanceMarginRate:0.005,borrowBpsAnnual:300,
 maxQuoteAgeMs:90000,maxLimitAgeHours:48
});
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const rounded=(n,places=8)=>Number(n.toFixed(places));
const seal=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const stamp=t=>new Date(t).toISOString();
function checkQuote(q,symbol,now){
 if(!q||q.symbol!==symbol||q.provider!=='Coinbase Exchange public ticker'||!finite(q.price)||q.price<=0)throw Error('VERIFIED_COINBASE_QUOTE_REQUIRED');
 const at=Date.parse(q.at),received=Date.parse(q.retrievedAt);
 if(!Number.isFinite(at)||!Number.isFinite(received)||at>now+10000||received>now+10000||now-at>LIMITS.maxQuoteAgeMs||now-received>LIMITS.maxQuoteAgeMs)throw Error('QUOTE_STALE_OR_INVALID');
 return q.price;
}
function executionQuote(q,side){const ref=q.price;const bid=finite(q.bid)&&q.bid>0?q.bid:ref,ask=finite(q.ask)&&q.ask>0?q.ask:ref;if(bid>ask)throw Error('V703_INVERTED_MARKET_SPREAD');const spreadBps=10000*(ask-bid)/Math.max(ref,0.000001);if(spreadBps>150)throw Error('V703_EXCESSIVE_OBSERVED_SPREAD');return {base:side==='LONG'?ask:bid,spreadBps:rounded(spreadBps,4),hasBidAsk:finite(q.bid)&&finite(q.ask)};}
function validRequest(a){
 validateSymbol(a.symbol);
 if(!['LONG','SHORT'].includes(a.side))throw Error('DIRECTION_MUST_BE_LONG_OR_SHORT');
 if(!['MARKET','LIMIT'].includes(a.type))throw Error('ORDER_TYPE_MUST_BE_MARKET_OR_LIMIT');
 if(!finite(a.notionalUsd)||a.notionalUsd<LIMITS.minNotionalUsd)throw Error('NOTIONAL_OUT_OF_PAPER_LIMITS');
 if(!Number.isInteger(a.leverage??1)||(a.leverage??1)<1||(a.leverage??1)>50)throw Error('LEVERAGE_MUST_BE_INTEGER_1_TO_50');
 if(!finite(a.stopPct)||a.stopPct<LIMITS.minStopPct||a.stopPct>LIMITS.maxStopPct)throw Error('STOP_LOSS_OUT_OF_PAPER_LIMITS');
 if(!finite(a.takePct)||a.takePct<LIMITS.minTargetPct||a.takePct>LIMITS.maxTargetPct)throw Error('TAKE_PROFIT_OUT_OF_PAPER_LIMITS');
 if(a.type==='LIMIT'&&(!finite(a.limitPrice)||a.limitPrice<=0))throw Error('POSITIVE_LIMIT_PRICE_REQUIRED');
}
function create({file=DEFAULT,now=Date.now}={}){
 fs.mkdirSync(path.dirname(file),{recursive:true});
 const fresh=()=>({schema:2,enabled:false,marginMode:'CROSS',balanceUsd:LIMITS.startingUsd,balanceSeedUsd:LIMITS.startingUsd,orders:[],positions:{},events:[],createdAt:stamp(now())});
 const db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):fresh();
 if(![1,2].includes(db.schema)||!Array.isArray(db.events)||!Array.isArray(db.orders)||!db.positions||!finite(db.balanceUsd))throw Error('Terminal ledger unreadable; original preserved');
 function stateDigest(){return seal({balanceUsd:db.balanceUsd,balanceSeedUsd:db.balanceSeedUsd,orders:db.orders,positions:db.positions});}
 function verify({checkState=true}={}){let prev='GENESIS';for(const e of db.events){if(e.prev!==prev||e.hash!==seal({prev:e.prev,id:e.id,at:e.at,kind:e.kind,data:e.data}))throw Error('TERMINAL_JOURNAL_INTEGRITY_ERROR');prev=e.hash;}const last=db.events.at(-1);if(checkState&&last?.data?._stateDigest&&last.data._stateDigest!==stateDigest())throw Error('V703_PAPER_STATE_INTEGRITY_ERROR');return prev;}
 function accountingDelta(){return db.events.reduce((acc,e)=>e.kind==='OPEN'?acc-Number(e.data.feeUsd||0):(e.kind==='CLOSE'||e.kind==='REDUCE')?acc+Number(e.data.netUsd||0):acc,0);}
 function reconcileWallet(){const expected=rounded(db.balanceSeedUsd+accountingDelta(),5);if(!finite(expected)||Math.abs(db.balanceUsd-expected)>.012)throw Error('PAPER_WALLET_RECONCILIATION_FAILED');}
 function save(){verify({checkState:false});if(db.schema===2)reconcileWallet();write(file,db);}
 function log(kind,data){const prev=verify({checkState:false});data={...data,_stateDigest:stateDigest()};if(db.events.length>=30000)throw Error('Archive terminal journal before adding more');const e={id:crypto.randomUUID(),at:stamp(now()),kind,data,prev};e.hash=seal({prev:e.prev,id:e.id,at:e.at,kind:e.kind,data:e.data});db.events.push(e);save();return e;}
 verify();
 if(db.schema===1){
  // Preserve any pre-existing legacy cash change as a documented migration checkpoint.
  db.balanceSeedUsd=rounded(db.balanceUsd-accountingDelta(),6);
  // Never change old events or account cash: pre-existing 1x trades stay 1x.
  for(const p of Object.values(db.positions)){p.leverage=1;p.initialMarginUsd=p.notionalUsd;p.lastMarkAt=p.marks?.at(-1)?.at||p.referenceAt||p.openedAt;}
  for(const o of db.orders){o.leverage=1;o.initialMarginUsd=o.notionalUsd;}
  db.schema=2;db.marginMode='CROSS';log('CROSS_MARGIN_MIGRATION',{fromSchema:1,toSchema:2,legacyPositions:Object.keys(db.positions).length,legacyBalanceUsd:rounded(db.balanceUsd,6),balanceSeedUsd:db.balanceSeedUsd,startingUsd:LIMITS.startingUsd,oldJournalPreserved:true});
 }
 if(!finite(db.balanceSeedUsd))throw Error('ACCOUNT_BALANCE_SEED_REQUIRED');
 reconcileWallet();db.enabled=false;save(); // re-arm explicitly after every restart; never reset wallet/trades
 const positions=()=>Object.values(db.positions);
 const pending=()=>db.orders.filter(o=>o.status==='PENDING');
 const grossNotional=()=>positions().reduce((s,p)=>s+p.notionalUsd,0);
 const pendingNotional=()=>pending().reduce((s,o)=>s+o.notionalUsd,0);
 const usedMargin=()=>positions().reduce((s,p)=>s+(p.initialMarginUsd??p.notionalUsd/(p.leverage||1)),0);
 const reservedMargin=(skip=null)=>pending().filter(o=>o.id!==skip).reduce((s,o)=>s+(o.initialMarginUsd??o.notionalUsd/(o.leverage||1)),0);
 const markPrice=p=>finite(p.lastMark)&&p.lastMark>0?p.lastMark:p.entry;
 const markAge=p=>Math.max(0,now()-Date.parse(p.lastMarkAt||p.referenceAt||p.openedAt));
 const borrow=p=>p.side==='SHORT'?p.notionalUsd*(LIMITS.borrowBpsAnnual/10000)*Math.max(0,now()-Date.parse(p.openedAt))/31536000000:0;
 function valuation(){
  const detailed=positions().map(p=>{
   const mark=markPrice(p),currentNotional=p.quantity*mark;
   const gross=p.quantity*(mark-p.entry)*(p.side==='LONG'?1:-1);
   const estimatedCloseFee=currentNotional*LIMITS.feeBps/10000;
   return {...p,leverage:p.leverage||1,initialMarginUsd:rounded(p.initialMarginUsd??p.notionalUsd/(p.leverage||1),6),markPrice:rounded(mark),markAgeMs:markAge(p),unrealizedNetUsd:rounded(gross-estimatedCloseFee-borrow(p),6),unrealizedGrossUsd:rounded(gross,6),maintenanceUsd:rounded(currentNotional*LIMITS.maintenanceMarginRate,6),observationGapUncertain:!!p.observationGapUncertain,maxObservationGapMs:p.maxObservationGapMs||0,markNote:'Last Coinbase spot quote observed by this paper engine; exit costs estimated. Actual liquidation may occur between polls.'};
  });
  const unrealized=detailed.reduce((s,p)=>s+p.unrealizedNetUsd,0),equity=db.balanceUsd+unrealized;
  const currentGross=detailed.reduce((s,p)=>s+p.quantity*p.markPrice,0);
  const maintenance=currentGross*LIMITS.maintenanceMarginRate,liquidationBuffer=currentGross*LIMITS.liquidationFeeBps/10000;
  const available=equity-usedMargin()-reservedMargin();
  return {detailed,unrealized,equity,currentGross,maintenance,liquidationBuffer,available,used:usedMargin(),reserved:reservedMargin(),maintenanceRatio:maintenance+liquidationBuffer>0?equity/(maintenance+liquidationBuffer):null};
 }
 function dailyLoss(){return db.events.filter(e=>e.kind==='CLOSE'&&e.at.slice(0,10)===stamp(now()).slice(0,10)).reduce((s,e)=>s+Math.min(0,e.data.roundTripNetUsd),0);}
 function summary(){
  const v=valuation();verify();reconcileWallet();
  const seen=db.events.filter(e=>e.kind==='ACCOUNT_SNAPSHOT').slice(-500).map(e=>({at:e.at,equityUsd:e.data.equityUsd,balanceUsd:e.data.balanceUsd}));
  return {mode:'FICTIONAL PAPER',marginMode:'CROSS',schema:2,source:'Independent terminal account; older v6.2 paper desk is SEPARATE',enabled:db.enabled,
   balanceUsd:rounded(db.balanceUsd,2),paperEquityUsd:rounded(v.equity,2),unrealizedUsd:rounded(v.unrealized,2),startingUsd:LIMITS.startingUsd,
   availableMarginUsd:rounded(v.available,2),usedMarginUsd:rounded(v.used,2),reservedMarginUsd:rounded(v.reserved,2),maintenanceMarginUsd:rounded(v.maintenance,2),liquidationBufferUsd:rounded(v.liquidationBuffer,2),marginRatio:v.maintenanceRatio===null?null:rounded(v.maintenanceRatio,4),marginHealth:v.currentGross===0?'NO POSITIONS':v.equity<=v.maintenance+v.liquidationBuffer?'LIQUIDATION THRESHOLD':v.equity<2*(v.maintenance+v.liquidationBuffer)?'DANGER':'NORMAL',
   positions:v.detailed,orders:db.orders.slice(-100).reverse(),events:db.events.slice(-120).reverse(),equityHistory:seen,
   openNotionalUsd:rounded(grossNotional(),2),pendingNotionalUsd:rounded(pendingNotional(),2),realizedUsd:rounded(db.balanceUsd-LIMITS.startingUsd,2),dailyLossUsd:rounded(dailyLoss(),2),limits:LIMITS,lastHash:verify(),execution:'PAPER ONLY — EXCHANGE ORDERS DISABLED',
   lastMarkVerification: v.detailed.some(p=>p.markAgeMs>LIMITS.maxQuoteAgeMs)?'STALE_UNVERIFIED':v.detailed.length?'OBSERVED_SPOT_REFERENCE':'NO_OPEN_POSITIONS',
   gapRisk:'INTRAPOLL_HIGH_LOW_UNOBSERVED; stops and liquidation are not guaranteed at 50x',
   uncertainGapPositions:v.detailed.filter(p=>p.observationGapUncertain).map(p=>({symbol:p.symbol,positionId:p.id,maxObservationGapMs:p.maxObservationGapMs})),
   warnings:['One shared USD cross-margin pool for the four supported synthetic crypto markets (BTC, ETH, SOL, DOGE).','A selected leverage changes margin needed; price P&L is based on position notional, not leverage multiplied twice.','Coinbase public SPOT quotes simulate synthetic leveraged products; NOT real perpetual fills, funding or exchange liquidation prices.','Liquidation and stops are observed only at polling intervals. Gaps, stale prices and slippage can produce losses beyond specified stops and even below zero equity.','The unrelated v6.2 committee ledger is not merged into this $100k account.']};
 }
 function snapshot(force=false){const last=db.events.at(-1);const lastSnap=[...db.events].reverse().find(e=>e.kind==='ACCOUNT_SNAPSHOT');if(!force&&lastSnap&&now()-Date.parse(lastSnap.at)<60000)return;const v=valuation();log('ACCOUNT_SNAPSHOT',{equityUsd:rounded(v.equity,6),balanceUsd:rounded(db.balanceUsd,6),unrealizedUsd:rounded(v.unrealized,6),openNotionalUsd:rounded(grossNotional(),6)});}
 function toggle(enabled){if(typeof enabled!=='boolean')throw Error('TRUE_FALSE_REQUIRED');db.enabled=enabled;log('CONTROL',{enabled});snapshot(true);return summary();}
 function estimateRisk(a){return a.notionalUsd*(a.stopPct/100+2*(LIMITS.feeBps+LIMITS.slippageBps)/10000);}
 function ensureRisk(a,{skipPendingId=null}={}){
  const v=valuation();
  if(v.detailed.some(p=>p.markAgeMs>LIMITS.maxQuoteAgeMs))throw Error('V703_STALE_OPEN_POSITION_MARK_PREVENTS_NEW_EXPOSURE');
  if(dailyLoss()<=-LIMITS.maxDailyLossUsd)throw Error('DAILY_LOSS_KILL_SWITCH');
  if(db.positions[a.symbol])throw Error('SYMBOL_ALREADY_HAS_OPEN_POSITION');
  if(pending().some(o=>o.status==='PENDING'&&o.symbol===a.symbol&&o.id!==skipPendingId))throw Error('SYMBOL_ALREADY_HAS_PENDING_ORDER');
  if(positions().length>=LIMITS.maxPositions)throw Error('MAXIMUM_OPEN_POSITIONS_REACHED');
  if(pending().length-(skipPendingId?1:0)>=LIMITS.maxPending)throw Error('PENDING_ORDER_CAP_EXCEEDED');
  if(v.equity<=0)throw Error('CROSS_MARGIN_EQUITY_EXHAUSTED');
  if(estimateRisk(a)>Math.max(0,v.equity)*LIMITS.maxRiskPctEquity/100)throw Error('MAXIMUM_EQUITY_RISK_EXCEEDED');
  const margin=a.notionalUsd/a.leverage,entryFee=a.notionalUsd*LIMITS.feeBps/10000;
  const projectedFree=v.equity-v.used-reservedMargin(skipPendingId)-margin-entryFee;
  if(projectedFree<-0.000001)throw Error('INSUFFICIENT_CROSS_MARGIN');
  // Reject an order that would cross maintenance immediately after paying opening + assumed closing fees.
  const projectedGross=v.currentGross+a.notionalUsd;
  const projectedEquity=v.equity-entryFee-a.notionalUsd*LIMITS.feeBps/10000;
  if(projectedEquity<=projectedGross*(LIMITS.maintenanceMarginRate+LIMITS.liquidationFeeBps/10000))throw Error('MAINTENANCE_MARGIN_NOT_MET');
 }
 function fill(o,q){
  const px=checkQuote(q,o.symbol,now());ensureRisk(o,{skipPendingId:o.id});
  const marketSide=executionQuote(q,o.side),slip=LIMITS.slippageBps/10000,observed=marketSide.base*(o.side==='LONG'?1+slip:1-slip);
  // Never invent an improved LIMIT fill when bid/ask plus synthetic slippage violates its limit.
  if(o.type==='LIMIT'&&marketSide.hasBidAsk&&(o.side==='LONG'?observed>o.limitPrice:observed<o.limitPrice))return null;
  // If a test/legacy quote provides no book, retain historical touch-fill assumptions, explicitly UNVERIFIED.
  const estimatedTouchFill=o.type==='LIMIT'&&!marketSide.hasBidAsk;
  const price=estimatedTouchFill?(o.side==='LONG'?Math.min(observed,o.limitPrice):Math.max(observed,o.limitPrice)):observed;
  const qty=o.notionalUsd/price,fee=rounded(o.notionalUsd*LIMITS.feeBps/10000,6);
  const stop=price*(o.side==='LONG'?1-o.stopPct/100:1+o.stopPct/100);
  const take=price*(o.side==='LONG'?1+o.takePct/100:1-o.takePct/100);
  if(stop<=0||take<=0)throw Error('INVALID_BRACKET_PRICES');
  const p={id:crypto.randomUUID(),orderId:o.id,symbol:o.symbol,side:o.side,source:o.source,entry:rounded(price),quantity:rounded(qty,12),notionalUsd:o.notionalUsd,leverage:o.leverage,initialMarginUsd:rounded(o.notionalUsd/o.leverage,6),entryFeeUsd:fee,stop:rounded(stop),take:rounded(take),stopPct:o.stopPct,takePct:o.takePct,openedAt:stamp(now()),referenceAt:q.at,referencePx:px,marks:[{at:q.at,price:px}],lastMark:px,lastMarkAt:q.at,agentEvidence:o.agentEvidence||null,researchLink:o.researchLink||null,observationGapUncertain:false};
  db.balanceUsd=rounded(db.balanceUsd-fee,6);db.positions[o.symbol]=p;o.status='FILLED';o.filledAt=stamp(now());o.fillPrice=p.entry;o.positionId=p.id;
  log('OPEN',{orderId:o.id,positionId:p.id,symbol:p.symbol,side:p.side,fill:p.entry,quantity:p.quantity,feeUsd:fee,marginMode:'CROSS',leverage:p.leverage,initialMarginUsd:p.initialMarginUsd,spreadBps:marketSide.spreadBps,hasLiveBidAsk:marketSide.hasBidAsk,slippageModelBps:LIMITS.slippageBps,syntheticFillNotVenueConfirmed:true,limitTouchFillUnverified:estimatedTouchFill,source:q.provider,quoteTime:q.at,origin:o.source,agentEvidence:o.agentEvidence||null,researchLink:o.researchLink||null});snapshot(true);return p;
 }
 function auditLedger(){const s=summary();return {...s,events:structuredClone(db.events),orders:structuredClone(db.orders),positions:structuredClone(s.positions),balanceSeedUsd:db.balanceSeedUsd};}
 function reconcile(){return ledgerIntegrity.reconcile(auditLedger());}
 function ensureReconciled(){const r=reconcile();if(r.status!=='RECONCILED')throw Error('V703_PAPER_ACCOUNT_RECONCILIATION_BLOCKED:'+r.errors.join(','));}
 function submit(request,q,{source='OWNER_MANUAL',agentEvidence=null,researchLink=null}={}){
  if(!db.enabled)throw Error('ENABLE_TERMINAL_PAPER_MODE_FIRST');
  ensureReconciled();
  if(!['OWNER_MANUAL','MERIDIAN_CIRCUIT_REVIEWED'].includes(source))throw Error('INVALID_ORDER_ORIGIN');
  if(researchLink&&(!researchLink.candidateId||!researchLink.meetingId||source!=='MERIDIAN_CIRCUIT_REVIEWED'))throw Error('V703_UNVERIFIED_RESEARCH_LINK');
  const a={symbol:request.symbol,side:request.side,type:request.type,notionalUsd:Number(request.notionalUsd),leverage:request.leverage===undefined?1:Number(request.leverage),stopPct:Number(request.stopPct),takePct:Number(request.takePct),limitPrice:request.type==='LIMIT'?Number(request.limitPrice):null};
  validRequest(a);checkQuote(q,a.symbol,now());
  const requestId=String(request.clientOrderId||'');if(!/^[a-zA-Z0-9_-]{8,90}$/.test(requestId))throw Error('CLIENT_ORDER_ID_REQUIRED');
  const found=db.orders.find(o=>o.clientOrderId===requestId);if(found)return {duplicate:true,order:found,summary:summary()};
  if(a.type==='LIMIT'&&((a.side==='LONG'&&a.limitPrice>=q.price*1.1)||(a.side==='SHORT'&&a.limitPrice<=q.price*.9)))throw Error('LIMIT_PRICE_TOO_FAR_ACROSS_MARKET');
  ensureRisk(a);
  const o={id:crypto.randomUUID(),clientOrderId:requestId,...a,initialMarginUsd:rounded(a.notionalUsd/a.leverage,6),source,agentEvidence,researchLink:researchLink?structuredClone(researchLink):null,status:'PENDING',createdAt:stamp(now()),expiresAt:stamp(now()+LIMITS.maxLimitAgeHours*3600000),quoteTime:q.at,quotePrice:q.price};
  db.orders.push(o);log('SUBMIT',{orderId:o.id,symbol:a.symbol,side:a.side,notionalUsd:a.notionalUsd,leverage:a.leverage,initialMarginUsd:o.initialMarginUsd,type:a.type,source,quoteTime:q.at,researchLink:o.researchLink});
  if(a.type==='MARKET'||(a.side==='LONG'?q.price<=a.limitPrice:q.price>=a.limitPrice))fill(o,q);
  return {order:o,summary:summary()};
 }
 function close(symbol,q,{reason='OWNER_CLOSE',quantity=null,managementLink=null}={}){
  ensureReconciled();
  if(!db.enabled&&reason==='OWNER_CLOSE')throw Error('ENABLE_TERMINAL_PAPER_MODE_FIRST');
  validateSymbol(symbol);const p=db.positions[symbol];if(!p)throw Error('NO_OPEN_POSITION');
  const size=quantity===null?p.quantity:quantity;if(!finite(size)||size<=0||size>p.quantity+1e-10)throw Error('V709_REDUCTION_QUANTITY_INVALID');
  const reducing=size<p.quantity-1e-10;if(reducing&&!managementLink?.actionId)throw Error('V709_PARTIAL_REDUCTION_REQUIRES_AUTHORISED_MANAGEMENT');
  const originalQuantity=p.quantity,ratio=size/originalQuantity;
  const ref=checkQuote(q,symbol,now()),sl=LIMITS.slippageBps/10000,exitSide=executionQuote(q,p.side==='LONG'?'SHORT':'LONG'),exit=exitSide.base*(p.side==='LONG'?1-sl:1+sl);
  const gross=size*(exit-p.entry)*(p.side==='LONG'?1:-1);
  const carry=borrow(p)*ratio,fee=exit*size*LIMITS.feeBps/10000,liquidationFee=reason==='CROSS_LIQUIDATION'?exit*size*LIMITS.liquidationFeeBps/10000:0;
  const net=rounded(gross-fee-carry-liquidationFee,6),entryFee=p.entryFeeUsd*ratio,margin=p.initialMarginUsd*ratio;
  db.balanceUsd=rounded(db.balanceUsd+net,6);
  if(reducing){p.quantity=rounded(originalQuantity-size,12);p.initialMarginUsd=rounded(p.initialMarginUsd-margin,8);p.notionalUsd=rounded(p.notionalUsd*(1-ratio),8);p.entryFeeUsd=rounded(p.entryFeeUsd-entryFee,8);}
  else delete db.positions[symbol];
  const result={symbol,side:p.side,positionId:p.id,reason,quantity:size,remainingQuantity:reducing?p.quantity:0,partial:reducing,referencePx:ref,fill:rounded(exit),spreadBps:exitSide.spreadBps,hasLiveBidAsk:exitSide.hasLiveBidAsk,syntheticFillNotVenueConfirmed:true,observationGapUncertain:!!p.observationGapUncertain,grossUsd:rounded(gross,6),exitFeeUsd:rounded(fee,6),borrowUsd:rounded(carry,6),liquidationFeeUsd:rounded(liquidationFee,6),netUsd:net,entryFeeUsd:rounded(entryFee,6),roundTripNetUsd:rounded(net-entryFee,6),researchLink:p.researchLink||null,managementLink:managementLink?structuredClone(managementLink):null,marginReleasedUsd:rounded(margin,6),leverage:p.leverage||1,closedAt:stamp(now()),quoteTime:q.at};
  log(reducing?'REDUCE':'CLOSE',result);snapshot(true);return result;
 }
 function cancel(orderId){ensureReconciled();if(!db.enabled)throw Error('ENABLE_TERMINAL_PAPER_MODE_FIRST');const o=db.orders.find(x=>x.id===orderId);if(!o||o.status!=='PENDING')throw Error('PENDING_ORDER_NOT_FOUND');o.status='CANCELLED';o.cancelledAt=stamp(now());log('CANCEL',{orderId});snapshot(true);return summary();}
 async function monitor(quoteFn){
  if(!db.enabled)return summary();
  ensureReconciled();
  const symbols=new Set([...Object.keys(db.positions),...pending().map(x=>x.symbol)]),quotes=new Map();let freshMarks=0;
  for(const symbol of symbols){try{const q=await quoteFn(symbol);checkQuote(q,symbol,now());quotes.set(symbol,q);}catch(e){log('QUOTE_FAILURE',{symbol,message:String(e.message).slice(0,100)});}}
  // Update all observable marks before checking the SHARED margin pool.
  const observedGaps=[];
  for(const [symbol,q] of quotes){const p=db.positions[symbol];if(!p)continue;const prev=p.marks?.at(-1);if(!prev||Date.parse(q.at)>Date.parse(prev.at)){const gapMs=prev?Date.parse(q.at)-Date.parse(prev.at):0;if(gapMs>65000){p.observationGapUncertain=true;p.maxObservationGapMs=Math.max(p.maxObservationGapMs||0,gapMs);observedGaps.push({symbol,gapMs,confidence:'INTRAPOLL_LIQUIDATION_UNOBSERVED'});}p.lastMark=q.price;p.lastMarkAt=q.at;p.marks??=[];p.marks.push({at:q.at,price:q.price});if(p.marks.length>1000)p.marks.shift();freshMarks++;}}
  if(observedGaps.length)log('OBSERVATION_GAP_UNCERTAIN',{gaps:observedGaps});
  if(freshMarks)log('MARK_REFRESH',{markedSymbols:[...quotes.keys()],freshMarks});
  let v=valuation();
  if(v.currentGross>0&&v.equity<=v.maintenance+v.liquidationBuffer){
   log('CROSS_LIQUIDATION_TRIGGER',{equityUsd:rounded(v.equity,6),maintenanceUsd:rounded(v.maintenance,6),bufferUsd:rounded(v.liquidationBuffer,6),quotesReceived:[...quotes.keys()]});
   for(const p of [...positions()]){
    const q=quotes.get(p.symbol);
    if(q)close(p.symbol,q,{reason:'CROSS_LIQUIDATION'});
    else log('LIQUIDATION_WAITING_FOR_FRESH_QUOTE',{symbol:p.symbol});
   }
   v=valuation();
  }
  // Stops/targets use observed ticks only; no fabricated candle touches or guaranteed fills.
  for(const p of [...positions()]){
   const q=quotes.get(p.symbol);if(!q)continue;
   const stopHit=p.side==='LONG'?q.price<=p.stop:q.price>=p.stop;
   const takeHit=p.side==='LONG'?q.price>=p.take:q.price<=p.take;
   if(stopHit||takeHit)close(p.symbol,q,{reason:stopHit?'STOP_LOSS_OBSERVED':'TAKE_PROFIT_OBSERVED'});
  }
  for(const o of [...pending()]){
   if(now()>=Date.parse(o.expiresAt)){o.status='EXPIRED';log('EXPIRE',{orderId:o.id});continue;}
   const q=quotes.get(o.symbol);if(!q||db.positions[o.symbol])continue;
   if(o.side==='LONG'?q.price<=o.limitPrice:q.price>=o.limitPrice){try{fill(o,q);}catch(e){o.status='BLOCKED';o.error=String(e.message).slice(0,140);log('BLOCK',{orderId:o.id,error:o.error});}}
  }
  if(freshMarks)snapshot();
  return summary();
 }
 return {summary,toggle,submit,close,cancel,monitor,verify,reconcile,auditLedger,getOrder:id=>db.orders.find(o=>o.id===id)||null};
}
module.exports={create,LIMITS,checkQuote,validRequest};
