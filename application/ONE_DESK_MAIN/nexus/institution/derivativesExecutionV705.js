'use strict';
/** Directive 007 — strictly local, fictional institutional execution bridge.
 * NOT a broker, exchange or autonomous trading API. Paid Hermes turns require
 * explicit Owner approvals; uncertain calls are NEVER automatically retried.
 * Completed Hermes messages are app-observed receipts, not provider signatures.
 */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {write}=require('../persistJSON');
const {checkQuote,LIMITS}=require('../derivativesPaperV704');
const {sym}=require('../derivativesMarketV704');
const DEFAULT=path.join(__dirname,'..','data','v705-institutional-execution','lifecycle.json');
const sha=x=>crypto.createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const clone=x=>structuredClone(x);
const trim=x=>String(x||'').trim();
const stamp=clock=>new Date(typeof clock==='function'?clock():clock).toISOString();
function jsonObject(text){
 const s=trim(text).replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
 if(!s.startsWith('{')||!s.endsWith('}'))throw Error('V705_STRICT_MODEL_JSON_REQUIRED');
 let value;try{value=JSON.parse(s);}catch{throw Error('V705_MODEL_JSON_INVALID');}
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('V705_MODEL_JSON_OBJECT_REQUIRED');return value;
}
function verifyCommittee(committee,id){
 const row=committee.get(id);
 if(!row||row.status!=='complete'||!row.digest||!row.evidence?.digest||!row.evidence.observations?.some(x=>x.status==='VERIFIED'))throw Error('V705_AUTHENTIC_COMPLETED_RESEARCH_REQUIRED');
 if(row.decision?.tradeApproved!==false||!['LONG','SHORT'].includes(row.decision?.direction))throw Error('V705_CEO_RESEARCH_DIRECTION_MISSING');
 if(!Array.isArray(row.participants)||row.participants.length!==8||row.participants.at(-2)!=='Rachel'||row.participants.at(-1)!=='Dimon')throw Error('V705_COMMITTEE_ROSTER_ORDER_INVALID');
 const phases=['opening','challenge','response','final'],seenMessageIds=new Set();
 for(const phase of phases){
  const turns=row.rounds?.[phase];
  if(!Array.isArray(turns)||turns.length!==8)throw Error('V705_FULL_32_TURN_HERMES_COMMITTEE_REQUIRED');
  for(let i=0;i<8;i++){
   const t=turns[i];if(t.agent!==row.participants[i]||t.status!=='complete'||!t.messageId||!t.text||sha(t.text)!==t.replySha256||seenMessageIds.has(t.messageId))throw Error('V705_INCOMPLETE_OR_DUPLICATE_HERMES_TURN');
   seenMessageIds.add(t.messageId);
   if(['opening','final'].includes(phase)&&(!t.ballot||!['LONG','SHORT'].includes(t.ballot.direction)||!Number.isInteger(t.ballot.confidence)||t.ballot.confidence<0||t.ballot.confidence>100))throw Error('V705_DIRECTIONAL_BALLOT_INVALID');
  }
 }
 const finals=row.rounds.final;
 const cio=finals.at(-2),ceo=finals.at(-1);
 if(row.decision.ceoReceiptId!==ceo.messageId||row.decision.cioReceiptId!==cio.messageId||row.decision.direction!==ceo.ballot.direction||row.decision.subjectiveConfidencePct!==ceo.ballot.confidence)throw Error('V705_CIO_CEO_INTEGRITY_INVALID');
 sym(row.agenda?.symbol);
 return {row,finals,cio,ceo};
}
function validateMeridian(obj,expectedDirection,quote){
 if(!['TRADE_PROPOSED','NO_TRADE'].includes(obj.verdict))throw Error('V705_MERIDIAN_VERDICT_INVALID');
 if(typeof obj.reason!=='string'||obj.reason.trim().length<12||obj.reason.length>2000)throw Error('V705_MERIDIAN_SUBSTANTIVE_REASON_REQUIRED');
 if(obj.verdict==='NO_TRADE')return {verdict:'NO_TRADE',reason:obj.reason};
 if(obj.side!==expectedDirection)throw Error('V705_MERIDIAN_DIRECTION_MISMATCH_NO_SILENT_REVERSAL');
 const allowed=new Set(['verdict','side','notionalUsd','leverage','stopPct','takePct','reason','evidenceRefs','riskNotes']);
 if(Object.keys(obj).some(k=>!allowed.has(k)))throw Error('V705_MERIDIAN_UNEXPECTED_FIELDS');
 if(typeof obj.notionalUsd!=='number'||!Number.isFinite(obj.notionalUsd)||obj.notionalUsd<25||obj.notionalUsd>2500)throw Error('V705_AGENT_NOTIONAL_25_TO_2500');
 if(!Number.isInteger(obj.leverage)||obj.leverage<1||obj.leverage>5|| (Number.isInteger(quote.maxVenueLeverage)&&obj.leverage>quote.maxVenueLeverage))throw Error('V705_AGENT_LEVERAGE_MAX_5_AND_VENUE_COMPATIBLE');
 if(typeof obj.stopPct!=='number'||obj.stopPct<0.2||obj.stopPct>5||!Number.isFinite(obj.stopPct))throw Error('V705_STOP_DISTANCE_INVALID');
 if(typeof obj.takePct!=='number'||obj.takePct<0.2||obj.takePct>15||!Number.isFinite(obj.takePct))throw Error('V705_TARGET_DISTANCE_INVALID');
 if(!Array.isArray(obj.evidenceRefs)||!obj.evidenceRefs.length||obj.evidenceRefs.length>12||obj.evidenceRefs.some(x=>typeof x!=='string'||x.length>140))throw Error('V705_EVIDENCE_REFERENCES_REQUIRED');
 return {verdict:obj.verdict,side:obj.side,notionalUsd:obj.notionalUsd,leverage:obj.leverage,stopPct:obj.stopPct,takePct:obj.takePct,reason:obj.reason,evidenceRefs:obj.evidenceRefs};
}
function validateCircuit(obj){
 if(!['APPROVE','BLOCK'].includes(obj.verdict)||typeof obj.reason!=='string'||obj.reason.trim().length<12||obj.reason.length>2000)throw Error('V705_CIRCUIT_STRUCTURED_REVIEW_REQUIRED');
 if(Object.keys(obj).some(k=>!['verdict','reason','riskConcerns'].includes(k)))throw Error('V705_CIRCUIT_UNEXPECTED_FIELDS');
 return {verdict:obj.verdict,reason:obj.reason};
}
/** v8.5.2 — Dimon, as the recorded CEO, is the sole model author of board-originated paper terms.
 * Meridian and Circuit are execution-desk roles in this path: their MODEL votes are not prerequisites.
 * Existing deterministic account/market/risk validation still has absolute authority.
 */
