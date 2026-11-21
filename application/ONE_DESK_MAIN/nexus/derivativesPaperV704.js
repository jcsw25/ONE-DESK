'use strict';
/** v7.0.4 separate, conservative, derivatives-REFERENCED paper account.
 * Synthetic fills only. Unobserved intrapoll paths and funding settlements cannot be verified.
 * Never reads or modifies `data/terminal-v691/ledger.json`.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {write}=require('./persistJSON');
const {sym}=require('./derivativesMarketV704');
const ledger=require('./institution/ledgerIntegrityV703');
const DEFAULT=path.join(__dirname,'data','v704-perp-paper','ledger.json');
const LIMITS=Object.freeze({startingUsd:100000,maxLeverage:50,minNotionalUsd:25,maxPositions:4,maxPending:12,
 feeBps:10,adverseSlippageBps:5,liquidationFeeBps:15,assumedMaintenanceRate:0.005,
 minStopPct:0.2,maxStopPct:5,minTakePct:0.2,maxTakePct:15,maxRiskPctEquity:10,
 maxBookAgeMs:25000,maxObservationGapMs:30000,limitExpiryMs:48*3600000});
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const round=(n,p=6)=>Number(n.toFixed(p));
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const iso=n=>new Date(n).toISOString();
const bookEvidence=q=>({symbol:q.symbol,marketType:q.marketType,provider:q.provider,status:q.status,markPx:q.markPx,price:q.price,
 bid:q.bid,ask:q.ask,bids:q.bids.map(x=>({price:x.price,size:x.size})),asks:q.asks.map(x=>({price:x.price,size:x.size})),
 sourceDigest:q.sourceDigest,at:q.at,retrievedAt:q.retrievedAt});
function checkQuote(q,symbol,now){sym(symbol);
 if(!q||q.symbol!==symbol||q.provider!=='Hyperliquid public perpetuals'||q.marketType!=='PERPETUAL'||q.status!=='OBSERVED_PUBLIC_PERP_SNAPSHOT'||!finite(q.markPx)||q.markPx<=0||q.price!==q.markPx)throw Error('V704_APPROVED_PERP_MARK_REQUIRED');
 const t=Date.parse(q.at),rt=Date.parse(q.retrievedAt);
 if(!Number.isFinite(t)||!Number.isFinite(rt)||t>now+5000||rt>now+5000||now-t>LIMITS.maxBookAgeMs||now-rt>LIMITS.maxBookAgeMs)throw Error('V704_MARKET_OBSERVATION_STALE');
 if(!/^[a-f0-9]{64}$/.test(q.sourceDigest||''))throw Error('V704_MISSING_PROVIDER_SNAPSHOT_DIGEST');
 if(!finite(q.bid)||!finite(q.ask)||q.bid<=0||q.ask<=q.bid||!Array.isArray(q.bids)||!Array.isArray(q.asks)||!q.bids.length||!q.asks.length)throw Error('V704_EXECUTION_BOOK_REQUIRED');
 if(q.bids[0].price!==q.bid||q.asks[0].price!==q.ask)throw Error('V704_BOOK_BBO_MISMATCH');
 if(10000*(q.ask-q.bid)/q.markPx>150)throw Error('V704_ABNORMAL_SPREAD');
 return q.markPx;
}
function bookFill(q,side,notionalUsd,limitPrice=null){
 const arr=side==='LONG'?q.asks:q.bids;let qty=notionalUsd/q.markPx,left=qty,sum=0,used=0;
 for(const row of arr){if(!finite(row.price)||row.price<=0||!finite(row.size)||row.size<=0)throw Error('V704_INVALID_BOOK_DEPTH');
  if(limitPrice!==null&&(side==='LONG'?row.price>limitPrice:row.price<limitPrice))break;
  const chunk=Math.min(left,row.size);sum+=chunk*row.price;used+=chunk;left-=chunk;if(left<1e-10)break;
 }
 if(left>qty*0.00000001)throw Error('V704_OBSERVED_BOOK_DEPTH_INSUFFICIENT');
 const weighted=sum/used,slip=LIMITS.adverseSlippageBps/10000;
 const price=weighted*(side==='LONG'?1+slip:1-slip);
 if(limitPrice!==null&&(side==='LONG'?price>limitPrice:price<limitPrice))throw Error('V704_LIMIT_NOT_MARKETABLE_AT_MODELLED_PRICE');
 return {price:round(price,10),referenceBookVwap:round(weighted,10),quantity:round(notionalUsd/price,12),bookQuantityAvailable:round(arr.reduce((s,r)=>s+r.size,0),8),
  executionStatus:'SYNTHETIC_BOOK_WALK_FULL_FILL',adverseSlippageBps:LIMITS.adverseSlippageBps,providerReceipt:q.sourceDigest,assumedNoQueueImpact:true};
}
function validOrder(r){sym(r.symbol);if(!['LONG','SHORT'].includes(r.side))throw Error('V704_LONG_OR_SHORT_REQUIRED');
 if(!['MARKET','LIMIT'].includes(r.type))throw Error('V704_MARKET_OR_LIMIT_REQUIRED');
 if(!finite(r.notionalUsd)||r.notionalUsd<LIMITS.minNotionalUsd)throw Error('V704_NOTIONAL_INVALID');
 if(!Number.isInteger(r.leverage)||r.leverage<1||r.leverage>LIMITS.maxLeverage)throw Error('V704_LEVERAGE_1_TO_50');
 if(!finite(r.stopPct)||r.stopPct<LIMITS.minStopPct||r.stopPct>LIMITS.maxStopPct)throw Error('V704_STOP_PCT_INVALID');
 if(!finite(r.takePct)||r.takePct<LIMITS.minTakePct||r.takePct>LIMITS.maxTakePct)throw Error('V704_TAKE_PCT_INVALID');
 if(r.type==='LIMIT'&&(!finite(r.limitPrice)||r.limitPrice<=0))throw Error('V704_LIMIT_PRICE_INVALID');
 if(!/^[a-zA-Z0-9_-]{8,90}$/.test(r.clientOrderId||''))throw Error('V704_CLIENT_ORDER_ID_REQUIRED');
}
function create({file=DEFAULT,now=Date.now}={}){
 fs.mkdirSync(path.dirname(file),{recursive:true});
 const fresh=()=>({schema:1,account:'SEPARATE_DERIVATIVES_REFERENCED_PAPER',seedUsd:100000,balanceUsd:100000,enabled:false,riskHalt:false,
  positions:{},orders:[],observations:{},events:[],createdAt:iso(now())});
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):fresh(),faulted=false;
 if(db.schema!==1||db.account!=='SEPARATE_DERIVATIVES_REFERENCED_PAPER'||!Array.isArray(db.orders)||!Array.isArray(db.events)||!db.positions||!db.observations)throw Error('V704_PAPER_JOURNAL_INVALID');
 const digest=()=>sha({seedUsd:db.seedUsd,balanceUsd:db.balanceUsd,riskHalt:db.riskHalt,positions:db.positions,orders:db.orders,observations:db.observations});
 function verify(){let prev='GENESIS';for(const e of db.events){if(e.prev!==prev||e.hash!==sha({id:e.id,kind:e.kind,at:e.at,prev:e.prev,data:e.data}))throw Error('V704_EVENT_CHAIN_CORRUPT');prev=e.hash;}
  const end=db.events.at(-1);if(end&&end.stateDigest!==digest())throw Error('V704_STATE_DIGEST_MISMATCH');
  let expected=db.seedUsd;for(const e of db.events){if(e.kind==='OPEN')expected-=e.data.feeUsd;else if(e.kind==='CLOSE'||e.kind==='REDUCE')expected+=e.data.netUsd;}
  if(!finite(expected)||Math.abs(expected-db.balanceUsd)>0.015)throw Error('V704_BALANCE_RECONCILIATION_FAILED');
  return prev;}
 // Any runtime write failure stops this instance rather than pretending that a transaction persisted.
 function check(){if(faulted)throw Error('V704_PAPER_PERSISTENCE_UNCERTAIN_RESTART_REQUIRED');verify();}
 function record(kind,data,mutate=()=>{}){
  check();const prior=structuredClone(db);
  try{
   mutate();const e={id:crypto.randomUUID(),kind,at:iso(now()),prev:db.events.at(-1)?.hash||'GENESIS',data:structuredClone(data)};
   e.hash=sha({id:e.id,kind:e.kind,at:e.at,prev:e.prev,data:e.data});
   db.events.push(e);e.stateDigest=digest();verify();write(file,db);return e;
  }catch(err){db=prior;faulted=true;throw err;}
 }
 check();db.enabled=false;write(file,db); // Owner must explicitly re-enable after restart. No ledger rewrite.
 // Recover an interrupted synthetic market submit without inventing a fill or silently retrying it.
 for(const pendingMarket of db.orders.filter(x=>x.status==='PENDING'&&x.type==='MARKET')){
  record('INTERRUPTED_MARKET_ORDER',{orderId:pendingMarket.id,reason:'Submit was saved without a completed synthetic OPEN event'},()=>{pendingMarket.status='BLOCKED';pendingMarket.error='REVIEW_INTERRUPTED_MARKET_ORDER';});
 }
 // A restart can miss a high-leverage liquidation or stop. Flag, never guess that the position survived.
 if(!db.riskHalt){
  const missed=Object.values(db.positions).filter(p=>!db.observations[p.symbol]||now()-Date.parse(db.observations[p.symbol].at)>LIMITS.maxObservationGapMs);
  if(missed.length)record('EXECUTION_OUTCOME_UNCERTAIN',{reason:'APPLICATION_DOWNTIME_WITH_OPEN_POSITIONS',positionIds:missed.map(p=>p.id)},()=>{
   db.riskHalt=true;db.enabled=false;for(const p of missed)p.observationGapUncertain=true;
  });
 }
 const pos=()=>Object.values(db.positions);
 const pending=()=>db.orders.filter(x=>x.status==='PENDING');
 const used=()=>pos().reduce((s,x)=>s+x.initialMarginUsd,0);
 const reserved=()=>pending().reduce((s,x)=>s+x.notionalUsd/x.leverage,0);
 const currentGross=()=>pos().reduce((s,x)=>s+x.quantity*(db.observations[x.symbol]?.price||x.entry),0);
 const fundingSensitivity=()=>pos().reduce((s,x)=>{const rate=db.observations[x.symbol]?.fundingRate;return s+(finite(rate)?x.quantity*(db.observations[x.symbol]?.price||x.entry)*rate*(x.side==='LONG'?1:-1):0);},0);
 const unrealized=()=>pos().reduce((s,x)=>{
  const mark=db.observations[x.symbol]?.price||x.entry;
  return s+x.quantity*(mark-x.entry)*(x.side==='LONG'?1:-1)-x.quantity*mark*LIMITS.feeBps/10000;
 },0);
 function valuation(){const u=unrealized(),eq=db.balanceUsd+u,gross=currentGross();
  return {unrealizedUsd:round(u),equityUsd:round(eq),usedMarginUsd:round(used()),reservedMarginUsd:round(reserved()),availableMarginUsd:round(eq-used()-reserved()),
   grossNotionalUsd:round(gross),maintenanceMarginUsd:round(gross*LIMITS.assumedMaintenanceRate),liquidationBufferUsd:round(gross*LIMITS.liquidationFeeBps/10000)};
 }
 function summary(){check();const v=valuation();return {mode:'DERIVATIVES_REFERENCED_PAPER',account:'SEPARATE from v7.0.3 spot account',enabled:db.enabled,riskHalt:db.riskHalt,
  balanceUsd:round(db.balanceUsd,2),paperEquityUsd:round(v.equityUsd,2),unrealizedUsd:v.unrealizedUsd,startingUsd:db.seedUsd,
  ...v,positions:structuredClone(pos()),orders:structuredClone(db.orders.slice(-100).reverse()),events:structuredClone(db.events.slice(-100).reverse()),
  observations:structuredClone(db.observations),limits:LIMITS,lastHash:db.events.at(-1)?.hash||'GENESIS',
  outcomeStatus:db.riskHalt?'EXECUTION_OUTCOME_UNCERTAIN':'PAPER_ESTIMATES_NOT_EXCHANGE_VERIFIED',
  indicativeHourlyFundingSensitivityUsd:round(fundingSensitivity(),4),
  fundingStatus:'UNSETTLED: observed indicative rates are not proof of actual settlement; realized P&L excludes unknown venue funding',
  warnings:['This is a NEW, SEPARATE $100k fictional derivatives-referenced account. Previous spot paper ledger remains unchanged.',
   'Order fills are simulated using a public order-book snapshot; actual queue depth, latency, exchange fills, and liquidity are not confirmed.',
   '0.5% maintenance and 10bp trade fee / 5bp slippage are modelling assumptions, not verified venue-specific tiered charges.',
   'Order book timestamps exist; per-asset mark context supplies no explicit exchange mark timestamp. Funding settlement is NOT verified.',
   'If a price-path gap creates ambiguity, execution halts and results are flagged, not reported as demonstrated profitable trades.']};}
 function control(on){if(typeof on!=='boolean')throw Error('V704_CONTROL_BOOLEAN_REQUIRED');if(on&&db.riskHalt)throw Error('V704_RISK_HALTED_UNCERTAIN_PATH');record('CONTROL',{enabled:on},()=>{db.enabled=on;});return summary();}
 function ensureRisk(a){const v=valuation();if(db.riskHalt)throw Error('V704_EXECUTION_OUTCOME_UNCERTAIN_RISK_HALT');
  if(pos().length>=LIMITS.maxPositions||pending().length>=LIMITS.maxPending)throw Error('V704_POSITION_OR_ORDER_CAP');
  if(db.positions[a.symbol]||pending().some(x=>x.symbol===a.symbol))throw Error('V704_DUPLICATE_MARKET_EXPOSURE');
  if(pos().some(x=>now()-Date.parse(db.observations[x.symbol]?.at||x.referenceAt)>LIMITS.maxBookAgeMs))throw Error('V704_EXISTING_MARK_STALE');
  if(a.notionalUsd*(a.stopPct/100+(LIMITS.feeBps+LIMITS.adverseSlippageBps)*2/10000)>v.equityUsd*LIMITS.maxRiskPctEquity/100)throw Error('V704_MAX_STOP_RISK');
  if(v.availableMarginUsd<a.notionalUsd/a.leverage+a.notionalUsd*LIMITS.feeBps/10000)throw Error('V704_INSUFFICIENT_CROSS_MARGIN');
  if(v.equityUsd-a.notionalUsd*LIMITS.feeBps/10000<=(v.grossNotionalUsd+a.notionalUsd)*(LIMITS.assumedMaintenanceRate+LIMITS.liquidationFeeBps/10000))throw Error('V704_MAINTENANCE_MARGIN_RISK');
 }
 function updateQuote(q){const old=db.observations[q.symbol];if(old&&Date.parse(q.at)<Date.parse(old.at))throw Error('V704_OUT_OF_ORDER_MARK');
  if(old&&q.at===old.at&&q.markPx!==old.price)throw Error('V704_CONFLICTING_SAME_TIMESTAMP_MARK');
  db.observations[q.symbol]={price:q.markPx,at:q.at,retrievedAt:q.retrievedAt,provider:q.provider,sourceDigest:q.sourceDigest,fundingRate:q.fundingRate,
   venueMaxLeverage:q.maxVenueLeverage,markTimestampQuality:q.markTimestampQuality,sourceType:'PERPETUAL_MARK'};
 }
 function submit(request,q,internalResearchLink=null){if(!db.enabled)throw Error('V704_PAPER_MODE_DISABLED');checkQuote(q,request.symbol,now());
  const a={...request,leverage:Number(request.leverage),notionalUsd:Number(request.notionalUsd),stopPct:Number(request.stopPct),takePct:Number(request.takePct),limitPrice:request.type==='LIMIT'?Number(request.limitPrice):null};
  validOrder(a);const found=db.orders.find(x=>x.clientOrderId===a.clientOrderId);
  if(found){
   if(found.symbol!==a.symbol||found.side!==a.side||found.type!==a.type||found.notionalUsd!==a.notionalUsd||found.leverage!==a.leverage||found.stopPct!==a.stopPct||found.takePct!==a.takePct||found.limitPrice!==a.limitPrice||((found.researchLink?.candidateId||null)!==(internalResearchLink?.candidateId||null)))throw Error('V705_CLIENT_ORDER_ID_COLLISION');
   return {duplicate:true,order:structuredClone(found),summary:summary()};
  }
  if(internalResearchLink&&db.orders.some(o=>o.researchLink?.candidateId===internalResearchLink.candidateId))throw Error('V705_ALREADY_LINKED_CANDIDATE_ORDER');
  ensureRisk(a);
  const o={id:crypto.randomUUID(),clientOrderId:a.clientOrderId,symbol:a.symbol,side:a.side,type:a.type,notionalUsd:a.notionalUsd,leverage:a.leverage,
   stopPct:a.stopPct,takePct:a.takePct,limitPrice:a.limitPrice,source:internalResearchLink?'AUTHORISED_HERMES_DERIVATIVES_PAPER':'OWNER_MANUAL',researchLink:internalResearchLink?structuredClone(internalResearchLink):null,status:'PENDING',createdAt:iso(now()),expiresAt:iso(now()+LIMITS.limitExpiryMs),
   referenceSourceDigest:q.sourceDigest,assumedExecutionModel:'BOOK_WALK_TAKER_WITH_ADVERSE_SLIPPAGE'};
  let immediate=false,exec=null;
  if(a.type==='MARKET'||(a.side==='LONG'?a.limitPrice>=q.ask:a.limitPrice<=q.bid)){
   try{exec=bookFill(q,a.side,a.notionalUsd,a.type==='LIMIT'?a.limitPrice:null);immediate=true;}catch(err){if(a.type!=='LIMIT'||!String(err.message).includes('V704_LIMIT_NOT_MARKETABLE_AT_MODELLED_PRICE'))throw err;}
  }
  record('SUBMIT',{orderId:o.id,clientOrderId:o.clientOrderId,symbol:o.symbol,type:o.type,sourceDigest:q.sourceDigest,ownerApproved:true,origin:o.source,researchLink:o.researchLink},()=>{db.orders.push(o);updateQuote(q);});
  if(immediate)fill(o.id,q,exec);
  return {order:structuredClone(db.orders.find(x=>x.id===o.id)),summary:summary()};
 }
 function fill(orderId,q,precomputed=null){checkQuote(q,q.symbol,now());const o=db.orders.find(x=>x.id===orderId);if(!o||o.status!=='PENDING')throw Error('V704_ORDER_NOT_PENDING');
  if(db.positions[o.symbol])throw Error('V704_POSITION_ALREADY_OPEN');
  const v=valuation(),otherReserved=reserved()-o.notionalUsd/o.leverage;
  if(db.riskHalt||v.equityUsd-v.usedMarginUsd-otherReserved<o.notionalUsd/o.leverage+o.notionalUsd*LIMITS.feeBps/10000)throw Error('V704_LIMIT_FINAL_MARGIN_INSUFFICIENT');
  if(v.equityUsd<=(v.grossNotionalUsd+o.notionalUsd)*(LIMITS.assumedMaintenanceRate+LIMITS.liquidationFeeBps/10000))throw Error('V704_LIMIT_FINAL_MAINTENANCE_RISK');
  const exec=precomputed||bookFill(q,o.side,o.notionalUsd,o.type==='LIMIT'?o.limitPrice:null);
  const initial=o.notionalUsd/o.leverage,fee=round(o.notionalUsd*LIMITS.feeBps/10000,6),price=exec.price,quantity=exec.quantity;
  const stop=price*(o.side==='LONG'?1-o.stopPct/100:1+o.stopPct/100),take=price*(o.side==='LONG'?1+o.takePct/100:1-o.takePct/100);
  if(!Number.isFinite(stop)||stop<=0||!Number.isFinite(take)||take<=0)throw Error('V704_INVALID_PROTECTION');
  const p={id:crypto.randomUUID(),orderId:o.id,symbol:o.symbol,side:o.side,leverage:o.leverage,notionalUsd:o.notionalUsd,initialMarginUsd:round(initial),
   entry:price,quantity,entryFeeUsd:fee,stop:round(stop,8),take:round(take,8),openedAt:iso(now()),referenceAt:q.at,lastMark:q.markPx,
   sourceDigest:q.sourceDigest,venueMaxLeverage:q.maxVenueLeverage,observationGapUncertain:false,fundingSettlementVerified:false,
   executionStatus:'SYNTHETIC_BOOK_WALK_FULL_FILL',researchLink:o.researchLink?structuredClone(o.researchLink):null};
  record('OPEN',{orderId:o.id,positionId:p.id,symbol:p.symbol,side:p.side,quantity,fill:price,feeUsd:fee,leverage:p.leverage,initialMarginUsd:p.initialMarginUsd,
   referenceSourceDigest:q.sourceDigest,referenceBookVwap:exec.referenceBookVwap,slippageModelBps:exec.adverseSlippageBps,
   executionBookEvidence:bookEvidence(q),syntheticFillNotVenueConfirmed:true,origin:o.source,researchLink:o.researchLink},()=>{
    db.balanceUsd=round(db.balanceUsd-fee);o.status='FILLED';o.positionId=p.id;o.filledAt=iso(now());o.fillPrice=price;db.positions[p.symbol]=p;updateQuote(q);
   });
  return p;
 }
 function close(symbol,q,{reason='OWNER_CLOSE',acknowledgeUncertainty=false,quantity=null,managementLink=null}={}){checkQuote(q,symbol,now());check();const p=db.positions[symbol];if(!p)throw Error('V704_NO_OPEN_POSITION');
  if(!db.enabled&&reason==='OWNER_CLOSE'&&!acknowledgeUncertainty)throw Error('V704_PAPER_MODE_DISABLED');
  const uncertain=db.riskHalt||p.observationGapUncertain;
  if(uncertain&&!acknowledgeUncertainty)throw Error('V704_UNCERTAIN_OUTCOME_REQUIRES_EXPLICIT_UNVERIFIED_CLOSE');
  const size=quantity===null?p.quantity:quantity;if(!finite(size)||size<=0||size>p.quantity+1e-10)throw Error('V709_REDUCTION_QUANTITY_INVALID');
  const reducing=size<p.quantity-1e-10;if(reducing&&!managementLink?.actionId)throw Error('V709_PARTIAL_REDUCTION_REQUIRES_AUTHORISED_MANAGEMENT');
  const originalQuantity=p.quantity,ratio=size/originalQuantity;
  const side=p.side==='LONG'?'SHORT':'LONG';const ex=bookFill(q,side,size*q.markPx);
  const fillPx=ex.price,gross=size*(fillPx-p.entry)*(p.side==='LONG'?1:-1);
  const fee=size*fillPx*LIMITS.feeBps/10000,liqFee=reason==='CROSS_LIQUIDATION'?size*fillPx*LIMITS.liquidationFeeBps/10000:0;
  const net=round(gross-fee-liqFee),entryFee=p.entryFeeUsd*ratio,margin=p.initialMarginUsd*ratio;
  const out={positionId:p.id,orderId:p.orderId,symbol,side:p.side,reason,quantity:size,remainingQuantity:reducing?round(originalQuantity-size,12):0,partial:reducing,fill:fillPx,
   grossUsd:round(gross),exitFeeUsd:round(fee),liquidationFeeUsd:round(liqFee),borrowUsd:0,netUsd:net,
   entryFeeUsd:round(entryFee),roundTripNetUsd:round(net-entryFee),marginReleasedUsd:round(margin),leverage:p.leverage,quoteTime:q.at,
   sourceDigest:q.sourceDigest,executionBookEvidence:bookEvidence(q),syntheticFillNotVenueConfirmed:true,observationGapUncertain:uncertain,
   fundingSettlementVerified:false,unverifiedFundingCostNotDeducted:true,performanceStatus:uncertain?'EXECUTION_OUTCOME_UNCERTAIN':'PROVISIONAL_FUNDING_UNSETTLED',
   modelAssumedMaintenanceRate:LIMITS.assumedMaintenanceRate,modelFeeBps:LIMITS.feeBps,researchLink:p.researchLink||null,managementLink:managementLink?structuredClone(managementLink):null};
  record(reducing?'REDUCE':'CLOSE',out,()=>{db.balanceUsd=round(db.balanceUsd+net);if(reducing){p.quantity=round(originalQuantity-size,12);p.notionalUsd=round(p.notionalUsd*(1-ratio));p.initialMarginUsd=round(p.initialMarginUsd-margin);p.entryFeeUsd=round(p.entryFeeUsd-entryFee);}else delete db.positions[symbol];updateQuote(q);if(!pos().length&&db.riskHalt){db.riskHalt=false;db.enabled=false;}});
  return out;
 }
 function cancel(id){if(!db.enabled&&!db.riskHalt)throw Error('V704_PAPER_MODE_DISABLED');const o=db.orders.find(x=>x.id===id&&x.status==='PENDING');if(!o)throw Error('V704_PENDING_ORDER_NOT_FOUND');
  record('CANCEL',{orderId:id},()=>{o.status='CANCELLED';o.cancelledAt=iso(now());});return summary();}
 async function observe(fetchQuote){check();if(!db.enabled)return summary();
  for(const symbol of new Set([...Object.keys(db.positions),...pending().map(x=>x.symbol)])){
   let q;try{q=await fetchQuote(symbol);checkQuote(q,symbol,now());}catch(err){
    const p=db.positions[symbol],old=db.observations[symbol];
    if(p&&old&&now()-Date.parse(old.at)>LIMITS.maxObservationGapMs&&!db.riskHalt){
     record('EXECUTION_OUTCOME_UNCERTAIN',{symbol,positionId:p.id,reason:'PROVIDER_UNAVAILABLE_BEYOND_RISK_WINDOW',lastObservation:old.at,error:String(err.message).slice(0,120)},()=>{db.riskHalt=true;db.enabled=false;p.observationGapUncertain=true;});
    }else if(db.events.at(-1)?.kind!=='MARKET_DATA_FAILURE'||now()-Date.parse(db.events.at(-1).at)>60000)
     record('MARKET_DATA_FAILURE',{symbol,error:String(err.message).slice(0,120)});
    continue;
   }
   const prev=db.observations[symbol],gap=prev?Date.parse(q.at)-Date.parse(prev.at):0;
   if(gap<0){record('OUT_OF_ORDER_REJECTED',{symbol,quoteTime:q.at});continue;}
   // A gap is not evidence that a stop/target or liquidation was avoided.
   if(db.positions[symbol]&&gap>LIMITS.maxObservationGapMs){const p=db.positions[symbol];record('EXECUTION_OUTCOME_UNCERTAIN',{symbol,positionId:p.id,gapMs:gap,oldObservation:prev?.at,newObservation:q.at,
       reason:'UNOBSERVED_PRICE_PATH_COULD_CHANGE_STOP_OR_LIQUIDATION_OUTCOME'},()=>{p.observationGapUncertain=true;db.riskHalt=true;db.enabled=false;updateQuote(q);});
    continue;
   }
   if(gap>0)record('MARK_OBSERVED',{symbol,price:q.markPx,quoteTime:q.at,sourceDigest:q.sourceDigest},()=>{updateQuote(q);if(db.positions[symbol])db.positions[symbol].lastMark=q.markPx;});
   if(db.riskHalt)continue;
   const p=db.positions[symbol];if(p){const eq=valuation();
    if(eq.equityUsd<=eq.maintenanceMarginUsd+eq.liquidationBufferUsd){
     // Multi-market exchange liquidation order is unknowable from periodic snapshots. Freeze, never invent which position was liquidated first.
     if(pos().length>1){record('EXECUTION_OUTCOME_UNCERTAIN',{symbol,reason:'MULTI_MARKET_CROSS_LIQUIDATION_SEQUENCE_UNOBSERVED'},()=>{db.riskHalt=true;db.enabled=false;p.observationGapUncertain=true;});continue;}
     // For cross margin, require contemporaneous marks on EVERY active instrument.
     const allFresh=pos().every(x=>now()-Date.parse(db.observations[x.symbol]?.at||0)<=LIMITS.maxBookAgeMs);
     if(!allFresh){record('EXECUTION_OUTCOME_UNCERTAIN',{symbol,reason:'CROSS_POOL_MARK_NOT_SYNCHRONIZED'},()=>{db.riskHalt=true;db.enabled=false;p.observationGapUncertain=true;});continue;}
     // Never fake unobserved intrabar first touch. Only latest observed threshold can trigger a hypothetical liquidation.
     try{close(symbol,q,{reason:'CROSS_LIQUIDATION'});}catch(err){record('EXECUTION_OUTCOME_UNCERTAIN',{symbol,reason:'LIQUIDATION_FICTIONAL_BOOK_INSUFFICIENT',detail:String(err.message)},()=>{db.riskHalt=true;db.enabled=false;p.observationGapUncertain=true;});}
     continue;
    }
    const stopHit=p.side==='LONG'?q.markPx<=p.stop:q.markPx>=p.stop;
    const takeHit=p.side==='LONG'?q.markPx>=p.take:q.markPx<=p.take;
    if(stopHit||takeHit){try{close(symbol,q,{reason:stopHit?'OBSERVED_STOP_PAPER':'OBSERVED_TAKE_PAPER'});}catch(err){record('EXECUTION_OUTCOME_UNCERTAIN',{symbol,reason:'TRIGGER_FILL_CANNOT_BE_SUPPORTED',detail:String(err.message)},()=>{db.riskHalt=true;db.enabled=false;p.observationGapUncertain=true;});}}
   }
   for(const o of pending().filter(x=>x.symbol===symbol)){
    if(now()>=Date.parse(o.expiresAt)){record('EXPIRE',{orderId:o.id},()=>{o.status='EXPIRED';});continue;}
    // Only crossable/taker limits can fill using an observed book snapshot. Passive queue position never invented.
    const crosses=o.side==='LONG'?o.limitPrice>=q.ask:o.limitPrice<=q.bid;
    if(crosses&&!db.positions[symbol]){try{fill(o.id,q);}catch(err){record('LIMIT_FILL_UNVERIFIED',{orderId:o.id,reason:String(err.message).slice(0,140)});}}
   }
  }
  return summary();
 }
 function audit(){const x=summary();const canonical={events:structuredClone(db.events),orders:structuredClone(db.orders),positions:structuredClone(pos()),balanceSeedUsd:db.seedUsd,
  balanceUsd:db.balanceUsd,unrealizedUsd:x.unrealizedUsd,paperEquityUsd:x.equityUsd,usedMarginUsd:x.usedMarginUsd};
  const r=ledger.reconcile(canonical),perf=ledger.performance({...canonical,openNotionalUsd:x.grossNotionalUsd});
  // Audit also replays public-book fill arithmetic from immutable event evidence (not a real venue fill).
  const replayErrors=[];
  const orders=new Map(db.orders.map(o=>[o.id,o]));
  const opened=new Map(db.events.filter(e=>e.kind==='OPEN').map(e=>[e.data.positionId,e]));
  for(const e of db.events.filter(e=>['OPEN','CLOSE','REDUCE'].includes(e.kind))){
   try{
    const d=e.data,b=d.executionBookEvidence;if(!b||!b.sourceDigest)throw Error('BOOK_EVIDENCE_MISSING');
    let simulated;if(e.kind==='OPEN'){const o=orders.get(d.orderId);if(!o)throw Error('ORDER_MISSING');simulated=bookFill(b,o.side,o.notionalUsd,o.type==='LIMIT'?o.limitPrice:null);}
    else {const op=opened.get(d.positionId);if(!op)throw Error('OPEN_EVIDENCE_MISSING');simulated=bookFill(b,d.side==='LONG'?'SHORT':'LONG',d.quantity*b.markPx);}
    if(Math.abs(simulated.price-d.fill)>0.000001)throw Error('REPLAY_PRICE_MISMATCH');
   }catch(err){replayErrors.push(e.id+':'+err.message);}
  }
  if(replayErrors.length){r.status='BLOCKED';r.errors=[...r.errors,...replayErrors.map(x=>'V704_FILL_REPLAY:'+x)];}
  r.fillEventsReplayed=db.events.filter(e=>['OPEN','CLOSE','REDUCE'].includes(e.kind)).length;
  r.executionModel='SYNTHETIC_ORDER_BOOK_WALK_REPLAY; exchange fill NOT confirmed';
  const closes=db.events.filter(e=>e.kind==='CLOSE'||e.kind==='REDUCE').map(e=>e.data);
  return {reconciliation:r,performance:{
    provisionalHypotheticalPerformance:perf,
    uncertainCloses:closes.filter(e=>e.observationGapUncertain).length,
    provisionalCloses:closes.filter(e=>!e.fundingSettlementVerified).length,
    verifiedWinRatePct:null,verifiedNetPnlUsd:null,exchangeVerifiedClosedTrades:0,
    headline:'PROVISIONAL PAPER ONLY: unclear paths excluded from any verified win-rate / net-PnL claim; funding settlements unverified'},
    stateHash:db.events.at(-1)?.stateDigest||digest()};
 }
 function researchOrders(candidateId){
  check();if(!/^v705-[a-f0-9]{24}$/.test(candidateId||''))throw Error('V705_CANDIDATE_ID_INVALID');
  return structuredClone(db.orders.filter(o=>o.researchLink?.candidateId===candidateId));
 }
 function researchEvents(candidateId){
  check();if(!/^v705-[a-f0-9]{24}$/.test(candidateId||''))throw Error('V705_CANDIDATE_ID_INVALID');
  const orderIds=new Set(db.orders.filter(o=>o.researchLink?.candidateId===candidateId).map(o=>o.id));
  return structuredClone(db.events.filter(e=>e.data?.researchLink?.candidateId===candidateId||orderIds.has(e.data?.orderId)));
 }
 function submitReviewed(r,q,link){
  const ceoDirect=Boolean(link?.ceoOrderReceiptId&&link?.executorRole==='ORDER_TRANSMISSION_ONLY_NO_MODEL_VOTE');
  const approvalsValid=ceoDirect?(!link.meridianReceiptId&&!link.circuitReceiptId):(link?.meridianReceiptId&&link?.circuitReceiptId);
  if(!link||!/^v705-[a-f0-9]{24}$/.test(link.candidateId||'')||!link.meetingId||!link.ceoReceiptId||!approvalsValid||!link.ownerAuthorizationId||link.paperAccount!=='MODE_B_DERIVATIVES')throw Error('V705_VERIFIED_INTERNAL_PAPER_PROVENANCE_REQUIRED');
  if(!r.clientOrderId||r.clientOrderId!=='v705-'+crypto.createHash('sha256').update(link.candidateId).digest('hex').slice(0,32))throw Error('V705_DETERMINISTIC_CLIENT_ORDER_ID_REQUIRED');
  return submit(r,q,Object.freeze({...link}));
 }
 return {summary,control,submit,submitReviewed,researchOrders,researchEvents,close,cancel,observe,audit,verify,bookFill:(q,side,notional,limit)=>bookFill(q,side,notional,limit),
  getOrder:id=>structuredClone(db.orders.find(o=>o.id===id)||null)};
}
module.exports={create,checkQuote,bookFill,LIMITS,validOrder};
