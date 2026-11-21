'use strict';
/** Directive 012 — READ-ONLY institutional evidence/context, authenticated-archive
 * collaboration projection, and idempotent ledger-backed evaluation/memory linking.
 * No broker operations, no paid model calls, no new financial authority.
 */
const crypto=require('node:crypto');
const {localOnly}=require('../hermesGatewayProbe');
const ledgerA=require('./ledgerIntegrityV703');
const roster=require('./contextBuilder').roster;
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const clone=x=>structuredClone(x);
const iso=now=>new Date(now()).toISOString();
const short=(x,n=240)=>String(x??'').slice(0,n);
const modes=['MODE_A_SPOT','MODE_B_DERIVATIVES'];
const TYPES=['RESEARCH_PACKET','COMMITTEE_PACKET','CEO_DECISION_PACKET','TRADING_CANDIDATE_PACKET','POSITION_REVIEW_PACKET','PERFORMANCE_PACKET'];
function create({workflow,committee,execution,legacyExecution,supervisor,spotPaper,perpPaper,alpha,now=Date.now,autoTimer=true,intervalMs=30000}={}){
 if(!workflow?.get||!workflow?.list||!workflow?.linkEvaluation||!committee?.get||!alpha?.recordInstitutionalEvidence||!alpha?.institutionalEvidence||!spotPaper||!perpPaper)throw Error('V820_EXISTING_INSTITUTIONAL_SERVICES_REQUIRED');
 let busy=false,stopped=false,lastAttemptAt=null,lastSuccessAt=null,lastError=null,lastResults=[];
 const paper=mode=>mode==='MODE_A_SPOT'?spotPaper:mode==='MODE_B_DERIVATIVES'?perpPaper:null;
 const workflowRecord=id=>{const r=workflow.get(id);if(!r)throw Error('V820_WORKFLOW_NOT_FOUND');if(r.readerError)throw Error('V820_UPSTREAM_READER_BLOCKED:'+r.readerError);return r;};
 function sourceMeeting(r){if(!r.meetingId)return null;const m=committee.get(r.meetingId);if(!m||m.id!==r.meetingId)throw Error('V820_COMMITTEE_SOURCE_MISSING');return m;}
 function sourceCandidate(r){if(!r.candidate?.id||!modes.includes(r.mode))return null;
  const rows=r.mode==='MODE_A_SPOT'?(legacyExecution?.candidates?.()||legacyExecution?.summary?.().candidates||[]):(execution?.candidateList?.()||[]);
  const c=rows.find(c=>c.id===r.candidate.id);if(!c||c.meetingId!==r.meetingId)throw Error('V820_CANDIDATE_SOURCE_CONFLICT');return c;
 }
 function verifiedTurns(m,asOf=Infinity){if(!m)return [];
  const out=[];for(const phase of ['opening','challenge','response','final'])for(const t of m.rounds?.[phase]||[]){
   if(t.status!=='complete'||!t.messageId||!t.replySha256||shaText(t.text)!==t.replySha256||!Number.isFinite(Date.parse(t.completedAt))||Date.parse(t.completedAt)>asOf)continue;
   out.push({phase,agent:t.agent,receiptId:t.messageId,receiptDigest:t.replySha256,at:t.completedAt,
    direction:t.ballot?.direction||null,confidencePct:t.ballot?.confidence??null,
    thesis:short(t.ballot?.thesis,480),challengeTarget:t.target||null,challenge:short(t.challenge,380),response:short(t.response,380),
    evidenceRefs:t.ballot?.evidenceRefs||[],status:'AUTHENTIC_COMPLETED_ARCHIVE_TURN'});
  }return out;
 }
 function shaText(x){return crypto.createHash('sha256').update(String(x||'')).digest('hex');}
 function availableEvidence(m,asOf){return (m?.evidence?.observations||[]).filter(x=>{
  const when=Date.parse(x.retrievedAt||'');return Number.isFinite(when)&&when<=asOf;
 }).map(x=>({id:x.id,field:x.field,classification:x.status==='VERIFIED'?(x.sourceCategory==='derived-from-historical-ohlcv'?'DERIVED_CALCULATION':'VERIFIED_MARKET_OBSERVATION'):'UNVERIFIED_INFORMATION',
  status:x.status,market:x.market,provider:x.provider||null,sourceDigest:x.sha256||null,observedAt:x.observedAt||null,availableAt:x.retrievedAt,
  sourceUrl:x.sourceUrl||null,summary:short(JSON.stringify(x.data??x.reason??'NO_DATA'),440),marketType:x.field==='funding_rate'||x.field==='open_interest'?'DERIVATIVES_REFERENCE':'SPOT_OR_NON_EXECUTABLE_REFERENCE'}));}
 function memoryFor({symbol,asOf,limit=8}={}){
  const n=Date.parse(asOf);if(!Number.isFinite(n))throw Error('V820_MEMORY_CUTOFF_INVALID');
  const legacy=alpha.overview().memory||[];
  const old=legacy.filter(x=>{const t=Date.parse(x.availableAt||x.createdAt||'');return Number.isFinite(t)&&t<=n&&(!symbol||!x.assetId||x.assetId===symbol.toLowerCase())}).slice(0,limit).map(x=>({id:x.id,category:'STRATEGY_RESEARCH_EVIDENCE',classification:x.status==='VERIFIED_OBSERVATION'?'HISTORICAL_RESEARCH_EVIDENCE':'AGENT_INTERPRETATION',availableAt:x.availableAt||x.createdAt,sourceId:x.evidenceId,observation:short(x.observation,360),limits:'Research-only; not demonstrated edge or paper execution permission'}));
  const institutional=alpha.institutionalEvidence({asOf,limit}).filter(x=>!symbol||!x.symbol||x.symbol===symbol).slice(0,limit).map(x=>({id:x.id,category:'TRADE_EVIDENCE',classification:'SIMULATED_FINANCIAL_RESULT',availableAt:x.availableAt,sourceId:x.closeEventId,
   account:x.account,positionId:x.positionId,paperPnlUsd:x.netPaperPnlUsd,uncertain:x.executionUncertain,limits:'Historical fictional paper result; no predictive efficacy established.'}));
  return [...old,...institutional].sort((a,b)=>String(b.availableAt||'').localeCompare(String(a.availableAt||''))).slice(0,Math.max(1,limit));
 }
 function context(id,{asOf=iso(now)}={}){
  const cutoff=Date.parse(asOf);if(!Number.isFinite(cutoff)||cutoff>now()+1000)throw Error('V820_INVALID_CONTEXT_ASOF');
  const r=workflowRecord(id);if(Number.isFinite(Date.parse(r.createdAt))&&Date.parse(r.createdAt)>cutoff)throw Error('V820_WORKFLOW_NOT_YET_AVAILABLE');
  const m=sourceMeeting(r),c=sourceCandidate(r),isCurrent=cutoff>=now()-1000;
  const turns=verifiedTurns(m,cutoff),evidence=availableEvidence(m,cutoff),completeAt=Date.parse(m?.endedAt||'');
  const completed=!!m&&m.status==='complete'&&Number.isFinite(completeAt)&&completeAt<=cutoff&&turns.length===32&&!!m.decision?.ceoReceiptId;
  const final=turns.filter(t=>t.phase==='final'),ceo=final.find(t=>t.agent==='Dimon'),cio=final.find(t=>t.agent==='Rachel');
  const ceoDecision=completed&&ceo?.receiptId===m.decision.ceoReceiptId&&cio?.receiptId===m.decision.cioReceiptId?{direction:m.decision.direction,confidencePct:m.decision.subjectiveConfidencePct,ceoReceiptId:ceo.receiptId,cioReceiptId:cio.receiptId,source:'AUTHENTIC_COMPLETED_V70_COMMITTEE'}:null;
  const candidate=c&&Number.isFinite(Date.parse(c.createdAt))&&Date.parse(c.createdAt)<=cutoff?{id:c.id,status:isCurrent?c.status:'HISTORICAL_STATUS_UNVERIFIED',orderId:isCurrent?c.orderId||null:null,mode:r.mode,meetingId:c.meetingId}:null;
  const reviews=isCurrent?(r.supervision?.reviews||[]).filter(x=>!x.at||Date.parse(x.at)<=cutoff):[];
  const result={release:'8.2.0',workflowId:r.id,researchCaseId:m?.originationId||m?.agenda?.id||r.originalRequest?.agendaId||null,asOf,source:'READ_ONLY_AUTHORITATIVE_REFERENCES',
   instruction:r.originalRequest?.directive||r.originalRequest?.question||null,instrument:r.originalRequest?.symbol||m?.agenda?.symbol||null,marketRegime:evidence.length?m?.evidence?.marketRegime||'UNKNOWN':'UNVERIFIED_AS_OF_CUTOFF',
   selectedPaperAccount:r.mode,horizon:r.originalRequest?.horizon||m?.agenda?.horizon||null,
   requiredEvidence:evidence,missingEvidence:evidence.filter(x=>x.status!=='VERIFIED').map(x=>x.field).slice(0,30),
   assignedSpecialists:(r.assignedSpecialists||m?.participants||[]).slice(0,30),
   specialistResponsibilities:(r.assignedSpecialists||m?.participants||[]).map(name=>({name,role:roster.find(x=>x.name===name)?.role||'UNVERIFIED',expertise:short(roster.find(x=>x.name===name)?.expertise||'No recorded role',240)})).slice(0,30),
   research:{meetingId:r.meetingId||null,status:completed?'complete':m?'IN_PROGRESS_OR_UNVERIFIED_AS_OF_CUTOFF':'NOT_STARTED',completedTurnCount:turns.length,expectedTurns:32,meetingDigest:completed?m.digest:null,completed},
   collaborativeConclusions:turns.filter(t=>t.phase==='opening'||t.phase==='final').slice(0,16),
   disagreements:completed?final.filter(t=>t.direction!==ceoDecision?.direction).map(t=>({agent:t.agent,direction:t.direction,receiptId:t.receiptId})):[],
   ceoDecision,candidate,
   finance:{paperAccount:r.mode,orderId:isCurrent?r.paper?.orderId||null:null,openPositions:isCurrent?(r.paper?.openPositions||[]):[],closedPositionIds:isCurrent?(r.paper?.closureEvents||[]).filter(x=>x.kind==='CLOSE').map(x=>x.positionId):[],reconciliation:isCurrent?r.paper?.financialReconciliation||'UNVERIFIED':'HISTORICAL_FINANCIAL_STATE_NOT_RECONSTRUCTED',hypotheticalPaperOnly:true},
   supervision:{reviewReferences:reviews.map(x=>({id:x.id,positionId:x.positionId,status:x.status,at:x.at})),actionReferences:isCurrent?(r.supervision?.actions||[]).map(x=>({id:x.id,positionId:x.positionId,ledgerEventId:x.ledgerEventId||null,status:x.status})):[]},
   evaluationReferences:(r.evaluationRefs||[]).filter(x=>Date.parse(x.at)<=cutoff).map(x=>({id:x.id,closeEventId:x.closeEventId,positionId:x.positionId})),
   historicEvidence:memoryFor({symbol:r.originalRequest?.symbol,asOf,limit:6}),
   noNewModelCalls:true,noFinancialMutation:true,noRealExchangeExecution:true};
  result.contextDigest=sha(result);return result;
 }
 function collaboration(id,{asOf=iso(now)}={}){
  const r=workflowRecord(id),m=sourceMeeting(r),cutoff=Date.parse(asOf);if(!Number.isFinite(cutoff)||cutoff>now()+1000)throw Error('V820_COLLABORATION_CUTOFF_INVALID');
  const turns=verifiedTurns(m,cutoff);const out=turns.map(t=>({id:'v820-contrib-'+sha({id:m.id,phase:t.phase,agent:t.agent,receipt:t.receiptId}).slice(0,20),meetingId:m.id,workflowId:id,
    agent:t.agent,type:t.phase==='opening'?'RESEARCH_FINDING':t.phase==='challenge'?'COUNTERARGUMENT':t.phase==='response'?'RESPONSE':'RECOMMENDATION',
    recipient:t.challengeTarget|| (t.phase==='final'?'COMMITTEE':'PEERS'),phase:t.phase,at:t.at,receiptId:t.receiptId,receiptDigest:t.receiptDigest,source:'AUTHENTIC_V70_MEETING',
    evidenceRefs:t.evidenceRefs,content:t.phase==='challenge'?t.challenge:t.phase==='response'?t.response:t.thesis,
    direction:t.direction,confidencePct:t.confidencePct}));
  const addressed=new Set();for(const x of out.filter(x=>x.type==='RESPONSE'))addressed.add(x.agent);
  return {workflowId:id,meetingId:m?.id||null,source:'RECORDED_COMMITTEE_TURNS_NO_NEW_MODEL_CALLS',contributions:out,
   expectedTurns:32,completedTurns:turns.length,missingTurns:m?(m.participants||[]).flatMap(agent=>['opening','challenge','response','final'].filter(phase=>!turns.some(t=>t.agent===agent&&t.phase===phase)).map(phase=>({agent,phase}))):[],
   dissent:out.filter(x=>x.phase==='final').map(x=>({agent:x.agent,direction:x.direction,receiptId:x.receiptId})),
   caveat:'Recorded replies are distinct model outputs; consensus does not establish empirical predictive value.'};
 }
 function packet(id,type,recipient,{asOf=iso(now),limit=16}={}){
  if(!TYPES.includes(type)||typeof recipient!=='string'||recipient.trim().length<2||recipient.length>80)throw Error('V820_PACKET_CONTRACT_INVALID');
  const ctx=context(id,{asOf});if(type==='CEO_DECISION_PACKET'&&!ctx.research.completed)throw Error('V820_CEO_PACKET_REQUIRES_COMPLETE_COMMITTEE');
  if(type==='TRADING_CANDIDATE_PACKET'&&!ctx.candidate)throw Error('V820_TRADING_CANDIDATE_NOT_RECORDED');
  if(type==='POSITION_REVIEW_PACKET'&&!ctx.finance.openPositions.length)throw Error('V820_NO_OPEN_RECORDED_POSITION');
  if(type==='PERFORMANCE_PACKET'&&!ctx.evaluationReferences.length)throw Error('V820_NO_INDEPENDENT_FINANCIAL_EVALUATION_LINK');
  const t={packetType:type,workflowId:id,recipient,asOf,sourceContextDigest:ctx.contextDigest,sourceRefs:[ctx.research.meetingId,ctx.candidate?.id,...ctx.evaluationReferences.map(x=>x.id)].filter(Boolean),
   task:{RESEARCH_PACKET:'Investigate assigned specialist evidence',COMMITTEE_PACKET:'Review peer claims and independent evidence',CEO_DECISION_PACKET:'Review completed committee and CIO decision',TRADING_CANDIDATE_PACKET:'Independently assess opportunity and risk; no auto order',POSITION_REVIEW_PACKET:'Review actual fictional position and current data quality',PERFORMANCE_PACKET:'Review recorded simulation and independent evaluation'}[type],
   market:ctx.instrument,marketRegime:ctx.marketRegime,mode:ctx.selectedPaperAccount,horizon:ctx.horizon,recipientRole:ctx.specialistResponsibilities.find(x=>x.name===recipient)||null,selectedEvidence:ctx.requiredEvidence.slice(0,Math.min(24,Math.max(1,limit))),missingEvidence:ctx.missingEvidence,
   research:ctx.research,ceoDecision:ctx.ceoDecision,candidate:ctx.candidate,
   specialistConclusions:ctx.collaborativeConclusions.slice(0,limit),dissent:ctx.disagreements,
   portfolio:type==='POSITION_REVIEW_PACKET'||type==='PERFORMANCE_PACKET'?ctx.finance:null,
   evaluation:type==='PERFORMANCE_PACKET'?ctx.evaluationReferences:null,
   historicalLessons:ctx.historicEvidence,permissions:{modelCalls:'NOT_AUTHORISED_BY_PACKET',paperOrder:'NOT_AUTHORISED_BY_PACKET'},
   completeness:ctx.research.completed?'COMMITTEE_COMPLETE':'PARTIAL_OR_UNVERIFIED',outputContract:'EXPLICIT_FACT_VS_INTERPRETATION_WITH_SOURCE_IDS'};
  t.packetId='v820-packet-'+sha(t).slice(0,24);return t;
 }

 function packetForMeeting(meetingId,mode,type,recipient){
  const rows=workflow.list().workflows||[];
  const w=rows.find(x=>x.meetingId===meetingId&&x.mode===mode);
  return w?packet(w.id,type,recipient):null;
 }
 function reconciliation(mode){const p=paper(mode);if(!p)throw Error('V820_INVALID_PAPER_ACCOUNT');
  const a=mode==='MODE_B_DERIVATIVES'?p.audit():p.auditLedger();
  const result=mode==='MODE_B_DERIVATIVES'?a.reconciliation:typeof p.reconcile==='function'?p.reconcile():ledgerA.reconcile(a);
  if(!result||result.status!=='RECONCILED')throw Error('V820_LEDGER_NOT_RECONCILED:'+short((result?.errors||[]).join(';'),140));
  if(!Array.isArray(a.events)||!Array.isArray(a.orders)||!Array.isArray(a.positions))throw Error('V820_PAPER_AUDIT_INVALID');
  return {a,result};
 }
 function closedEvidence(r){if(!r.candidate?.id||!modes.includes(r.mode))return [];
  const {a,result}=reconciliation(r.mode),id=r.candidate.id;
  const orders=a.orders.filter(o=>o.researchLink?.candidateId===id&&o.researchLink?.meetingId===r.meetingId);
  if(!orders.length)return [];
  const allowed=new Set(orders.map(o=>o.id));
  const opens=a.events.filter(e=>e.kind==='OPEN'&&allowed.has(e.data?.orderId)&&e.data?.researchLink?.candidateId===id);
  const results=[];
  for(const open of opens){const positionId=open.data.positionId;if(!positionId)continue;
   const events=a.events.filter(e=>e.kind==='CLOSE'&&e.data?.positionId===positionId);
   if(events.length>1)throw Error('V820_DUPLICATE_CLOSURE_EVENT');
   if(a.positions.some(p=>p.id===positionId)&&events.length)throw Error('V820_CLOSED_POSITION_STILL_OPEN');
   if(!events.length)continue;
   const e=events[0];if(!Number.isFinite(Date.parse(e.at))||!e.id)throw Error('V820_INVALID_LEDGER_CLOSE_TIMESTAMP');
   const sourceDigest=sha({event:e,open,mode:r.mode});
   const net=Number.isFinite(e.data?.roundTripNetUsd)?e.data.roundTripNetUsd:null;
   results.push({id:'v820-'+sha({workflowId:r.id,closeEventId:e.id,positionId}).slice(0,24),workflowId:r.id,account:r.mode,candidateId:id,meetingId:r.meetingId,
    positionId,closeEventId:e.id,closedAt:e.at,availableAt:iso(now),sourceDigest,sourceLedger:result.recordDigest||a.stateHash||'RECONCILED_LEDGER_WITHOUT_DIGEST',
    netPaperPnlUsd:net,executionUncertain:!!e.data?.observationGapUncertain||r.mode==='MODE_B_DERIVATIVES'&&e.data?.fundingSettlementVerified!==true,
    supervisionReviewIds:(r.supervision?.reviews||[]).filter(x=>x.positionId===positionId).map(x=>x.id),
    evidenceClass:'SIMULATED_FINANCIAL_RESULT',symbol:r.originalRequest?.symbol||null});
  }return results;
 }
 function reconcileOne(id){const r=workflowRecord(id);if(!r.candidate?.id)return {workflowId:id,status:'AWAITING_TRADE_CANDIDATE',linked:0};
  const closes=closedEvidence(r),result=[];
  for(const e of closes){
   // Reconciled source ledger is read before any derived research-memory write.
   const item=alpha.recordInstitutionalEvidence(e);
   const link=workflow.linkEvaluation(id,{referenceId:e.id,closeEventId:e.closeEventId,positionId:e.positionId,sourceDigest:e.sourceDigest});
   result.push({id:item.id,closeEventId:e.closeEventId,duplicate:!!item.duplicate||!!link.duplicate});
  }
  return {workflowId:id,status:result.length?'EVIDENCE_LINKED':r.paper?.openPositions?.length?'POSITION_OPEN':'NO_VERIFIED_CLOSED_TRADE',linked:result.length,results:result};
 }
 async function tick(){if(busy)return {status:'BUSY'};busy=true;lastAttemptAt=iso(now);
  try{const list=workflow.list().workflows||[],out=[];for(const r of list.slice(0,250)){
   try{out.push(reconcileOne(r.id));}catch(e){out.push({workflowId:r.id,status:'BLOCKED',error:short(e.message)});}
  }
   lastResults=out;lastError=out.find(x=>x.status==='BLOCKED')?.error||null;
   if(!lastError)lastSuccessAt=iso(now);
   return {status:lastError?'DEGRADED':'COMPLETED',checkedAt:lastAttemptAt,results:out,paidModelCalls:0,paperOrders:0};
  }catch(e){lastError=short(e.message);return {status:'BLOCKED',checkedAt:lastAttemptAt,error:lastError,results:[]};}
  finally{busy=false;}
 }
 const timer=autoTimer?setInterval(()=>{if(!stopped)void tick();},intervalMs):null;timer?.unref?.();
 function stop(){stopped=true;if(timer)clearInterval(timer);}
 function diagnostics(){return {release:'8.2.0',source:'READ_ONLY_LIFECYCLE_RECONCILIATION',status:lastError?'DEGRADED':lastSuccessAt?'COMPLETED':'UNVERIFIED',lastAttemptAt,lastSuccessAt,lastError,
  evaluated:lastResults.length,blocked:lastResults.filter(x=>x.status==='BLOCKED').length,backgroundTimerActive:!!timer&&!stopped,
  modelCallsByConnect:0,financialMutationsByConnect:0,noRealExchangeExecution:true};}
 return {context,collaboration,packet,packetForMeeting,memoryFor,reconcileOne,evaluationEvidence:id=>closedEvidence(workflowRecord(id)),tick,diagnostics,stop};
}
function attach(app,{service}={}){
 if(!service)throw Error('V820_CONNECT_SERVICE_REQUIRED');app.use('/api/v820',localOnly);
 const wrap=fn=>async(req,res)=>{try{res.setHeader('Cache-Control','no-store');res.json(await fn(req));}catch(e){res.status(409).json({error:short(e.message)})}};
 app.get('/api/v820/workflows/:id/context',wrap(req=>service.context(req.params.id,{asOf:req.query?.asOf})));
 app.get('/api/v820/workflows/:id/collaboration',wrap(req=>service.collaboration(req.params.id,{asOf:req.query?.asOf})));
 app.get('/api/v820/workflows/:id/packets/:type',wrap(req=>service.packet(req.params.id,req.params.type,String(req.query?.recipient||'Owner'),{asOf:req.query?.asOf})));
 app.get('/api/v820/workflows/:id/evaluation',wrap(req=>service.evaluationEvidence(req.params.id)));
 app.get('/api/v820/memory',wrap(req=>({status:'RECORDED_TIMESTAMP_SAFE_EVIDENCE_ONLY',entries:service.memoryFor({symbol:req.query?.symbol,asOf:req.query?.asOf||new Date().toISOString()})})));
 app.get('/api/v820/diagnostics',wrap(()=>service.diagnostics()));
 app.post('/api/v820/reconcile',wrap(()=>service.tick())); // safe deterministic local evidence linking only; no paid or financial actions
 return service;
}
module.exports={create,attach,TYPES};