function validateDimonOrder(obj,original,quote){
 if(!obj||!['DIRECT_ORDER','NO_TRADE'].includes(obj.verdict))throw Error('V852_DIMON_ORDER_VERDICT_INVALID');
 if(typeof obj.reason!=='string'||obj.reason.trim().length<16||obj.reason.length>2000)throw Error('V852_DIMON_RATIONALE_REQUIRED');
 if(obj.verdict==='NO_TRADE')return {verdict:'NO_TRADE',reason:obj.reason};
 if(obj.market!==original.market||obj.side!==original.direction)throw Error('V852_CEO_MARKET_OR_DIRECTION_CONFLICT_WITH_BOARD');
 if(!Number.isFinite(obj.notionalUsd)||obj.notionalUsd<25||obj.notionalUsd>2500)throw Error('V852_CEO_NOTIONAL_OUT_OF_POLICY');
 if(!Number.isInteger(obj.leverage)||obj.leverage<1||obj.leverage>5||obj.leverage>quote.maxVenueLeverage)throw Error('V852_CEO_LEVERAGE_OUT_OF_POLICY');
 if(!Number.isFinite(obj.stopPct)||obj.stopPct<0.2||obj.stopPct>5||!Number.isFinite(obj.takePct)||obj.takePct<0.2||obj.takePct>15)throw Error('V852_CEO_STOP_TAKE_OUT_OF_POLICY');
 if(!Array.isArray(obj.evidenceRefs)||!obj.evidenceRefs.includes(quote.sourceDigest)||obj.evidenceRefs.some(x=>typeof x!=='string'||x.length>140))throw Error('V852_CEO_CURRENT_PERP_EVIDENCE_REQUIRED');
 const mark=quote.markPx, direction=obj.side==='LONG'?1:-1;
 return {verdict:'DIRECT_ORDER',market:obj.market,side:obj.side,notionalUsd:obj.notionalUsd,leverage:obj.leverage,stopPct:obj.stopPct,takePct:obj.takePct,reason:obj.reason,
  stopLossZoneUsd:Number((mark*(1-direction*obj.stopPct/100)).toFixed(8)),takeProfitZoneUsd:Number((mark*(1+direction*obj.takePct/100)).toFixed(8)),
  directiveReferenceMark:mark,directiveMarketAt:quote.at,evidenceRefs:[quote.sourceDigest],executionAuthority:'DIMON_CEO_ORDER_TERMS',tradeType:'FICTIONAL_DERIVATIVES_PAPER_ONLY'};
}
function verifiedTechnicals(candles,clockMs){
 if(!candles||candles.marketType!=='PERPETUAL'||!Array.isArray(candles.bars)||candles.bars.length<21||!['Hyperliquid public perpetual candles'].includes(candles.provider))return {status:'UNAVAILABLE',reason:'Validated completed perpetual OHLCV history missing'};
 const rows=candles.bars.slice().sort((a,b)=>a.time-b.time);
 const closes=rows.map(x=>x.close);if(rows.some(x=>!Number.isFinite(x.close)||x.close<=0||!Number.isFinite(x.time)||!Number.isFinite(x.volume)||x.volume<0))return {status:'UNAVAILABLE',reason:'Invalid historical OHLCV'};
 const newest=rows.at(-1),period=Number(candles.period);if(!Number.isFinite(period)||clockMs-new Date(newest.closedAt).getTime()>2*period)return {status:'STALE',reason:'Last fully closed candle is old'};
 const sma20=closes.slice(-20).reduce((a,b)=>a+b,0)/20;let ema=closes[0];const alpha=2/21;for(let i=1;i<closes.length;i++)ema=alpha*closes[i]+(1-alpha)*ema;
 let gain=0,loss=0;for(let i=closes.length-14;i<closes.length;i++){const d=closes[i]-closes[i-1];if(d>0)gain+=d;else loss-=d;}
 const rsi14=loss===0?100:100-100/(1+gain/loss);
 const logReturns=[];for(let i=Math.max(1,closes.length-20);i<closes.length;i++)logReturns.push(Math.log(closes[i]/closes[i-1]));const mean=logReturns.reduce((a,b)=>a+b,0)/logReturns.length;
 const realizedPerBarPct=100*Math.sqrt(logReturns.reduce((a,b)=>a+(b-mean)**2,0)/logReturns.length);
 return {status:'DERIVED_FROM_OBSERVED_CLOSED_CANDLES',provider:candles.provider,interval:candles.interval,completedBars:rows.length,
  asOf:newest.closedAt,sourceDigest:sha({provider:candles.provider,interval:candles.interval,rows}),
  sma20:Number(sma20.toFixed(6)),ema20:Number(ema.toFixed(6)),rsi14:Number(rsi14.toFixed(3)),realizedVolatilityPerBarPct:Number(realizedPerBarPct.toFixed(4)),
  limitations:'Derived from completed returns, not predictive certainty or intrabar tick coverage'};
}
function deterministicRisk(paper,quote,plan,clockMs){
 checkQuote(quote,quote.symbol,clockMs);
 if(quote.marketType!=='PERPETUAL'||quote.provider!=='Hyperliquid public perpetuals')throw Error('V705_PERPETUAL_PROVIDER_REQUIRED');
 if(!Number.isInteger(quote.maxVenueLeverage)||quote.maxVenueLeverage<plan.leverage||!Number.isInteger(quote.sizeDecimals))throw Error('V705_CONTRACT_SPEC_UNVERIFIED');
 if(quote.venueMarginTierVerified!==false)throw Error('V705_UNRECOGNISED_MARGIN_TIER_MODEL');
 const s=paper.summary(),audit=paper.audit();
 if(!s.enabled||s.riskHalt||audit.reconciliation.status!=='RECONCILED')throw Error('V705_PAPER_ACCOUNT_DISABLED_OR_NOT_RECONCILED');
 if(s.positions.some(x=>x.symbol===quote.symbol)||s.orders.some(x=>x.symbol===quote.symbol&&x.status==='PENDING'))throw Error('V705_EXISTING_EXPOSURE_SAME_MARKET');
 if(s.positions.length>=LIMITS.maxPositions)throw Error('V705_MAX_POSITIONS');
 const required=plan.notionalUsd/plan.leverage+plan.notionalUsd*LIMITS.feeBps/10000;
 if(s.availableMarginUsd<required)throw Error('V705_INSUFFICIENT_CROSS_MARGIN');
 if(plan.notionalUsd*(plan.stopPct/100+(LIMITS.feeBps+LIMITS.adverseSlippageBps)*2/10000)>s.equityUsd*LIMITS.maxRiskPctEquity/100)throw Error('V705_RISK_BUDGET_EXCEEDED');
 const book=paper.bookFill(quote,plan.side,plan.notionalUsd);
 if(!book||book.executionStatus!=='SYNTHETIC_BOOK_WALK_FULL_FILL')throw Error('V705_NO_SUPPORTED_SYNTHETIC_FILL');
 return {status:'PASS',checkedAt:stamp(clockMs),sourceDigest:quote.sourceDigest,accountStateHash:audit.stateHash,
  model:'SYNTHETIC_BOOK_WALK_NOT_REAL_EXCHANGE',price:book.price,modelMarginUsd:plan.notionalUsd/plan.leverage,
  quoteAt:quote.at,provisionalFunding:true,venueTierEquivalent:false};
}
function create({committee,perpMarket,perpPaper,legacyBridge=null,spotPaper=null,file=DEFAULT,now=Date.now,respond=null,ready=null}={}){
 if(!committee||!perpMarket||!perpPaper)throw Error('V705_BRIDGE_REQUIRES_COMMITTEE_AND_PERP_SERVICES');
 fs.mkdirSync(path.dirname(file),{recursive:true});
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{schema:1,createdAt:stamp(now),candidates:[],events:[]};
 if(db.schema!==1||!Array.isArray(db.candidates)||!Array.isArray(db.events))throw Error('V705_EXECUTION_JOURNAL_SCHEMA_INVALID');
 let failure=null,active=null,drainPromise=null,probe=null;
 function check(checkStatuses=true){if(failure)throw Error('V705_PERSISTENCE_BLOCKED:'+failure);
  let prev='GENESIS';for(const e of db.events){if(e.prev!==prev||e.hash!==sha({id:e.id,at:e.at,kind:e.kind,prev:e.prev,data:e.data,stateDigest:e.stateDigest}))throw Error('V705_LIFECYCLE_EVENT_CHAIN_CORRUPT');prev=e.hash;}
  if(checkStatuses&&db.events.length&&db.events.at(-1).stateDigest!==sha(db.candidates))throw Error('V705_LIFECYCLE_STATE_TAMPERED');
  for(const c of db.candidates){if(c.digest!==sha(c.original))throw Error('V705_CANDIDATE_ORIGINAL_CORRUPT');const related=db.events.filter(e=>e.data?.candidateId===c.original.id&&e.data?.nextStatus);const last=related.at(-1);if(checkStatuses&&last&&last.data.nextStatus!==c.status)throw Error('V705_CANDIDATE_STATUS_MISMATCH');}
  return prev;}
 function persist(){try{write(file,db);}catch(e){failure=e.message;throw Error('V705_PERSISTENCE_FAILURE:' +e.message);}}
 function event(kind,data){const prev=check(false),e={id:crypto.randomUUID(),at:stamp(now),kind,prev,data:clone(data)};e.stateDigest=sha(db.candidates);e.hash=sha({id:e.id,at:e.at,kind:e.kind,prev:e.prev,data:e.data,stateDigest:e.stateDigest});db.events.push(e);persist();return e;}
 function change(c,status,details={}){c.status=status;c.updatedAt=stamp(now);event('CANDIDATE_'+status,{candidateId:c.original.id,nextStatus:status,...details});}
 try{check();for(const c of db.candidates)if(['RUNNING','CEO_RUNNING'].includes(c.status))change(c,'NEEDS_REVIEW',{reason:'App restarted during possible paid Hermes request; inspect receipts, never auto-resend',unknownProviderBilling:true});}catch(e){failure=e.message;}
 const find=id=>db.candidates.find(x=>x.original.id===id);
 let researchContextProvider=null;
 function candidateList(){check();return db.candidates.slice().reverse().map(c=>({id:c.original.id,meetingId:c.original.meetingId,market:c.original.market,mode:c.original.mode,direction:c.original.direction,confidencePct:c.original.confidencePct,status:c.status,reviewCount:c.reviews.length,executionAuthority:c.plan?.verdict==='DIRECT_ORDER'?'DIMON_CEO':'LEGACY_REVIEW',orderTerms:c.plan?.verdict==='DIRECT_ORDER'?{market:c.plan.market,side:c.plan.side,notionalUsd:c.plan.notionalUsd,leverage:c.plan.leverage,stopPct:c.plan.stopPct,takePct:c.plan.takePct,stopLossZoneUsd:c.plan.stopLossZoneUsd,takeProfitZoneUsd:c.plan.takeProfitZoneUsd,ceoOrderReceiptId:c.reviews.find(r=>r.agent==='Dimon')?.receipt?.id||null}:null,orderId:c.orderId||null,error:c.error||null,createdAt:c.original.createdAt}));}
 const snapshot=quote=>({symbol:quote.symbol,marketType:quote.marketType,provider:quote.provider,instrument:quote.instrument,
  markPx:quote.markPx,indexPx:quote.indexPx,bid:quote.bid,ask:quote.ask,sizeDecimals:quote.sizeDecimals,maxVenueLeverage:quote.maxVenueLeverage,
  at:quote.at,retrievedAt:quote.retrievedAt,
  sourceDigest:quote.sourceDigest,markTimestampQuality:quote.markTimestampQuality,venueMarginTierVerified:quote.venueMarginTierVerified,
  fundingSettlementVerified:quote.venueFundingSettlementVerified});
 async function propose({meetingId,mode,approval}={}){
  check();if(mode!=='MODE_A_SPOT'&&mode!=='MODE_B_DERIVATIVES')throw Error('V705_EXPLICIT_ACCOUNT_MODE_REQUIRED');
  if(approval!=='CREATE V705 RESEARCH CANDIDATE')throw Error('V705_EXPLICIT_OWNER_CANDIDATE_APPROVAL_REQUIRED');
  if(mode==='MODE_A_SPOT'){
   if(!legacyBridge)throw Error('V705_LEGACY_BRIDGE_UNAVAILABLE');
   const value=legacyBridge.propose({meetingId,approval:'CREATE V703 RESEARCH CANDIDATE'});
   return {mode:'MODE_A_SPOT',delegatedTo:'V703_LEGACY_UNMODIFIED',...value};
  }
  if(typeof meetingId!=='string'||meetingId.length>128)throw Error('V705_MEETING_ID_INVALID');
  const id='v705-'+sha(meetingId+'|MODE_B_DERIVATIVES').slice(0,24),existing=find(id);
  if(existing)return {duplicate:true,original:clone(existing.original),status:existing.status};
  const {row,finals,cio,ceo}=verifyCommittee(committee,meetingId);
  const quote=await perpMarket.quote(row.agenda.symbol,{force:true});checkQuote(quote,row.agenda.symbol,now());
  if(!Number.isInteger(quote.maxVenueLeverage)||!Number.isInteger(quote.sizeDecimals))throw Error('V705_PERP_CONTRACT_UNVERIFIED');
  const original={id,meetingId,caseId:row.originationId||row.agenda?.id||null,market:row.agenda.symbol,
   instrument:quote.instrument,mode:'MODE_B_DERIVATIVES',account:'SEPARATE_DERIVATIVES_REFERENCED_PAPER',
   provider:quote.provider,direction:ceo.ballot.direction,confidencePct:ceo.ballot.confidence,
   committeeVote:{long:row.decision.long,short:row.decision.short,agreementPct:row.decision.agreementPct},
   ceoReceiptId:ceo.messageId,cioReceiptId:cio.messageId,ceoThesis:ceo.ballot.thesis,
   ceoUncertainty:ceo.ballot.uncertainty,evidenceIds:ceo.ballot.evidenceRefs||[],evidenceDigest:row.evidence.digest,
   meetingDigest:row.digest,originalEvidenceAt:row.evidence.asOf||row.createdAt,meetingFinishedAt:row.endedAt,
   originalMarketSnapshot:clone(row.evidence.price||null),perpetualQuote:snapshot(quote),
   source:'AUTHENTIC_V70_COMMITTEE_WITH_SEPARATE_PUBLIC_PERP_REFERENCE',forecastHorizon:row.agenda.horizon,
   marketRegime:row.evidence.marketRegime||'UNKNOWN',finalBallots:finals.map(x=>({agent:x.agent,receiptId:x.messageId,direction:x.ballot.direction,confidencePct:x.ballot.confidence,replySha256:x.replySha256})),
   createdAt:stamp(now),reviewAuthority:'NONE_UNTIL_OWNER_PAID_APPROVAL',paperAuthority:'NONE_UNTIL_OWNER_SEPARATE_APPROVAL',tradeApproved:false};
  const c={original,digest:sha(original),status:'READY',reviews:[],authorizations:[],error:null,orderId:null,createdAt:stamp(now)};
  db.candidates.push(c);event('CREATED',{candidateId:id,nextStatus:'READY',meetingId,mode,sourceDigest:quote.sourceDigest});
  return {original:clone(original),status:c.status,duplicate:false};
 }
 function paidReady(){if(ready)return Boolean(ready());return process.env.LUNA_HERMES_PROBE==='1'&&require('../hermesGatewayProbe').hasAttachConfig();}
 async function realTurn(name,prompt,id){
  const exec=respond||require('../hermesMessaging').converse;let result=null;
  await exec(name,prompt,[],evt=>{if(evt?.type==='done'&&evt.message?.status==='complete'&&trim(evt.message?.content)){
   result={agent:name,text:evt.message.content,receipt:{id:evt.message.id||null,at:evt.message.at||stamp(now),modelEvidence:evt.message.modelEvidence||null,source:'OBSERVED_HERMES_COMPLETED_EVENT',testFixture:!!respond}};
  }},{safeResearchOnly:true,storageDirectory:path.join(path.dirname(file),'agent-sessions',id),
    // The source-validated perpetual quote and evidence identifiers are already embedded in prompt.
    liveEvidence:{required:false,status:'not-needed',at:stamp(now),items:[]}});
  if(!result?.receipt?.id||!result.text)throw Error('V705_NO_COMPLETE_HERMES_MODEL_RECEIPT');
  result.replySha256=sha(result.text);return result;
 }
 function verifyFresh(c){const {row}=verifyCommittee(committee,c.original.meetingId);
  if(row.digest!==c.original.meetingDigest)throw Error('V705_SOURCE_MEETING_CHANGED');
  const t=Date.parse(c.original.meetingFinishedAt);if(!Number.isFinite(t)||now()-t>15*60000||t>now()+5000)throw Error('V705_RESEARCH_EXPIRED_START_NEW_MEETING');
  return row;
 }
 function inspectEvidence(c,quote,references){const allowed=new Set([c.original.evidenceDigest,quote.sourceDigest,...c.original.evidenceIds]);
  if(references.some(x=>!allowed.has(x)))throw Error('V705_UNSUPPORTED_MODEL_EVIDENCE_REFERENCE');
  if(!references.includes(quote.sourceDigest))throw Error('V705_CURRENT_PERP_MARKET_EVIDENCE_CITATION_REQUIRED');}
 async function perform(c,authId){const id=c.original.id;
  try{
   const q=await perpMarket.quote(c.original.market,{force:true});checkQuote(q,c.original.market,now());verifyFresh(c);
   if(c.status!=='RUNNING')throw Error('V705_CANDIDATE_NO_LONGER_RUNNING');
   const audit=perpPaper.audit();if(audit.reconciliation.status!=='RECONCILED')throw Error('V705_LEDGER_RECONCILIATION_FAILED');
   const account=perpPaper.summary();if(!account.enabled||account.riskHalt)throw Error('V705_DERIVATIVES_ACCOUNT_NOT_READY');
   let technicals={status:'UNAVAILABLE',reason:'Candle service inaccessible'};
   if(typeof perpMarket.candles==='function')try{technicals=verifiedTechnicals(await perpMarket.candles(c.original.market,'5m'),now());}catch(e){technicals={status:'UNAVAILABLE',reason:String(e.message||e).slice(0,120)};}
   let institutionalContext='';
   if(researchContextProvider){
    const packet=researchContextProvider(c.original.meetingId,c.original.mode,'TRADING_CANDIDATE_PACKET','Meridian & Circuit');
    if(packet)institutionalContext=' V8.2 linked research evidence: '+JSON.stringify({packetId:packet.packetId,sourceRefs:packet.sourceRefs,dissent:packet.dissent,missingEvidence:packet.missingEvidence,selectedEvidence:packet.selectedEvidence.slice(0,5)}).slice(0,1700)+'; inherited evidence is context, NOT a proved fill or alpha.';
   }
   const common=`Fictional derivatives-referenced paper only. Market ${c.original.market}-USD-PERP; provider ${q.provider}; observed mark ${q.markPx}; best bid ${q.bid}; ask ${q.ask}; timestamp ${q.at}; sourceDigest ${q.sourceDigest}. Observed indicative funding ${q.fundingRate}; open interest ${q.openInterestBase}; venue max leverage ${q.maxVenueLeverage}; actual margin tiers, funding settlement and exchange fills NOT verified. Verified/derived technical indicator status and values: ${JSON.stringify(technicals)}. Committee ${c.original.meetingId} ${c.original.direction} at ${c.original.confidencePct}% subjective conviction; not a calibrated probability. Research evidence ${c.original.evidenceDigest}; CEO thesis: ${trim(c.original.ceoThesis).slice(0,950)}. Account equity ${account.equityUsd} USD, available margin ${account.availableMarginUsd} USD. Evidence is a snapshot and may become stale. These facts MUST NOT be treated as proof of alpha or execution.${institutionalContext}`;
   event('HERMES_DISPATCH',{candidateId:id,agent:'Meridian',authorizationId:authId,stage:'MERIDIAN',mayIncurCost:true});
   const mr=await realTurn('Meridian',`You are Meridian, institutional quant trading advisor. Independently assess this actual recorded committee thesis; you may reject. ${common} Output ONLY JSON {"verdict":"TRADE_PROPOSED" or "NO_TRADE","side":"LONG" or "SHORT" (for proposals),"notionalUsd":number,"leverage":integer 1..5,"stopPct":number 0.2..5,"takePct":number 0.2..15,"reason":"specific limitations and falsifiable thesis of at least 12 chars","evidenceRefs":["${q.sourceDigest}"]}. Notional 25..2500 USD. Only cite provided source identifiers. If opposing original direction, choose NO_TRADE and explain. Never place an order.`,id);
   c.reviews.push(mr);event('HERMES_RECEIPT_SAVED',{candidateId:id,agent:'Meridian',receiptId:mr.receipt.id,replySha256:mr.replySha256});
   const mp=validateMeridian(jsonObject(mr.text),c.original.direction,q);
   if(mp.verdict==='NO_TRADE'){c.plan=null;change(c,'NO_TRADE',{reason:mp.reason,reviewReceiptId:mr.receipt.id});return;}
   inspectEvidence(c,q,mp.evidenceRefs);c.plan=mp;event('MERIDIAN_PLAN_VALIDATED',{candidateId:id,planDigest:sha(mp),receiptId:mr.receipt.id});
   const aq=await perpMarket.quote(c.original.market,{force:true});checkQuote(aq,c.original.market,now());deterministicRisk(perpPaper,aq,mp,now());
   const updated=perpPaper.summary();
   event('HERMES_DISPATCH',{candidateId:id,agent:'Circuit',authorizationId:authId,stage:'CIRCUIT',mayIncurCost:true});
   const cr=await realTurn('Circuit',`You are Circuit, independent perpetual-paper risk reviewer. ${common} Meridian proposes ${JSON.stringify(mp)}. Updated account equity ${updated.equityUsd}, used margin ${updated.usedMarginUsd}, gross notional ${updated.grossNotionalUsd}. Challenge liquidity, concentration, cross margin, stop exposure, mark timestamp uncertainty, provisional funding and available depth. You MUST decide only APPROVE or BLOCK, cannot change trade terms. Output ONLY JSON {"verdict":"APPROVE" or "BLOCK","reason":"substantive explanation at least 12 characters"}. No brokerage orders.`,id);
   c.reviews.push(cr);event('HERMES_RECEIPT_SAVED',{candidateId:id,agent:'Circuit',receiptId:cr.receipt.id,replySha256:cr.replySha256});
   const review=validateCircuit(jsonObject(cr.text));c.circuit=review;
   if(review.verdict==='BLOCK'){change(c,'BLOCKED',{reason:review.reason,reviewReceiptId:cr.receipt.id});return;}
   const latest=await perpMarket.quote(c.original.market,{force:true});deterministicRisk(perpPaper,latest,mp,now());
   c.riskReviewAt=stamp(now);change(c,'RISK_APPROVED',{meridianReceiptId:mr.receipt.id,circuitReceiptId:cr.receipt.id,requiresSeparateOwnerPaperApproval:true});
  }catch(e){c.error=String(e.message||e).slice(0,320);change(c,'NEEDS_REVIEW',{reason:c.error,uncertainPaidCost:true,noAutomaticRetry:true});}
  finally{active=null;}
 }
 function review(id,{approval,mode}={}){
  check();if(active)throw Error('V705_PAID_REVIEW_ALREADY_RUNNING');const c=find(id);if(!c)throw Error('V705_CANDIDATE_NOT_FOUND');
  if(mode!=='MODE_B_DERIVATIVES'||mode!==c.original.mode)throw Error('V705_EXPLICIT_ACCOUNT_SELECTION_MISMATCH');
  if(c.status!=='READY')throw Error('V705_REVIEW_NOT_ELIGIBLE_'+c.status);
  if(approval!=='AUTHORISE V705 TWO HERMES CALLS')throw Error('V705_OWNER_PAID_TWO_CALL_APPROVAL_REQUIRED');
  if(!paidReady())throw Error('V705_HERMES_NOT_CONFIGURED');verifyFresh(c);
  const account=perpPaper.audit();if(account.reconciliation.status!=='RECONCILED'||!perpPaper.summary().enabled)throw Error('V705_PAPER_NOT_READY');
  const authId=crypto.randomUUID();c.authorizations.push({id:authId,kind:'OWNER_TWO_HERMES_CALLS',at:stamp(now),allowance:2,paperExecution:false});
  active=id;change(c,'RUNNING',{authorizationId:authId,modelCallAllowance:2});
  // A durable RUNNING state exists before any paid dispatch. No automatic restart.
  drainPromise=new Promise(resolve=>setImmediate(()=>{Promise.resolve(perform(c,authId)).catch(e=>{failure=String(e.message||e);}).finally(resolve);}));
  return {accepted:true,id,status:'RUNNING',authorizationId:authId,additionalPaidCalls:2,paperExecution:false};
 }
 // v8.5.2: the completed committee records the board direction, but not executable size/stop/target.
 // Only an explicitly authorised, authentic follow-up Dimon completion can establish those terms.
 // A single Dimon request replaces TWO mandatory paid Meridian/Circuit approval calls.
 async function performDimon(c,authId){
  const id=c.original.id;
  try{
   const row=verifyFresh(c);
   const q=await perpMarket.quote(c.original.market,{force:true});checkQuote(q,c.original.market,now());
   const account=perpPaper.audit();if(account.reconciliation.status!=='RECONCILED'||!perpPaper.summary().enabled||perpPaper.summary().riskHalt)throw Error('V852_CEO_PAPER_ACCOUNT_NOT_READY');
   let evidence='';
   if(researchContextProvider){try{const packet=researchContextProvider(c.original.meetingId,c.original.mode,'TRADING_CANDIDATE_PACKET','Dimon');
    if(packet)evidence=JSON.stringify({packetId:packet.packetId,sourceRefs:packet.sourceRefs,missingEvidence:packet.missingEvidence,dissent:packet.dissent}).slice(0,1100);}catch(e){evidence='Context packet unavailable: '+String(e.message).slice(0,110);}}
   const prompt=`You are Dimon, the CEO issuing YOUR OWN EXECUTABLE PAPER TRADE DIRECTIVE after a completed investment board meeting. Meridian and Circuit are operational order-handling desks; they do not independently propose or veto your order. You must still obey existing deterministic exchange-reference, liquidity, cross-margin and paper risk constraints. ONLY FICTIONAL DERIVATIVES PAPER, no broker actions. Board meeting ${c.original.meetingId}, recorded CEO model receipt ${c.original.ceoReceiptId}. Board CEO conclusion ${c.original.direction}, subjective confidence ${c.original.confidencePct}%. Board thesis: ${trim(c.original.ceoThesis).slice(0,650)}. Original source evidence ${c.original.evidenceDigest}. Current ${c.original.market}-USD-PERP public source ${q.provider}, observed mark ${q.markPx}, bid ${q.bid}, ask ${q.ask}, source timestamp ${q.at}, digest ${q.sourceDigest}. Equity ${perpPaper.summary().equityUsd}, available cross margin ${perpPaper.summary().availableMarginUsd}. Additional research evidence: ${evidence}. Funding and execution are provisional; no proven alpha. Decide whether to issue a paper order. Output ONLY strict JSON either {"verdict":"NO_TRADE","reason":"a concrete substantive reason"} OR {"verdict":"DIRECT_ORDER","market":"${c.original.market}","side":"${c.original.direction}","notionalUsd":500,"leverage":2,"stopPct":1,"takePct":2,"reason":"concrete rationale including uncertainties and risk","evidenceRefs":["${q.sourceDigest}"]}. Choose size 25..2500 USD, leverage integer 1..5x (venue cap also applies), stopPct 0.2..5, takePct 0.2..15. Market and side MUST match your recorded board decision. Do not claim you submitted anything; permission to execute is a separate Owner action.`;
   event('HERMES_DISPATCH',{candidateId:id,agent:'Dimon',authorizationId:authId,stage:'CEO_DIRECTIVE',mayIncurCost:true,notAnOrder:true});
   const mr=await realTurn('Dimon',prompt,id);c.reviews.push(mr);event('HERMES_RECEIPT_SAVED',{candidateId:id,agent:'Dimon',receiptId:mr.receipt.id,replySha256:mr.replySha256});
   const plan=validateDimonOrder(jsonObject(mr.text),c.original,q);
   if(plan.verdict==='NO_TRADE'){c.plan=null;change(c,'NO_TRADE',{reason:plan.reason,ceoOrderReceiptId:mr.receipt.id});return;}
   const risk=deterministicRisk(perpPaper,q,plan,now());c.plan=plan;c.circuit=null;c.riskReviewAt=stamp(now());
   event('DIMON_DIRECTIVE_VALIDATED',{candidateId:id,ceoOrderReceiptId:mr.receipt.id,planDigest:sha(plan),riskDigest:sha(risk),noMeridianCircuitModelCalls:true});
   change(c,'CEO_ORDER_READY',{ceoOrderReceiptId:mr.receipt.id,requiresSeparateOwnerPaperApproval:true,delegatedTo:'MERIDIAN_CIRCUIT_ORDER_OPERATIONS_ONLY'});
  }catch(e){c.error=String(e.message||e).slice(0,320);change(c,'NEEDS_REVIEW',{reason:c.error,uncertainPaidCost:true,noAutomaticRetry:true});}
  finally{active=null;}
 }
 function dimonDirective(id,{approval,mode}={}){
  check();if(active)throw Error('V852_ANOTHER_MODEL_DISPATCH_RUNNING');const c=find(id);if(!c)throw Error('V852_CANDIDATE_NOT_FOUND');
  if(mode!=='MODE_B_DERIVATIVES'||c.original.mode!==mode)throw Error('V852_EXPLICIT_MODE_B_REQUIRED');
  if(c.status!=='READY')throw Error('V852_DIRECTIVE_NOT_ELIGIBLE_'+c.status);
  if(approval!=='AUTHORISE ONE DIMON HERMES ORDER CALL')throw Error('V852_EXPLICIT_ONE_DIMON_MODEL_APPROVAL_REQUIRED');
  if(!paidReady())throw Error('V852_HERMES_NOT_CONFIGURED');verifyFresh(c);
  const audit=perpPaper.audit();if(audit.reconciliation.status!=='RECONCILED'||!perpPaper.summary().enabled)throw Error('V852_FINANCIAL_LEDGER_NOT_READY');
  const authId=crypto.randomUUID();c.authorizations.push({id:authId,kind:'OWNER_DIMON_SINGLE_HERMES_CALL',at:stamp(now()),allowance:1,paperExecution:false});
  active=id;change(c,'CEO_RUNNING',{authorizationId:authId,possiblePaidCalls:1,noTradingAgentModelReviews:true});
  drainPromise=new Promise(resolve=>setImmediate(()=>Promise.resolve(performDimon(c,authId)).catch(e=>{failure=String(e.message||e);}).finally(resolve)));
  return {accepted:true,id,status:'CEO_RUNNING',authorizationId:authId,possiblePaidCalls:1,paperExecution:false};
 }
 async function executeDimonPaper(id,{approval,mode}={}){
  check();if(active)throw Error('V852_PAID_MODEL_REQUEST_ACTIVE');const c=find(id);if(!c)throw Error('V852_CANDIDATE_NOT_FOUND');
  if(mode!=='MODE_B_DERIVATIVES'||c.original.mode!==mode)throw Error('V852_EXPLICIT_MODE_B_REQUIRED');
  if(approval!=='AUTHORISE ONE DIMON DIRECTED PAPER ORDER')throw Error('V852_SEPARATE_OWNER_PAPER_ORDER_APPROVAL_REQUIRED');
  const previous=matchOrders(c);if(previous.length)return {duplicate:true,order:previous[0],status:c.status,modelCalls:0};
  if(c.status!=='CEO_ORDER_READY'||c.plan?.verdict!=='DIRECT_ORDER')throw Error('V852_NO_VALIDATED_DIMON_ORDER');
  const ceoReview=c.reviews.find(x=>x.agent==='Dimon');
  if(!ceoReview?.receipt?.id||sha(ceoReview.text)!==ceoReview.replySha256)throw Error('V852_DIMON_COMPLETION_RECEIPT_REQUIRED');
  verifyFresh(c);const q=await perpMarket.quote(c.original.market,{force:true});checkQuote(q,c.original.market,now());
  // Do not quietly shift Dimon's announced stop/target zones when the market has moved.
  const threshold=Math.min(.0025,c.plan.stopPct/200);
  if(Math.abs(q.markPx/c.plan.directiveReferenceMark-1)>threshold)throw Error('V852_MARKET_MOVED_REQUIRES_NEW_DIMON_DIRECTIVE');
  // The original Dimon stop/take zones are absolute reference prices, not moving targets.
  // Recalculate percentages relative to the hypothetical book-fill price; never quietly
  // move a protection zone because the observable bid/ask differs from the mark.
  const simulatedFill=perpPaper.bookFill(q,c.plan.side,c.plan.notionalUsd);
  if(simulatedFill?.executionStatus!=='SYNTHETIC_BOOK_WALK_FULL_FILL'||!Number.isFinite(simulatedFill.price)||simulatedFill.price<=0)throw Error('V852_SUPPORTED_HYPOTHETICAL_FILL_REQUIRED');
  const fp=simulatedFill.price,dir=c.plan.side==='LONG'?1:-1;
  const stopPct=100*dir*(1-c.plan.stopLossZoneUsd/fp),takePct=100*dir*(c.plan.takeProfitZoneUsd/fp-1);
  if(!Number.isFinite(stopPct)||stopPct<0.2||stopPct>5||!Number.isFinite(takePct)||takePct<0.2||takePct>15)throw Error('V852_DIMON_ABSOLUTE_PROTECTION_NO_LONGER_EXECUTABLE');
  const executablePlan={...c.plan,stopPct,takePct};
  const risk=deterministicRisk(perpPaper,q,executablePlan,now());const clientOrderId='v705-'+sha(id).slice(0,32),ownerAuthorizationId=crypto.randomUUID();
  const link={candidateId:id,meetingId:c.original.meetingId,caseId:c.original.caseId,
   ceoReceiptId:c.original.ceoReceiptId,ceoOrderReceiptId:ceoReview.receipt.id,meridianReceiptId:null,circuitReceiptId:null,
   executorDesk:['Meridian','Circuit'],executorRole:'ORDER_TRANSMISSION_ONLY_NO_MODEL_VOTE',
   ownerAuthorizationId,paperAccount:'MODE_B_DERIVATIVES',decisionDirection:c.original.direction,
   meetingDigest:c.original.meetingDigest,evidenceDigest:c.original.evidenceDigest,marketSourceDigest:q.sourceDigest,
   riskCheckDigest:sha(risk),ceoPaperTermsDigest:sha(c.plan),plannedStopLossZoneUsd:c.plan.stopLossZoneUsd,
   plannedTakeProfitZoneUsd:c.plan.takeProfitZoneUsd};
  c.authorizations.push({id:ownerAuthorizationId,kind:'OWNER_CEO_DIRECTED_PAPER_ORDER',at:stamp(now()),clientOrderId,account:mode,modelCalls:0});
  change(c,'ORDER_SUBMITTING',{ownerAuthorizationId,clientOrderId,ceoOrderReceiptId:ceoReview.receipt.id,deterministicRiskDigest:sha(risk)});
  try{
   const result=perpPaper.submitReviewed({symbol:c.original.market,side:c.plan.side,type:'MARKET',notionalUsd:c.plan.notionalUsd,
    leverage:c.plan.leverage,stopPct:executablePlan.stopPct,takePct:executablePlan.takePct,clientOrderId},q,link);
   c.orderId=result.order.id;change(c,result.order.status==='FILLED'?'PAPER_FILLED':'PAPER_PENDING',{
    orderId:c.orderId,clientOrderId,paperOnly:true,meridianCircuitModelCalls:0,dimonsOrderReceiptId:ceoReview.receipt.id});
   return {order:result.order,status:c.status,modelCalls:0,executionAuthority:'DIMON_CEO_DIRECTED',paperOnly:true};
  }catch(e){c.error=String(e.message||e).slice(0,300);change(c,'NEEDS_REVIEW',{reason:c.error,ledgerReconciliationRequired:true,noAutomaticPaperRetry:true});
   return {status:c.status,error:c.error,clientOrderId,modelCalls:0};}
 }
 function matchOrders(c){const matches=perpPaper.researchOrders(c.original.id);if(matches.length>1)throw Error('V705_DUPLICATE_CANDIDATE_ORDERS');return matches;}
 async function executePaper(id,{approval,mode}={}){
  check();if(active)throw Error('V705_AGENT_REVIEW_IN_PROGRESS');const c=find(id);if(!c)throw Error('V705_CANDIDATE_NOT_FOUND');
  if(mode!=='MODE_B_DERIVATIVES'||c.original.mode!==mode)throw Error('V705_EXPLICIT_DERIVATIVES_ACCOUNT_REQUIRED');
  if(approval!=='AUTHORISE V705 DERIVATIVES PAPER ORDER')throw Error('V705_SEPARATE_OWNER_PAPER_APPROVAL_REQUIRED');
  const previous=matchOrders(c);if(previous.length)return {duplicate:true,order:previous[0],status:c.status,modelCalls:0};
  if(c.status!=='RISK_APPROVED')throw Error('V705_AGENT_RISK_REVIEW_NOT_APPROVED');
  const plan=c.plan;if(!plan||c.reviews.length!==2||c.reviews.some(x=>!x.receipt?.id||sha(x.text)!==x.replySha256)||c.circuit?.verdict!=='APPROVE')throw Error('V705_MODEL_REVIEW_RECEIPTS_REQUIRED');
  verifyFresh(c);const quote=await perpMarket.quote(c.original.market,{force:true});
  const risk=deterministicRisk(perpPaper,quote,plan,now());
  const ownerAuthorizationId=crypto.randomUUID();const clientOrderId='v705-'+sha(id).slice(0,32);
  const link={candidateId:id,meetingId:c.original.meetingId,caseId:c.original.caseId,ceoReceiptId:c.original.ceoReceiptId,
   meridianReceiptId:c.reviews[0].receipt.id,circuitReceiptId:c.reviews[1].receipt.id,ownerAuthorizationId,
   paperAccount:'MODE_B_DERIVATIVES',decisionDirection:c.original.direction,meetingDigest:c.original.meetingDigest,
   evidenceDigest:c.original.evidenceDigest,marketSourceDigest:quote.sourceDigest,riskCheckDigest:sha(risk)};
  c.authorizations.push({id:ownerAuthorizationId,kind:'OWNER_PAPER_ORDER_ONLY',at:stamp(now),clientOrderId,account:'MODE_B_DERIVATIVES',modelCalls:0});
  change(c,'ORDER_SUBMITTING',{ownerAuthorizationId,clientOrderId,risk});
  // After SUBMITTING is persisted, a crash must only be reconciled against the
  // existing ledger. Do not auto-dispatch again on restart.
  try{
   const result=perpPaper.submitReviewed({symbol:c.original.market,side:plan.side,type:'MARKET',notionalUsd:plan.notionalUsd,
    leverage:plan.leverage,stopPct:plan.stopPct,takePct:plan.takePct,clientOrderId},quote,link);
   c.orderId=result.order.id;change(c,result.order.status==='FILLED'?'PAPER_FILLED':'PAPER_PENDING',{orderId:c.orderId,clientOrderId,
    hypotheticalExecution:true,realExchangeExecution:false});
   return {status:c.status,order:result.order,modelCalls:0,source:'DERIVATIVES_REFERENCED_FICTIONAL_PAPER'};
  }catch(e){c.error=String(e.message||e).slice(0,300);change(c,'NEEDS_REVIEW',{reason:c.error,ledgerReconciliationRequired:true,noAutomaticPaperRetry:true});return {status:c.status,error:c.error,clientOrderId,modelCalls:0};}
 }
 function reconcile(id,{approval}={}){
  check();if(approval!=='RECONCILE V705 NO MODEL OR PAPER CALLS')throw Error('V705_OWNER_READ_ONLY_RECONCILIATION_APPROVAL_REQUIRED');
  const c=find(id);if(!c)throw Error('V705_CANDIDATE_NOT_FOUND');
  const matches=matchOrders(c),result={candidateId:id,modelCalls:0,paperSubmissions:0,orderCount:matches.length,previousStatus:c.status};
  if(matches.length){const o=matches[0];if(o.clientOrderId!=='v705-'+sha(id).slice(0,32)||o.researchLink?.meetingId!==c.original.meetingId)throw Error('V705_PROVENANCE_ORDER_CONFLICT');
   c.orderId=o.id;change(c,o.status==='FILLED'?'PAPER_FILLED':'PAPER_PENDING',{orderId:o.id,from:'AUTHORITATIVE_DERIVATIVES_LEDGER',modelCalls:0,paperSubmissions:0});
  }else if(c.status==='ORDER_SUBMITTING')change(c,'NEEDS_REVIEW',{reason:'No ledger order found; unknown persistence outcome, do not automatically retry'});
  result.status=c.status;result.orderId=c.orderId;return result;
 }
 function audit(id){check();const c=find(id);if(!c)throw Error('V705_CANDIDATE_NOT_FOUND');
  const account=perpPaper.audit(),orders=matchOrders(c);const all=perpPaper.researchEvents(id);
  return {candidate:clone(c.original),candidateDigest:c.digest,status:c.status,error:c.error,plan:c.plan||null,circuit:c.circuit||null,
   reviews:clone(c.reviews),authorizations:clone(c.authorizations),orderId:c.orderId,orders,
   financialEvents:all.filter(e=>e.data?.researchLink?.candidateId===id||orders.some(o=>e.data?.orderId===o.id)),
   executionEvents:clone(db.events.filter(e=>e.data?.candidateId===id)),ledgerReconciliation:account.reconciliation,
   performanceAccount:'DERIVATIVES_REFERENCED_PAPER_ONLY',verifiedTradingProfitability:false,
   caveat:'Observations genuine only when live provider verified; Hermes receipts are application-observed, fixture test receipts are NOT live; synthetic fills and unsettled funding are NOT exchange executions.'};
 }
 function accounts(){const ds=perpPaper.summary(),spot=spotPaper?.summary?.()||null;
  return {modeA:spot?{id:'MODE_A_SPOT',label:'Synthetic Coinbase spot-referenced account',balanceUsd:spot.balanceUsd,
   equityUsd:spot.equityUsd??spot.paperEquityUsd,enabled:spot.enabled,openPositions:spot.positions?.length??null,
   independentFromModeB:true}:null,
   modeB:{id:'MODE_B_DERIVATIVES',label:'Independent derivatives-referenced paper account',balanceUsd:ds.balanceUsd,
    equityUsd:ds.equityUsd,enabled:ds.enabled,riskHalt:ds.riskHalt,usedMarginUsd:ds.usedMarginUsd,
    availableMarginUsd:ds.availableMarginUsd,openPositions:ds.positions.length,pendingOrders:ds.orders.filter(o=>o.status==='PENDING').length,
    financialModel:'SYNTHETIC_HYPERLIQUID_BOOK_REFERENCE',fundingStatus:ds.fundingStatus},
   totalCombinedBalance:null,combinedPortfolioClaim:'DISABLED; independent fictional simulation accounts'};
 }
 function readiness(){
  const at=stamp(now);let led,account,forecast;
  try{const a=perpPaper.audit();led={status:a.reconciliation.status==='RECONCILED'?'READY':'BLOCKED',checkedAt:at,check:'Read-only replay of ledger, synthetic fills and fee arithmetic',errors:a.reconciliation.errors};}
  catch(e){led={status:'BLOCKED',checkedAt:at,check:'Ledger audit failed',error:e.message};}
  try{account=perpPaper.summary();}catch(e){account={enabled:false,riskHalt:true,positions:[],observations:{},error:e.message};}
  const committeeStatus=committee.status();const configured=paidReady();
  try{const dash=committee.forecastService?.dashboard?.();forecast=dash?{status:'READY',checkedAt:at,check:'Local forecast journal verified by dashboard reader; future settlement cannot be assumed',total:dash.total,settled:dash.settled}:{status:'UNVERIFIED',check:'Forecast journal availability not exposed'};}
  catch(e){forecast={status:'BLOCKED',check:'Forecast journal read failed',error:e.message};}
  const bookFresh=probe?.status==='READY'&&Date.parse(probe.checkedAt)>=now()-25000;
  const modeBActive=db.candidates.filter(c=>c.status==='RUNNING').length;
  const journalState=(()=>{try{check();return {status:'READY',checkedAt:at,check:'Candidate original digests and hash-chained audit plus state digests verified'};}catch(e){return {status:'BLOCKED',error:e.message};}})();
  return {release:'v7.0.5',at,paperOnly:true,liveOrders:'DISABLED',
   server:{status:'READY',check:'Local application HTTP handler was reached',checkedAt:at},
   hermes:{status:configured?'UNVERIFIED':'OFFLINE',check:'Hermes attach configuration gate only; not a model completion',checkedAt:at},
   agentCompletion:{status:'UNVERIFIED',check:'Actual provider-completed model receipts must be checked in Owner-approved live research; fixture evidence never qualifies'},
   derivativesMarket:probe||{status:'UNVERIFIED',check:'Explicit real public /probe-market request has not yet completed'},
   marketDataFreshness:{status:bookFresh?'READY':probe?.status==='OFFLINE'?'OFFLINE':'UNVERIFIED',check:'Actual approved perpetual snapshot within 25s',sourceAt:probe?.sourceAt||null},
   instrumentCompatibility:{status:bookFresh?'READY':'UNVERIFIED',check:'Validated selected public perpetual instrument metadata and order book; account policies still apply'},
   marketValidation:{status:probe?.status==='OFFLINE'?'DEGRADED':bookFresh?'READY':'UNVERIFIED',check:'Provider schema, freshness, book and mark validation on latest explicit probe'},
   committee:{status:committeeStatus.error?'BLOCKED':committeeStatus.running?'DEGRADED':'READY',check:'Local archived committee scheduler and integrity; RUNNING does not mean completed',activeMeeting:committeeStatus.activeId||null},
   meridian:{status:'UNVERIFIED',check:'Legacy discretionary advisor only; Meridian is an execution desk, NOT a required model vote for CEO-directed paper orders'},
   circuit:{status:'UNVERIFIED',check:'Legacy advisor only; Circuit MODEL approval is not mandatory for CEO-directed orders. Deterministic risk checks remain mandatory'},
   account:led,
   riskMonitoring:{status:account.riskHalt?'BLOCKED':account.enabled?'READY':'DEGRADED',check:'Local cross-margin risk-halt and enablement, not venue-equivalent margin',openPositions:account.positions.length},
   journalPersistence:journalState,
   forecastJournal:forecast,
   ownerApproval:{status:modeBActive?'DEGRADED':'READY',check:'Separate typed approval required for paid Hermes reviews and fictional order; no unattended retry'},
   orderPolicy:{status:account.riskHalt?'BLOCKED':account.enabled?'READY':'BLOCKED',check:'Local fictional paper account enabled and nonhalted; no real exchange route',enabled:account.enabled}};
 }
 async function probeMarket(symbol){sym(symbol);
  try{const q=await perpMarket.quote(symbol,{force:true});checkQuote(q,symbol,now());probe={status:'READY',checkedAt:stamp(now),check:'Validated actual read-only public perpetual snapshot',symbol,provider:q.provider,sourceDigest:q.sourceDigest,sourceAt:q.at,marketType:q.marketType};return clone(probe);
  }catch(e){probe={status:'OFFLINE',checkedAt:stamp(now),check:'Actual public provider request failed validation',symbol,error:String(e.message||e)};return clone(probe);}
 }
 function performance(){check();const journal=perpPaper.audit();const forecast=committee.forecastService?.dashboard?.()||null;
  const items=db.candidates;const counts=status=>items.filter(c=>c.status===status).length;
  return {asOf:stamp(now),research:{source:'INDEPENDENT_V70_IMMUTABLE_FORECAST_JOURNAL',forecastTotal:forecast?.total??null,
   settled:forecast?.settled??null,committeeConsensus:forecast?.committeeConsensus??null,
   pairedDebates:forecast?.pairedDebates??null,limitation:'Directional accuracy is not trade profitability.'},
   decisionQuality:{candidates:items.length,meridianNoTrade:counts('NO_TRADE'),circuitBlocked:counts('BLOCKED'),
    deterministicOrProviderReviewFailures:counts('NEEDS_REVIEW'),paperFilled:counts('PAPER_FILLED'),
    pendingOwnerPaperAuthorisation:counts('RISK_APPROVED'),note:'Fractions are descriptive. No selection-bias correction, no claim of causal alpha.'},
   derivativesPaper:{model:'SEPARATE_V704_DERIVATIVES_REFERENCED_FICTIONAL_ACCOUNT',provisionalOnly:true,
    ...journal.performance,confirmedExchangeFills:0,actualVenueFundingSettled:false},
   legacySpotPaper:{source:'V703_SEPARATE_ACCOUNT_NOT_COMBINED',combinedReturns:null},
   attribution:'Only orders bearing authentic researchLink candidate IDs are attributable to this v705 workflow. Manually placed trades stay Owner-attributed.'};
 }
 function status(){check();return {release:'v7.0.5',paperOnly:true,liveExchangeOrders:'DISABLED',activeCandidate:active,candidates:candidateList(),accounts:accounts(),readiness:readiness(),
  note:'Mode B board-directed orders require one real Dimon instruction, separate Owner fictional order permission, and deterministic risk. Meridian/Circuit model reviews are not prerequisites. Mode A retains its original separate bridge.'};}
 function waitForReview(){return drainPromise||Promise.resolve();}
 return {dimonDirective,executeDimonPaper,setResearchContext(provider){if(typeof provider!=='function')throw Error('V820_CONTEXT_PROVIDER_INVALID');researchContextProvider=provider;},propose,review,executePaper,reconcile,audit,accounts,readiness,probeMarket,performance,status,candidateList,waitForReview,verify:check};
}
function attach(app,{service}={}){
 if(!service)throw Error('V705_SERVICE_REQUIRED');const {localOnly}=require('../hermesGatewayProbe');app.use('/api/v705',localOnly);
 const safe=fn=>async(req,res)=>{try{res.set('Cache-Control','no-store').json(await fn(req));}catch(e){res.status(409).json({error:String(e.message||e).slice(0,350)});}};
 app.get('/api/v705/status',safe(()=>service.status()));
 app.get('/api/v705/readiness',safe(()=>service.readiness()));
 app.get('/api/v705/accounts',safe(()=>service.accounts()));
 app.get('/api/v705/performance',safe(()=>service.performance()));
 app.get('/api/v705/candidates',safe(()=>service.candidateList()));
 app.get('/api/v705/candidates/:id/audit',safe(req=>service.audit(req.params.id)));
 app.post('/api/v705/probe-market/:symbol',safe(req=>service.probeMarket(req.params.symbol)));
 app.post('/api/v705/candidates',safe(req=>service.propose(req.body||{})));
 app.post('/api/v705/candidates/:id/dimon-directive',safe(req=>service.dimonDirective(req.params.id,req.body||{})));
 app.post('/api/v705/candidates/:id/dimon-paper',safe(req=>service.executeDimonPaper(req.params.id,req.body||{})));
 app.post('/api/v705/candidates/:id/review',safe(req=>service.review(req.params.id,req.body||{})));
 app.post('/api/v705/candidates/:id/paper',safe(req=>service.executePaper(req.params.id,req.body||{})));
 app.post('/api/v705/candidates/:id/reconcile',safe(req=>service.reconcile(req.params.id,req.body||{})));
 return service;
}
module.exports={create,attach,verifyCommittee,validateDimonOrder,validateMeridian,validateCircuit,deterministicRisk,verifiedTechnicals,jsonObject};
