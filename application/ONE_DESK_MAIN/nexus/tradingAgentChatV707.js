'use strict';
/** v7.0.7: owner-to-Meridian/Circuit chat and one-shot, agent-reviewed derivatives PAPER mandate.
 * No exchange order code, no spontaneous background model dispatch, no silently repeated paid requests.
 * The Owner can approve exactly one bounded paper mandate inside the chat; this is not a live trade.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {write}=require('./persistJSON');
const {checkQuote}=require('./derivativesPaperV704');
const {sym}=require('./derivativesMarketV704');
const {deterministicRisk,verifiedTechnicals}=require('./institution/derivativesExecutionV705');
const STORE=path.join(__dirname,'data','v707-trading-agent-chat','desk.json');
const hash=x=>crypto.createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const iso=now=>new Date(now()).toISOString();
const asText=x=>typeof x==='string'?x.trim():'';
const safeAgent=x=>{if(!['Meridian','Circuit','Dimon','Both','All'].includes(x))throw Error('V707_AGENT_NOT_SELECTED');return x;};
const safeText=x=>{const s=asText(x);if(s.length<4||s.length>1000)throw Error('V707_MESSAGE_LENGTH_4_TO_1000');return s;};
function structuredJSON(s){const raw=asText(s).replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');if(!raw.startsWith('{')||!raw.endsWith('}'))throw Error('V707_STRUCTURED_RESPONSE_REQUIRED');try{return JSON.parse(raw)}catch{throw Error('V707_INVALID_AGENT_JSON')}}
function planValid(v,{symbol,maxNotionalUsd,maxLeverage,quote}){
 if(v.verdict==='NO_TRADE'){if(typeof v.reason!=='string'||v.reason.length<12)throw Error('V707_NO_TRADE_REASON_REQUIRED');return {verdict:'NO_TRADE',reason:v.reason};}
 if(v.verdict!=='TRADE_PROPOSED'||!['LONG','SHORT'].includes(v.side))throw Error('V707_INVALID_TRADE_PROPOSAL');
 if(!Number.isFinite(v.notionalUsd)||v.notionalUsd<25||v.notionalUsd>maxNotionalUsd||v.notionalUsd>2500)throw Error('V707_NOTIONAL_CAP_EXCEEDED');
 if(!Number.isInteger(v.leverage)||v.leverage<1||v.leverage>maxLeverage||v.leverage>5||v.leverage>quote.maxVenueLeverage)throw Error('V707_AGENT_LEVERAGE_CAP_EXCEEDED');
 if(!Number.isFinite(v.stopPct)||v.stopPct<0.2||v.stopPct>5||!Number.isFinite(v.takePct)||v.takePct<0.2||v.takePct>15)throw Error('V707_INVALID_STOP_TAKE');
 if(typeof v.reason!=='string'||v.reason.length<16||v.reason.length>2000)throw Error('V707_SUBSTANTIVE_TRADE_REASON_REQUIRED');
 if(!Array.isArray(v.evidenceRefs)||!v.evidenceRefs.includes(quote.sourceDigest)||v.evidenceRefs.some(x=>x!==quote.sourceDigest))throw Error('V707_UNVERIFIED_MARKET_EVIDENCE');
 return {verdict:'TRADE_PROPOSED',side:v.side,notionalUsd:v.notionalUsd,leverage:v.leverage,stopPct:v.stopPct,takePct:v.takePct,reason:v.reason,evidenceRefs:[quote.sourceDigest]};
}
function circuitValid(v){if(!v||!['APPROVE','BLOCK'].includes(v.verdict)||typeof v.reason!=='string'||v.reason.length<16||v.reason.length>2000)throw Error('V707_INVALID_CIRCUIT_REVIEW');return {verdict:v.verdict,reason:v.reason};}
function create({market,paper,spotPaper=null,alphaService=null,converse=null,file=STORE,now=Date.now,ready=null}={}){
 if(!market||!paper)throw Error('V707_REAL_MARKET_AND_PAPER_SERVICES_REQUIRED');
 const runner=converse||require('./hermesMessaging').converse;
 let supervisionService=null,institutionalContextService=null;
 fs.mkdirSync(path.dirname(file),{recursive:true});
 const fresh=()=>({schema:1,createdAt:iso(now),turns:[],jobs:[],events:[],digest:''});
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):fresh(),blocked=null,active=null;
 function signature(d){return hash({schema:d.schema,createdAt:d.createdAt,turns:d.turns,jobs:d.jobs,events:d.events});}
 function integrity(){if(blocked)throw Error('V707_PERSISTENCE_BLOCKED: '+blocked);if(db.schema!==1||!Array.isArray(db.turns)||!Array.isArray(db.jobs)||!Array.isArray(db.events))throw Error('V707_SCHEMA_INVALID');
  if(db.digest&&db.digest!==signature(db))throw Error('V707_CHAT_JOURNAL_CORRUPT');let prev='GENESIS';for(const e of db.events){if(e.previous!==prev||e.digest!==hash({id:e.id,at:e.at,kind:e.kind,previous:e.previous,detail:e.detail}))throw Error('V707_EVENT_CHAIN_CORRUPT');prev=e.digest;}
 }
 function save(){const old=db.digest;db.digest=signature(db);try{write(file,db);}catch(e){db.digest=old;blocked='Storage commit failed: '+e.message;throw Error('V707_DURABLE_STORAGE_FAILED');}}
 function event(kind,detail){const previous=db.events.at(-1)?.digest||'GENESIS';const e={id:crypto.randomUUID(),at:iso(now),kind,previous,detail};e.digest=hash({id:e.id,at:e.at,kind:e.kind,previous:e.previous,detail:e.detail});db.events.push(e);save();return e;}
 // An interrupted paid call has unknown billing and must not be retried automatically.
 try{integrity();for(const j of db.jobs)if(['RUNNING','ORDER_SUBMITTING'].includes(j.status)){
   // Paper ledger is authoritative: a crash after submit may have recorded an order.
   const order=paper.summary().orders.find(o=>o.researchLink?.candidateId===j.id||o.clientOrderId===j.clientOrderId);
   if(order){j.orderId=order.id;j.status=order.status==='FILLED'?'PAPER_FILLED':'PAPER_PENDING';event('ORDER_RECOVERED_FROM_LEDGER',{jobId:j.id,orderId:order.id,reissued:false});}
   else{j.status='NEEDS_REVIEW';j.error='Interrupted possibly paid request. Check Hermes receipts and billing. No automatic retry.';event('INTERRUPTED_ON_START',{jobId:j.id,unknownPaidCost:true});}
 }}catch(e){blocked=e.message;}
 const isReady=()=>ready?Boolean(ready()):(process.env.LUNA_HERMES_PROBE==='1'&&require('./hermesGatewayProbe').hasAttachConfig());

 function sourceLabel(o){return o?.researchLink?.ceoOrderReceiptId?'AGENT_DIMON_BOARD_ORDER':o?.source==='AUTHORISED_HERMES_DERIVATIVES_PAPER'||o?.researchLink?.meridianReceiptId?'AGENT_MERIDIAN_CIRCUIT':'OWNER_MANUAL';}
 function publicPaperContext(s,mode){return {mode,startingUsd:s.startingUsd,balanceUsd:s.balanceUsd,equityUsd:s.paperEquityUsd??s.equityUsd,
  unrealizedUsd:s.unrealizedUsd,availableMarginUsd:s.availableMarginUsd,usedMarginUsd:s.usedMarginUsd,
  reservedMarginUsd:s.reservedMarginUsd,maintenanceMarginUsd:s.maintenanceMarginUsd,enabled:s.enabled,riskHalt:!!s.riskHalt,
  fundingStatus:s.fundingStatus||'Synthetic spot reference; no derivatives funding settlement',
  positions:(s.positions||[]).slice(0,8).map(p=>{const observed=s.observations?.[p.symbol];const mark=mode==='MODE_B_DERIVATIVES'?observed?.price:p.markPrice;
   const estimatedPnl=mode==='MODE_B_DERIVATIVES'&&Number.isFinite(mark)&&Number.isFinite(p.quantity)&&Number.isFinite(p.entry)?
    Number((p.quantity*(mark-p.entry)*(p.side==='LONG'?1:-1)-p.quantity*mark*.001).toFixed(6)):(p.unrealizedNetUsd??null);
   return {id:p.id,symbol:p.symbol,side:p.side,leverage:p.leverage,entry:p.entry,quantity:p.quantity,
   notionalUsd:p.notionalUsd,initialMarginUsd:p.initialMarginUsd,entryFeeUsd:p.entryFeeUsd,stop:p.stop,take:p.take,
   openedAt:p.openedAt,lastMark:p.lastMark||p.markPrice||null,lastMarkAt:p.lastMarkAt||p.referenceAt||null,
   unrealizedNetUsd:estimatedPnl,estimatedPnlStatus:'PROVISIONAL_MARK_TO_MARKET_EXIT_FEE_FUNDING_NOT_SETTLED',pricePathUncertain:!!p.observationGapUncertain,
   origin:p.researchLink?.ceoOrderReceiptId?'AGENT_DIMON_BOARD_ORDER':p.researchLink?'AGENT_MERIDIAN_CIRCUIT':(p.source||'OWNER_MANUAL'),researchLink:p.researchLink||null};}),
  orders:(s.orders||[]).slice(0,18).map(o=>({id:o.id,clientOrderId:o.clientOrderId,symbol:o.symbol,side:o.side,type:o.type,status:o.status,
   createdAt:o.createdAt,filledAt:o.filledAt,fillPrice:o.fillPrice,notionalUsd:o.notionalUsd,leverage:o.leverage,
   origin:sourceLabel(o),researchLink:o.researchLink||null})),
  // Closed P&L comes from actual persisted fictional events, never reconstructed from prose.
  recentClosed:(s.events||[]).filter(e=>e.kind==='CLOSE').slice(0,12).map(e=>({at:e.at,
   symbol:e.data?.symbol||e.detail?.symbol,positionId:e.data?.positionId||e.detail?.positionId,
   netUsd:e.data?.netUsd??e.detail?.netUsd??null,roundTripNetUsd:e.data?.roundTripNetUsd??e.detail?.roundTripNetUsd??null,
   performanceStatus:e.data?.performanceStatus||e.detail?.performanceStatus||'SIMULATED',
   researchLink:e.data?.researchLink||e.detail?.researchLink||null}))};}
 async function deskContext({symbol='BTC',interval='5m',focusPositionId=null}={}){
  sym(symbol);if(!['1m','5m','15m','1h','4h','1d'].includes(interval))throw Error('V707_UNSUPPORTED_CHART_TIMEFRAME');
  const b=paper.summary(),a=spotPaper?spotPaper.summary():null;
  const out={capturedAt:iso(now),selectedSymbol:symbol,selectedTimeframe:interval,
   page:'Derivatives Trading Terminal v7.0.7',marketType:'PUBLIC_PERPETUAL_REFERENCE',
   modeB:publicPaperContext(b,'MODE_B_DERIVATIVES'),
   modeA:a?publicPaperContext(a,'MODE_A_SPOT_SYNTHETIC'): {status:'NOT_CONNECTED'},
   sourcePolicy:'Market observations are public snapshots. Unrealized P&L is hypothetical and funding unsettled. No exchange-confirmed execution.'};
  // The server recreates page context from real local account and data services.
  // Never trust browser-claimed balances, P&L, or model responses.
  try{const q=await market.quote(symbol,{force:true});checkQuote(q,symbol,now());out.quote={status:'VERIFIED_PUBLIC_SNAPSHOT',
   provider:q.provider,symbol:q.symbol,markPx:q.markPx,bid:q.bid,ask:q.ask,at:q.at,retrievedAt:q.retrievedAt,
   fundingRate:q.fundingRate??null,openInterestBase:q.openInterestBase??null,sourceDigest:q.sourceDigest,
   limitations:'Mark context has no exchange mark timestamp; funding indicative and fills not exchange confirmed.'};}
  catch(err){out.quote={status:'UNAVAILABLE_OR_STALE',reason:String(err.message||err).slice(0,160)};}
  try{if(typeof market.candles==='function'){const d=await market.candles(symbol,interval);out.technicals=verifiedTechnicals(d,now());}}
  catch(err){out.technicals={status:'UNAVAILABLE',reason:String(err.message||err).slice(0,160)};}
  if(!out.technicals)out.technicals={status:'UNAVAILABLE'};
  const all=[...(out.modeB.positions||[]),...(out.modeA.positions||[])];
  if(focusPositionId){const match=all.find(p=>p.id===focusPositionId);if(!match)throw Error('V707_POSITION_NOT_IN_ACCOUNT');out.focusPosition=match;}
  else out.focusPosition=all.find(p=>p.symbol===symbol)||null;
  if(alphaService&&typeof alphaService.agentSummary==='function'){try{out.alphaResearch=alphaService.agentSummary({assetId:symbol.toLowerCase()});}catch(e){out.alphaResearch={status:'RESEARCH_ARCHIVE_UNAVAILABLE',reason:String(e.message||e).slice(0,100)};}}
  if(institutionalContextService){const selected=out.focusPosition||null;const link=selected?.researchLink;
   if(link?.meetingId){try{const selectedMode=(out.modeB.positions||[]).some(p=>p.id===selected.id)?'MODE_B_DERIVATIVES':'MODE_A_SPOT';const pkt=institutionalContextService.packetForMeeting(link.meetingId,selectedMode,'POSITION_REVIEW_PACKET','Dimon');
    if(pkt)out.institutionalEvidence={packetId:pkt.packetId,sourceRefs:pkt.sourceRefs,dissent:pkt.dissent,ceoDecision:pkt.ceoDecision,missingEvidence:pkt.missingEvidence};
   }catch(e){out.institutionalEvidence={status:'UNAVAILABLE',reason:String(e.message).slice(0,130)};}}}
  if(supervisionService){try{out.portfolioSupervision=supervisionService.intelligenceSummary({symbol});}
    catch(err){out.portfolioSupervision={status:'SUPERVISION_MEMORY_UNAVAILABLE',reason:String(err.message).slice(0,90)};}}
  out.contextDigest=hash(out);return out;
 }
 function compactContext(x){
  const shape=p=>({id:p.id,symbol:p.symbol,side:p.side,origin:p.origin,entry:p.entry,quantity:p.quantity,
   initialMarginUsd:p.initialMarginUsd,entryFeeUsd:p.entryFeeUsd,stop:p.stop,take:p.take,leverage:p.leverage,
   mark:p.lastMark,markAt:p.lastMarkAt,unrealizedNetUsd:p.unrealizedNetUsd,pricePathUncertain:p.pricePathUncertain,
   committeeId:p.researchLink?.meetingId||null,candidateId:p.researchLink?.candidateId||null});
  const account=y=>({balanceUsd:y.balanceUsd,equityUsd:y.equityUsd,unrealizedUsd:y.unrealizedUsd,
   availableMarginUsd:y.availableMarginUsd,maintenanceMarginUsd:y.maintenanceMarginUsd,riskHalt:y.riskHalt,
   positions:(y.positions||[]).map(shape),recentOrders:(y.orders||[]).slice(0,3).map(o=>({id:o.id,symbol:o.symbol,
    side:o.side,status:o.status,origin:o.origin,notionalUsd:o.notionalUsd})),
   recentClosed:(y.recentClosed||[]).slice(0,3)});
  const d={capturedAt:x.capturedAt,selection:{symbol:x.selectedSymbol,timeframe:x.selectedTimeframe},
   market:x.quote.status==='VERIFIED_PUBLIC_SNAPSHOT'?{status:x.quote.status,mark:x.quote.markPx,bid:x.quote.bid,
    ask:x.quote.ask,at:x.quote.at,funding:x.quote.fundingRate,sourceDigest:x.quote.sourceDigest}:x.quote,
   technicals:x.technicals,derivativesPaper:account(x.modeB),originalPaper:account(x.modeA),
   alphaValidation:x.alphaResearch?{status:x.alphaResearch.status,strategies:(x.alphaResearch.strategies||[]).slice(-3).map(s=>({id:s.id,name:s.name,status:s.status,experiments:s.experiments,prospectiveSettlements:s.prospectiveSettlements,mostRecentOos:s.mostRecentOos})),limits:x.alphaResearch.limits}:null,
   institutionalEvidence:x.institutionalEvidence||null,
   portfolioSupervision:x.portfolioSupervision?{status:x.portfolioSupervision.status,latestReviews:(x.portfolioSupervision.reviews||[]).slice(-4),limitations:x.portfolioSupervision.limitations}:null,
   focusPositionId:x.focusPosition?.id||null,
   note:'P&L is hypothetical and may be based on earlier ledger marks; funding unsettled. Never claim live broker execution.'};
  // Do not silently omit an open position: Dimon must see ALL positions in either account.
  let compact=JSON.stringify(d);
  if(compact.length>4000){d.institutionalEvidence=d.institutionalEvidence?{status:'CONTEXT_AVAILABLE_BUT_TOO_LARGE',packetId:d.institutionalEvidence.packetId||null}:null;d.alphaValidation=null;d.portfolioSupervision=d.portfolioSupervision?{status:d.portfolioSupervision.status,latestReviews:d.portfolioSupervision.latestReviews.slice(-1),limitations:d.portfolioSupervision.limitations}:null;compact=JSON.stringify(d);}
  if(compact.length>4000){for(const name of ['derivativesPaper','originalPaper']){d[name].recentOrders=[];d[name].recentClosed=[];}compact=JSON.stringify(d);}
  if(compact.length>4450)throw Error('V709_PORTFOLIO_CONTEXT_TOO_LARGE_FOR_HERMES; SPLIT_REVIEW_BY_ACCOUNT');
  return compact;
 }
 function list(){integrity();return {version:'7.0.7',paperOnly:true,exchangeExecution:'DISABLED',hermesConfigured:isReady(),activeJobId:active,
  turns:structuredClone(db.turns.slice(-100)),jobs:structuredClone(db.jobs.slice(-30).reverse().map(x=>({id:x.id,kind:x.kind,status:x.status,agent:x.agent,symbol:x.symbol||null,error:x.error||null,createdAt:x.createdAt,orderId:x.orderId||null,proposal:x.proposal||null,review:x.review||null,authorization:x.authorization,receiptIds:x.receipts.map(r=>r.id)}))),
  account:{mode:'MODE_B_DERIVATIVES',enabled:paper.summary().enabled,unrealizedUsd:paper.summary().unrealizedUsd,
   equityUsd:paper.summary().paperEquityUsd,riskHalt:paper.summary().riskHalt},warning:'Chat sends actual paid Hermes messages only after explicit per-request approval; agent paper orders are bounded, fictional and independent of committee trades.'};}
 function job(id){integrity();const j=db.jobs.find(x=>x.id===id);if(!j)throw Error('V707_JOB_NOT_FOUND');return structuredClone(j);}
 async function hermes(agent,prompt,jobId){if(prompt.length>6000)throw Error('V707_DESK_CONTEXT_EXCEEDS_SAFE_HERMES_LIMIT_REDUCE_ACTIVE_HISTORY');let done=null;
  await runner(agent,prompt,[],evt=>{if(evt?.type==='done'&&evt.message?.status==='complete'&&asText(evt.message?.content)&&evt.message.id){done={agent,id:evt.message.id,at:evt.message.at||iso(now),text:evt.message.content,modelEvidence:evt.message.modelEvidence||null,sha256:hash(evt.message.content),source:converse?'OFFLINE_FIXTURE':'OBSERVED_HERMES_COMPLETED_EVENT'};}},
   {safeResearchOnly:true,storageDirectory:path.join(path.dirname(file),'sessions',jobId),
   // The verified or explicitly unavailable public market snapshot is already in the prompt.
   // Do not block a portfolio/account question by treating it as a separate unsatisfied news search.
   liveEvidence:{required:false,status:'not-needed',at:iso(now),items:[]}});
  if(!done)throw Error('V707_REAL_HERMES_COMPLETION_NOT_OBSERVED');return done;
 }
 function register(job,approval){db.jobs.push(job);event('OWNER_AUTHORIZED_REQUEST',{jobId:job.id,kind:job.kind,agent:job.agent,symbol:job.symbol||null,approval,possiblePaidCalls:job.kind==='CHAT'?(job.agent==='All'?3:job.agent==='Both'?2:1):2});}
 function recordTurn(j,agent,content,receipt,role){db.turns.push({id:crypto.randomUUID(),jobId:j.id,agent,role,content,receiptId:receipt?.id||null,at:iso(now),receiptSha256:receipt?.sha256||null});event('CHAT_TURN_SAVED',{jobId:j.id,agent,role,receiptId:receipt?.id||null});}
 async function run(j,execute){
  try{await execute();if(j.status==='RUNNING')j.status='COMPLETE';event('JOB_'+j.status,{jobId:j.id,orderId:j.orderId||null});}
  catch(e){j.status='NEEDS_REVIEW';j.error=String(e.message||e).slice(0,300);event('JOB_NEEDS_REVIEW',{jobId:j.id,reason:j.error,uncertainPaidCost:j.receipts.length<j.authorizedCalls,noAutomaticRetry:true});}
  finally{active=null;}
 }
 async function chat({clientRequestId,agent,text,approval,symbol='BTC',interval='5m',focusPositionId=null}={}){
  integrity();safeAgent(agent);text=safeText(text);sym(symbol);if(!['1m','5m','15m','1h','4h','1d'].includes(interval))throw Error('V707_TIMEFRAME_INVALID');
  if(approval!=='AUTHORISE THIS CHAT MODEL COST')throw Error('V707_EXPLICIT_PAID_CHAT_APPROVAL_REQUIRED');if(!isReady())throw Error('V707_HERMES_NOT_CONFIGURED');
  if(typeof clientRequestId!=='string'||!/^v707-[a-f0-9-]{36}$/.test(clientRequestId))throw Error('V707_CLIENT_REQUEST_ID_REQUIRED');
  const old=db.jobs.find(j=>j.id===clientRequestId);if(old)return {id:old.id,status:old.status,duplicate:true};
  if(active)throw Error('V707_ANOTHER_MODEL_REQUEST_ACTIVE');
  const agents=agent==='Both'?['Meridian','Circuit']:agent==='All'?['Meridian','Circuit','Dimon']:[agent];  const j={id:clientRequestId,kind:'CHAT',agent,text,symbol,interval,focusPositionId,status:'RUNNING',createdAt:iso(now),error:null,receipts:[],authorizedCalls:agents.length,authorization:approval,orderId:null};
  active=j.id;register(j,approval);recordTurn(j,'Owner',text,null,'owner');
  setImmediate(()=>void run(j,async()=>{let previous='';for(const a of agents){
   const context=await deskContext({symbol,interval,focusPositionId});
   j.lastContextDigest=context.contextDigest;event('DESK_CONTEXT_SNAPSHOT',{jobId:j.id,agent:a,digest:context.contextDigest,marketStatus:context.quote.status,sourceDigest:context.quote.sourceDigest||null});
   const history=db.turns.filter(t=>t.jobId!==j.id&&['owner','agent'].includes(t.role)).slice(-4).map(t=>`${t.agent}: ${t.content.slice(0,250)}`).join('\n');
   event('HERMES_REQUEST_STARTED',{jobId:j.id,agent:a,mayIncurCost:true,contextDigest:context.contextDigest});
   const r=await hermes(a,`You are ${a}, responding privately to the Owner in Luna Desk's Trading page. ${a==='Dimon'?'You are the CEO. Audit and RE-EVALUATE the requested ACTIVE PAPER TRADE, its entry thesis, current recorded P&L, margin, stops, recent observations and evidence. Give HOLD, REDUCE, CLOSE or REASSESS as advice. Your chat reply cannot mutate the ledger; you may separately ISSUE EXECUTABLE PAPER ORDER TERMS through the authorised board-order process.':'You are a desk specialist: Meridian and Circuit operate as the CEO order-handling desks; you can answer trading or risk questions, but your separate paid approvals are NOT required for CEO board orders. The independent deterministic risk engine still controls execution.'} This authenticated server-side snapshot represents the relevant FINANCIAL CONTENT on the page, not screen pixels. Use it to answer, explicitly cite position/order IDs and differentiate OWNER_MANUAL, AGENT_DIMON_BOARD_ORDER, and historical AGENT_MERIDIAN_CIRCUIT. If a metric is missing or stale, acknowledge it. NEVER claim paper fills are real broker fills. NEVER invent unrealized P&L or source data. No trade can be executed by chat replies.\nSNAPSHOT:${compactContext(context)}\nRECENT CONVERSATION:${history.slice(0,450)}\nOWNER QUESTION:${text}\n${previous?`OTHER COMPLETED DESK ANSWER: ${previous.slice(0,350)}`:''}\nReply with specific, practical evaluation, alternatives and uncertainties.`,j.id);
   j.receipts.push(r);recordTurn(j,a,r.text,r,'agent');previous=r.text;}}));
  return {id:j.id,status:'RUNNING',possiblePaidCalls:agents.length};
 }
 async function mandate({clientRequestId,text,symbol,maxNotionalUsd,maxLeverage,modelApproval,paperApproval,mode}={}){
  integrity();
  text=safeText(text);sym(symbol);if(mode!=='MODE_B_DERIVATIVES')throw Error('V707_EXPLICIT_DERIVATIVES_PAPER_ACCOUNT_REQUIRED');
  if(modelApproval!=='AUTHORISE TWO HERMES MODEL CALLS'||paperApproval!=='AUTHORISE ONE PAPER TRADE IF APPROVED')throw Error('V707_EXPLICIT_DUAL_AGENT_AND_PAPER_AUTH_REQUIRED');
  if(!isReady())throw Error('V707_HERMES_NOT_CONFIGURED');
  if(!Number.isFinite(maxNotionalUsd)||maxNotionalUsd<25||maxNotionalUsd>2500||!Number.isInteger(maxLeverage)||maxLeverage<1||maxLeverage>5)throw Error('V707_OWNER_AGENT_TRADE_CAP_INVALID');
  if(typeof clientRequestId!=='string'||!/^v707-[a-f0-9-]{36}$/.test(clientRequestId))throw Error('V707_CLIENT_REQUEST_ID_REQUIRED');
  const prev=db.jobs.find(j=>j.id===clientRequestId);if(prev)return {id:prev.id,status:prev.status,duplicate:true};
  if(active)throw Error('V707_ANOTHER_MODEL_REQUEST_ACTIVE');
  const account=paper.summary(),audit=paper.audit();if(!account.enabled||account.riskHalt||audit.reconciliation.status!=='RECONCILED')throw Error('V707_PAPER_ACCOUNT_NOT_READY');
  const quote=await market.quote(symbol,{force:true});checkQuote(quote,symbol,now());
  if(!Number.isInteger(quote.maxVenueLeverage)||!Number.isInteger(quote.sizeDecimals)||quote.venueMarginTierVerified!==false)throw Error('V707_INSTRUMENT_NOT_VERIFIED');
  const j={id:clientRequestId,kind:'MANDATE',agent:'Both',symbol,text,status:'RUNNING',createdAt:iso(now),error:null,receipts:[],authorizedCalls:2,
   authorization:{modelApproval,paperApproval,mode,maxNotionalUsd,maxLeverage},entrySourceDigest:quote.sourceDigest,orderId:null,proposal:null,review:null};
  active=j.id;register(j,j.authorization);recordTurn(j,'Owner',text,null,'owner');
  setImmediate(()=>void run(j,async()=>{
   const q=await market.quote(symbol,{force:true});checkQuote(q,symbol,now());
   const summary=paper.summary();const info=`Public ${symbol}-USD-PERP. Verified observed provider ${q.provider}; book timestamp ${q.at}; mark ${q.markPx}; best bid ${q.bid}; best ask ${q.ask}; funding ${q.fundingRate} INDICATIVE; sourceDigest ${q.sourceDigest}. Paper equity ${summary.equityUsd} USD; available margin ${summary.availableMarginUsd}; open positions ${summary.positions.length}. Exchange fills and funding settlements NOT verified. Owner directive ${text}. Only one fictional paper order permitted. Max notional USD ${maxNotionalUsd}; max leverage ${maxLeverage}x (also absolute agent maximum 5x).`;
   event('HERMES_REQUEST_STARTED',{jobId:j.id,agent:'Meridian',mayIncurCost:true});
   const mr=await hermes('Meridian',`You are Meridian, institutional quant agent. Think independently about the owner's trade request; reject when evidence is insufficient. ${info} Return ONLY strict JSON: {"verdict":"NO_TRADE","reason":"at least 12 chars"} OR {"verdict":"TRADE_PROPOSED","side":"LONG","notionalUsd":500,"leverage":2,"stopPct":1,"takePct":2,"reason":"at least 16 chars and explicit rationale; no promise of gains","evidenceRefs":["${q.sourceDigest}"]}. Direction must be LONG/SHORT; if user explicitly requests only LONG/SHORT, do not silently reverse. No tools, no brokerage action.`,j.id);
   j.receipts.push(mr);recordTurn(j,'Meridian',mr.text,mr,'agent');
   const proposal=planValid(structuredJSON(mr.text),{symbol,maxNotionalUsd,maxLeverage,quote:q});j.proposal=proposal;event('MERIDIAN_VALIDATED',{jobId:j.id,receiptId:mr.id,verdict:proposal.verdict});
   if(proposal.verdict==='NO_TRADE'){j.status='NO_TRADE';return;}
   const onlyLong=/\b(?:only\s+long|long\s+only|must\s+long)\b/i.test(text);const onlyShort=/\b(?:only\s+short|short\s+only|must\s+short)\b/i.test(text);
   if((onlyLong&&proposal.side!=='LONG')||(onlyShort&&proposal.side!=='SHORT'))throw Error('V707_AGENT_DIRECTION_DISAGREES_WITH_OWNER_LIMIT');
   const q2=await market.quote(symbol,{force:true});checkQuote(q2,symbol,now());deterministicRisk(paper,q2,proposal,now());
   event('HERMES_REQUEST_STARTED',{jobId:j.id,agent:'Circuit',mayIncurCost:true});
   const cr=await hermes('Circuit',`You are Circuit, INDEPENDENT derivatives risk reviewer. Assess recorded Owner one-shot paper mandate. ${info} Meridian's authenticated proposal: ${JSON.stringify(proposal)}. Latest paper account must satisfy cross margin, freshness and liquidation controls; your opinion cannot override deterministic risk checks. Return ONLY strict JSON {"verdict":"APPROVE" or "BLOCK","reason":"specific substantive explanation at least 16 chars"}. NO exchange action.`,j.id);
   j.receipts.push(cr);recordTurn(j,'Circuit',cr.text,cr,'agent');j.review=circuitValid(structuredJSON(cr.text));event('CIRCUIT_VALIDATED',{jobId:j.id,receiptId:cr.id,verdict:j.review.verdict});
   if(j.review.verdict==='BLOCK'){j.status='BLOCKED';return;}
   // Precisely the message that authorized both the model calls and one paper order is source-of-record.
   const finalQuote=await market.quote(symbol,{force:true});checkQuote(finalQuote,symbol,now());const risk=deterministicRisk(paper,finalQuote,proposal,now());
   const clientOrderId='v707-'+hash(j.id).slice(0,32);j.status='ORDER_SUBMITTING';j.clientOrderId=clientOrderId;event('PAPER_SUBMISSION_CHECKPOINT',{jobId:j.id,clientOrderId,marketSourceDigest:finalQuote.sourceDigest,riskDigest:hash(risk)});
   const link={candidateId:j.id,meetingId:null,origin:'OWNER_DIRECT_CHAT_NO_COMMITTEE',ownerMessageId:j.id,meridianReceiptId:mr.id,
    circuitReceiptId:cr.id,ownerAuthorizationId:j.id,paperAccount:'MODE_B_DERIVATIVES',marketSourceDigest:finalQuote.sourceDigest,riskDigest:hash(risk)};
   const result=paper.submit({symbol,side:proposal.side,type:'MARKET',notionalUsd:proposal.notionalUsd,leverage:proposal.leverage,
    stopPct:proposal.stopPct,takePct:proposal.takePct,clientOrderId},finalQuote,link);
   j.orderId=result.order.id;j.status=result.order.status==='FILLED'?'PAPER_FILLED':'PAPER_PENDING';event('PAPER_ORDER_RECORDED',{jobId:j.id,orderId:j.orderId,status:j.status,
    hypotheticalExecution:true,marketSourceDigest:finalQuote.sourceDigest,originalOwnerAuthorization:j.id});
  }));
  return {id:j.id,status:'RUNNING',possiblePaidCalls:2,paperOnly:true,authorization:j.authorization};
 }
 function audit(){integrity();return {version:'7.0.7',jobs:structuredClone(db.jobs),turns:structuredClone(db.turns),events:structuredClone(db.events),
  digest:db.digest,disclaimer:'Completed model events are app-observed Hermes receipts. Offline fixture receipts are not live. Paper fills are synthetic and not broker fills.'};}
 return {chat,mandate,list,job,audit,integrity,deskContext,setSupervisor(s){if(s&&typeof s.intelligenceSummary==='function')supervisionService=s;},setInstitutionalContext(s){if(s&&typeof s.packetForMeeting==='function')institutionalContextService=s;}};
}
function attach(app,{service}={}){
 if(!service)throw Error('V707_CHAT_SERVICE_REQUIRED');const {localOnly}=require('./hermesGatewayProbe');app.use('/api/trading-agent-chat-v707',localOnly);
 const safe=fn=>async(req,res)=>{try{res.set('Cache-Control','no-store').json(await fn(req));}catch(e){res.status(409).json({error:String(e.message||e).slice(0,280)});}};
 app.get('/api/trading-agent-chat-v707/state',safe(()=>service.list()));
 app.get('/api/trading-agent-chat-v707/context',safe(req=>service.deskContext({symbol:req.query?.symbol||'BTC',interval:req.query?.interval||'5m',focusPositionId:req.query?.focusPositionId||null}))); 
 app.get('/api/trading-agent-chat-v707/jobs/:id',safe(req=>service.job(req.params.id)));
 app.get('/api/trading-agent-chat-v707/audit',safe(()=>service.audit()));
 app.post('/api/trading-agent-chat-v707/message',safe(req=>service.chat(req.body||{})));
 app.post('/api/trading-agent-chat-v707/mandate',safe(req=>service.mandate(req.body||{})));
 return service;
}
module.exports={create,attach,planValid,circuitValid};
