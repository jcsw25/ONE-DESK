'use strict';
/** v7.0.3 — strict provenance bridge: authentic completed committee ->
 *  Owner-approved independent Meridian/Circuit review -> fictional ledger.
 *  No real exchange APIs, no silent retries, no synthetic model receipts.
 */
const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');
const {write}=require('../persistJSON');
const ledger=require('./ledgerIntegrityV703');
const DEFAULT=path.join(__dirname,'..','data','v703-trade-integrity','candidates.json');
const sha=x=>crypto.createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const clone=x=>structuredClone(x);
function create({committee,market,paper,agents,file=DEFAULT,now=Date.now}={}){
 if(!committee||!market||!paper||!agents)throw Error('V703_DEPENDENCIES_REQUIRED');
 fs.mkdirSync(path.dirname(file),{recursive:true});
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{schema:1,candidates:[],events:[]};
 if(db.schema!==1||!Array.isArray(db.candidates)||!Array.isArray(db.events))throw Error('V703_BRIDGE_JOURNAL_INVALID');
 let busy=false,corruption=null;
 function validate(checkStatus=true){let prev='GENESIS';for(const e of db.events){const expect=sha({prev:e.prev,id:e.id,at:e.at,kind:e.kind,data:e.data});if(e.prev!==prev||e.hash!==expect)throw Error('V703_AUDIT_CHAIN_INVALID');prev=e.hash;}
  for(const c of db.candidates){if(c.digest!==sha(c.original))throw Error('V703_CANDIDATE_TAMPERED');const events=db.events.filter(e=>e.data?.candidateId===c.original.id);const last=events.at(-1);if(checkStatus&&last&&last.data.nextStatus!==c.status)throw Error('V703_STATUS_EVENT_MISMATCH');}
  return prev;}
 function save(){write(file,db);}
 function event(kind,data){const prev=validate(false);const e={id:crypto.randomUUID(),at:new Date(now()).toISOString(),kind,data,prev};e.hash=sha({prev:e.prev,id:e.id,at:e.at,kind:e.kind,data:e.data});db.events.push(e);save();}
 function change(c,next,extra={}){c.status=next;c.lastUpdatedAt=new Date(now()).toISOString();event('CANDIDATE_'+next,{candidateId:c.original.id,nextStatus:next,...extra});}
 try{validate();for(const c of db.candidates)if(c.status==='RUNNING'){c.status='NEEDS_REVIEW';event('INTERRUPTED_ON_RESTART',{candidateId:c.original.id,nextStatus:'NEEDS_REVIEW',reason:'Possible paid Hermes call or paper fill; inspect receipts/order ledger before any new request.'});}}catch(e){corruption=e.message;}
 function check(){if(corruption)throw Error('V703_BRIDGE_JOURNAL_BLOCKED:'+corruption);validate();}
 const find=id=>db.candidates.find(c=>c.original.id===id);
 function candidates(){check();return db.candidates.map(c=>({id:c.original.id,meetingId:c.original.meetingId,symbol:c.original.symbol,direction:c.original.direction,confidencePct:c.original.subjectiveConfidencePct,status:c.status,createdAt:c.original.createdAt,jobId:c.jobId||null,orderId:c.orderId||null,error:c.error||null})).reverse();}
 function verifyMeeting(meetingId){const row=committee.get(meetingId);if(!row||row.status!=='complete')throw Error('V703_VERIFIED_COMPLETED_MEETING_REQUIRED');
  if(!row.decision||row.decision.tradeApproved!==false||!['LONG','SHORT'].includes(row.decision.direction))throw Error('V703_CEO_DECISION_INVALID');
  if(!row.evidence||!row.evidence.digest||!row.evidence.observations?.some(o=>o.status==='VERIFIED'))throw Error('V703_VERIFIED_EVIDENCE_REQUIRED');
  if(!Array.isArray(row.participants)||row.participants.length!==8||row.participants.at(-2)!=='Rachel'||row.participants.at(-1)!=='Dimon')throw Error('V703_REQUIRED_ROSTER_ORDER');
  const final=row.participants.map(agent=>row.rounds?.final?.find(t=>t.agent===agent&&t.status==='complete'));
  if(final.some(t=>!t||!t.messageId||!t.ballot||!['LONG','SHORT'].includes(t.ballot.direction)||!Number.isInteger(t.ballot.confidence)||t.ballot.confidence<0||t.ballot.confidence>100||t.replySha256!==sha(t.text)))throw Error('V703_AUTHENTIC_FINAL_BALLOT_REQUIRED');
  const cio=final.at(-2),ceo=final.at(-1);
  if(row.decision.ceoReceiptId!==ceo.messageId||row.decision.cioReceiptId!==cio.messageId||row.decision.direction!==ceo.ballot.direction||row.decision.subjectiveConfidencePct!==ceo.ballot.confidence)throw Error('V703_CEO_CIO_RECEIPT_MISMATCH');
  if(!['BTC','ETH','SOL','DOGE'].includes(row.agenda?.symbol))throw Error('V703_SUPPORTED_PAPER_MARKET_REQUIRED');
  return {row,ceo,cio,final};
 }
 function propose({meetingId,approval}={}){
  check();if(approval!=='CREATE V703 RESEARCH CANDIDATE')throw Error('V703_OWNER_CANDIDATE_APPROVAL_REQUIRED');
  if(typeof meetingId!=='string'||meetingId.length>100)throw Error('V703_MEETING_ID_REQUIRED');
  const existing=db.candidates.find(c=>c.original.meetingId===meetingId);if(existing)return {duplicate:true,...clone(existing.original),status:existing.status};
  const {row,ceo,cio,final}=verifyMeeting(meetingId);
  const original={id:'v703-'+sha(meetingId).slice(0,24),meetingId,caseId:row.originationId||row.agenda?.id||null,
   symbol:row.agenda.symbol,instrument:`${row.agenda.symbol}-USD SYNTHETIC SPOT-REFERENCED`,direction:ceo.ballot.direction,
   subjectiveConfidencePct:ceo.ballot.confidence,committeeVote:{long:row.decision.long,short:row.decision.short,agreementPct:row.decision.agreementPct},
   ceoReceiptId:ceo.messageId,cioReceiptId:cio.messageId,ceoThesis:ceo.ballot.thesis,ceoUncertainty:ceo.ballot.uncertainty,
   supportingEvidenceIds:ceo.ballot.evidenceRefs,sourceDigest:row.evidence.digest,marketRegime:row.evidence.marketRegime||'UNKNOWN',
   evidenceSnapshotAt:row.evidence.asOf||row.createdAt,finishedAt:row.endedAt,decisionArchiveDigest:row.digest,
   marketSnapshot:row.evidence.price||null,forecastHorizon:row.agenda.horizon,
   preview:{entryConditions:'AWAITING_INDEPENDENT_MERIDIAN',stopLoss:'AWAITING_INDEPENDENT_MERIDIAN',takeProfit:'AWAITING_INDEPENDENT_MERIDIAN',riskReward:'UNKNOWN_UNTIL_VALIDATED'},
   finalBallots:final.map(t=>({agent:t.agent,receiptId:t.messageId,replySha256:t.replySha256,direction:t.ballot.direction,confidencePct:t.ballot.confidence})),
   createdAt:new Date(now()).toISOString(),automatedExecution:false,source:'AUTHENTIC_COMPLETED_HERMES_MEETING',ownerApproval:'CREATE V703 RESEARCH CANDIDATE'};
  const c={original,digest:sha(original),status:'READY',jobId:null,orderId:null,error:null};db.candidates.push(c);
  event('CANDIDATE_READY',{candidateId:original.id,nextStatus:'READY',meetingId,decisionArchiveDigest:row.digest});
  return {...clone(original),status:'READY'};
 }
 async function review(id,{approval,paperApproval}={}){
  check();if(busy)throw Error('V703_REVIEW_ALREADY_IN_PROGRESS');const c=find(id);if(!c)throw Error('V703_CANDIDATE_NOT_FOUND');
  if(c.status!=='READY')throw Error('V703_CANDIDATE_NOT_ELIGIBLE_REVIEW_'+c.status);
  if(approval!=='AUTHORISE V703 TWO HERMES RESEARCH AGENTS'||paperApproval!=='AUTHORISE V703 FICTIONAL PAPER EXECUTION')throw Error('V703_SEPARATE_OWNER_MODEL_AND_PAPER_APPROVALS_REQUIRED');
  const {row}=verifyMeeting(c.original.meetingId);if(row.digest!==c.original.decisionArchiveDigest)throw Error('V703_MEETING_CHANGED_AFTER_CANDIDATE_CREATION');
  const time=Date.parse(c.original.finishedAt);if(!Number.isFinite(time)||now()-time>15*60*1000||time>now()+10000)throw Error('V703_RESEARCH_SNAPSHOT_TOO_OLD_START_NEW_MEETING');
  const risk=ledger.reconcile(paper.auditLedger());if(risk.status!=='RECONCILED')throw Error('V703_LEDGER_RECONCILIATION_BLOCKED');
  if(!paper.summary().enabled)throw Error('V703_ENABLE_FICTIONAL_PAPER_MODE_FIRST');
  const reviewAt=new Date(now()).toISOString();const authorizationId=crypto.randomUUID();busy=true;
  change(c,'RUNNING',{authorizationId,reviewAt,modelCallAllowance:2,paperPermission:true});
  try{
   const context={candidateId:id,meetingId:c.original.meetingId,direction:c.original.direction,confidencePct:c.original.subjectiveConfidencePct,
    evidenceDigest:c.original.sourceDigest,decisionReceiptId:c.original.ceoReceiptId,ownerAuthorizationId:authorizationId,thesis:c.original.ceoThesis};
   const job=await agents.start({symbol:c.original.symbol,approval:'RUN TWO HERMES PAPER AGENTS'},{researchContext:context});
   c.jobId=job.id||null;c.orderId=job.orderId||null;c.error=job.error||null;
   // Use the actual paper ledger as the authority; a crashed bridge must never create duplicate orders.
   const matching=paper.auditLedger().orders.filter(o=>o.researchLink?.candidateId===id);
   if(matching.length>1)throw Error('V703_DUPLICATE_CANDIDATE_ORDERS_DETECTED');
   if(job.orderId&&(!matching.length||matching[0].id!==job.orderId))throw Error('V703_JOB_LEDGER_ORDER_MISMATCH');
   const next=job.status==='PAPER_FILLED'?'PAPER_FILLED':job.status==='NO_TRADE'?'NO_TRADE':job.status==='BLOCKED'?'BLOCKED':'NEEDS_REVIEW';
   change(c,next,{jobId:c.jobId,orderId:c.orderId,jobStatus:job.status,error:c.error});
   return {candidateId:id,status:c.status,job:clone(job),paperOrderId:c.orderId||null};
  }catch(e){c.error=String(e.message||e).slice(0,300);change(c,'NEEDS_REVIEW',{reason:c.error,paidOutcomeMayBeUnknown:true});return {candidateId:id,status:'NEEDS_REVIEW',error:c.error,noAutomaticRetry:true};}
  finally{busy=false;}
 }
 function reconcileCandidate(id,{approval}={}){
  check();if(approval!=='RECONCILE V703 WITHOUT MODEL CALLS')throw Error('V703_OWNER_RECONCILIATION_APPROVAL_REQUIRED');
  if(busy)throw Error('V703_REVIEW_IN_PROGRESS');const c=find(id);if(!c)throw Error('V703_CANDIDATE_NOT_FOUND');
  if(c.status!=='NEEDS_REVIEW')return {candidateId:id,status:c.status,changed:false,modelCalls:0};
  const jobs=agents.jobs().filter(j=>j.researchCandidateId===id);const matching=paper.auditLedger().orders.filter(o=>o.researchLink?.candidateId===id);
  if(matching.length>1||jobs.length>1)throw Error('V703_AMBIGUOUS_DUPLICATE_RESEARCH_ATTEMPTS');
  const job=jobs[0];if(!job||!['PAPER_FILLED','NO_TRADE','BLOCKED'].includes(job.status))return {candidateId:id,status:'NEEDS_REVIEW',changed:false,modelCalls:0,reason:'No authoritative completed job found; do not replay or infer missing paid work.'};
  if(job.status==='PAPER_FILLED'){
   if(matching.length!==1||matching[0].id!==job.orderId||job.comments?.length!==2||job.comments.some(a=>!a.receipt?.id||!a.hash))throw Error('V703_CANNOT_RECONCILE_UNVERIFIED_AGENT_ORDER');
  }else if(matching.length)throw Error('V703_REJECTED_AGENT_JOB_HAS_UNEXPECTED_ORDER');
  c.jobId=job.id;c.orderId=job.orderId||null;c.error=job.error||null;
  change(c,job.status,{jobId:c.jobId,orderId:c.orderId,from:'OFFLINE_RECEIPT_RECONCILIATION',zeroModelCalls:true});
  return {candidateId:id,status:c.status,changed:true,modelCalls:0,orderId:c.orderId};
 }
 function audit(id){check();const c=find(id);if(!c)throw Error('V703_CANDIDATE_NOT_FOUND');const account=paper.auditLedger();const matches=account.orders.filter(o=>o.researchLink?.candidateId===id);const linkedPositions=account.positions.filter(p=>p.researchLink?.candidateId===id);
  const linkedEvents=account.events.filter(e=>e.data?.researchLink?.candidateId===id||(matches.some(o=>e.data?.orderId===o.id)));
  const agentJobs=agents.jobs().filter(j=>j.researchCandidateId===id);
  return {candidate:clone(c.original),status:c.status,candidateDigest:c.digest,review:{jobId:c.jobId,error:c.error},agentJobs,orders:matches,positions:linkedPositions,financialEvents:linkedEvents,
   executionChain:db.events.filter(e=>e.data?.candidateId===id),source:'PAPER SIMULATION; NO REAL EXCHANGE FILLS',unlinkedHistoricalOrders:account.orders.filter(o=>!o.researchLink).length,
   limitations:['The source meeting provides a research direction only, not execution authority.','Only authentic completed Hermes receipts and Owner permission can produce a paper order.','Spot-referenced synthetic fills may not reproduce actual derivatives execution.']};
 }
 function summary(){check();const account=paper.auditLedger(),reconciliation=ledger.reconcile(account);return {version:'7.0.3',bridgeStatus:busy?'RUNNING':'IDLE',candidates:candidates(),ledgerReconciliation:reconciliation,
  performance:ledger.performance(account),paper: {enabled:account.enabled,balanceUsd:account.balanceUsd,equityUsd:account.paperEquityUsd,openPositions:account.positions.length,orders:account.orders.length,marginMode:account.marginMode},
  realTrading:'DISABLED',liveHermesAcceptance:'PENDING_OWNER_WINDOWS_VERIFICATION',marketType:'Coinbase spot-referenced synthetic leverage; not real Coinbase/Binance derivatives'};}
 return {propose,review,reconcileCandidate,summary,audit,candidates,verify:check};
}
function attach(app,{committee,terminal,service}={}){
 const {localOnly}=require('../hermesGatewayProbe');const src=service||create({committee,market:terminal.market,paper:terminal.paper,agents:terminal.agents});
 app.use('/api/v703',localOnly);const safe=fn=>async(req,res)=>{try{res.set('Cache-Control','no-store').json(await fn(req));}catch(e){res.status(409).json({error:String(e.message||e).slice(0,250)});}};
 app.get('/api/v703/status',safe(()=>src.summary()));
 app.get('/api/v703/candidates',safe(()=>src.candidates()));
 app.post('/api/v703/candidates',safe(req=>src.propose(req.body||{})));
 app.post('/api/v703/candidates/:id/review',safe(req=>src.review(req.params.id,req.body||{})));
 app.get('/api/v703/candidates/:id/audit',safe(req=>src.audit(req.params.id)));
 app.post('/api/v703/candidates/:id/reconcile',safe(req=>src.reconcileCandidate(req.params.id,req.body||{})));
 app.get('/api/v703/ledger/reconcile',safe(()=>src.summary().ledgerReconciliation));
 app.get('/api/v703/performance',safe(()=>src.summary().performance));
 return src;
}
module.exports={create,attach};
