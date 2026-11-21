'use strict';
/** Directive 011 — research-to-financial-outcome evidence coordinator.
 * It owns ONLY workflow metadata, not Hermes sessions, committee evidence,
 * candidate reviews, paper orders, positions, or accounting. No model calls
 * are launched except an explicitly Owner-approved committee.run at creation.
 * Automatic follow-up may create ONLY an explicitly consented, non-trading
 * research candidate. Existing authority and risk gates remain unchanged.
 */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {write}=require('../persistJSON');
const {localOnly}=require('../hermesGatewayProbe');
const DEFAULT=path.join(__dirname,'..','data','v810-workflows','journal.json');
const digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const copy=x=>structuredClone(x);
const stamp=now=>new Date(now()).toISOString();
const STATES=new Set(['CREATED','READY','RUNNING','WAITING_FOR_AGENT','WAITING_FOR_OWNER','COMPLETED','BLOCKED','FAILED','INTERRUPTED','NEEDS_REVIEW']);
const ACCOUNTS=new Set(['NONE','MODE_A_SPOT','MODE_B_DERIVATIVES']);
const trunc=(x,max=260)=>String(x??'').slice(0,max);
function create({committee,execution,legacyExecution=null,supervisor=null,spotPaper=null,perpPaper=null,now=Date.now,file=DEFAULT,autoTimer=true,intervalMs=7000}={}){
 if(!committee||!execution||!committee.run||!committee.get||!committee.status||!execution.propose||!execution.candidateList)throw Error('V810_ORIGINAL_SERVICES_REQUIRED');
 fs.mkdirSync(path.dirname(file),{recursive:true});
 const fresh=()=>({schema:1,createdAt:stamp(now),records:[],events:[]});
 let db,corrupt=null,working=false,stopped=false;
 const syncInflight=new Map();
 try{db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):fresh();}
 catch(error){db=fresh();corrupt='V810_WORKFLOW_JOURNAL_UNREADABLE:'+trunc(error.message);}
 function check(skipCurrentState=false){if(corrupt)throw Error('V810_WORKFLOW_PERSISTENCE_BLOCKED:'+corrupt);
  if(db.schema!==1||!Array.isArray(db.records)||!Array.isArray(db.events))throw Error('V810_WORKFLOW_JOURNAL_SCHEMA_INVALID');
  let prev='GENESIS';for(const [i,e] of db.events.entries()){
   if(e.seq!==i+1||e.prev!==prev||e.hash!==digest({seq:e.seq,prev:e.prev,at:e.at,type:e.type,workflowId:e.workflowId,details:e.details,stateDigest:e.stateDigest}))throw Error('V810_WORKFLOW_EVENT_CHAIN_CORRUPT');
   prev=e.hash;
  }
  if(!skipCurrentState&&db.events.length&&db.events.at(-1).stateDigest!==digest(db.records))throw Error('V810_WORKFLOW_JOURNAL_STATE_TAMPERED');
  for(const r of db.records)if(!r.id||!STATES.has(r.status)||!ACCOUNTS.has(r.mode))throw Error('V810_WORKFLOW_RECORD_INVALID');
 }
 function commit(type,id,details={}){
  check(true);const e={seq:db.events.length+1,prev:db.events.at(-1)?.hash||'GENESIS',at:stamp(now),type,workflowId:id,details:copy(details),stateDigest:digest(db.records)};
  e.hash=digest({seq:e.seq,prev:e.prev,at:e.at,type:e.type,workflowId:e.workflowId,details:e.details,stateDigest:e.stateDigest});
  db.events.push(e);
  try{write(file,db);}catch(error){corrupt=trunc(error.message);throw Error('V810_WORKFLOW_PERSISTENCE_FAILED:'+corrupt);}
 }
 // Running operations may be uncertain on restart. This coordinator never
 // re-dispatches paid work or submits paper financial mutations.
 try{check();for(const r of db.records){if(['CREATED','RUNNING'].includes(r.status)&&!r.meetingId){r.status='NEEDS_REVIEW';r.stage='MEETING_DISPATCH_UNCERTAIN';r.error='Application restarted after research-dispatch intent; inspect committee journal before attempting another paid meeting';r.updatedAt=stamp(now);commit('RESTART_DISPATCH_UNCERTAIN',r.id);}
  if(r.stage==='CANDIDATE_DISPATCHING'){r.status='NEEDS_REVIEW';r.error='Restart while candidate creation outcome was uncertain; reconcile with the original candidate journal';r.updatedAt=stamp(now);commit('RESTART_CANDIDATE_UNCERTAIN',r.id);}
  if(['TRADING_REVIEW_DISPATCH_INTENT','PAPER_ORDER_DISPATCH_INTENT'].includes(r.stage)){
   const kind=r.stage==='TRADING_REVIEW_DISPATCH_INTENT'?'reviewIntent':'paperIntent';
   if(r[kind])r[kind].status='NEEDS_REVIEW';r.status='NEEDS_REVIEW';r.error='Restart interrupted a potentially billed review or fictional order; inspect the authoritative source journal before any new action';r.updatedAt=stamp(now);
   commit('RESTART_EXTERNAL_DISPATCH_UNCERTAIN',r.id,{kind});
  }
 }}catch(e){corrupt=trunc(e.message);}
 const byId=id=>db.records.find(r=>r.id===id);
 const records=()=>{check();return db.records.map(publicRecord).reverse();};
 const eventLog=id=>{check();return db.events.filter(e=>e.workflowId===id).map(copy);};
 function candidateRows(mode){try{
  if(mode==='MODE_B_DERIVATIVES')return execution.candidateList();
  if(mode==='MODE_A_SPOT')return legacyExecution?.candidates?.()||legacyExecution?.summary?.().candidates||[];
  return [];
 }catch(e){throw Error('V810_CANDIDATE_JOURNAL_UNAVAILABLE:'+trunc(e.message));}}
 function actualCandidate(row){if(!row?.meetingId||row.mode==='NONE')return null;
  return candidateRows(row.mode).find(c=>c.meetingId===row.meetingId)||null;
 }
 function paperEvidence(row,c){
  if(!c)return null;
  const paper=row.mode==='MODE_A_SPOT'?spotPaper:perpPaper;
  if(!paper||!paper.summary)return {status:'UNVERIFIED',reason:'PAPER_READER_NOT_CONNECTED'};
  const s=paper.summary();if(!Array.isArray(s.orders)||!Array.isArray(s.positions))throw Error('V810_PAPER_ACCOUNT_CONTRACT_INVALID');
  const order=s.orders.find(o=>o.id===c.orderId||(o.researchLink?.candidateId===c.id));
  const positions=s.positions.filter(p=>p.researchLink?.candidateId===c.id||(order&&p.orderId===order.id));
  const audit=typeof paper.audit==='function'?paper.audit():typeof paper.auditLedger==='function'?paper.auditLedger():null;
  const events=Array.isArray(audit?.events)?audit.events:[];
  const linked=events.filter(e=>e?.data?.researchLink?.candidateId===c.id||(order&&e?.data?.orderId===order.id));
  const openedIds=[...new Set(linked.filter(e=>e.kind==='OPEN').map(e=>e.data?.positionId).filter(Boolean))];
  const closures=events.filter(e=>['CLOSE','REDUCE'].includes(e.kind)&&openedIds.includes(e.data?.positionId));
  const reconciled=(row.mode==='MODE_A_SPOT'&&typeof paper.reconcile==='function'?paper.reconcile()?.status:audit?.reconciliation?.status)==='RECONCILED';
  return {status:order?'ORDER_RECORDED':'NO_ORDER_RECORDED',orderId:order?.id||null,orderStatus:order?.status||null,
   openPositions:positions.map(p=>({id:p.id,side:p.side,symbol:p.symbol,quantity:p.quantity??null})),
   openedPositionIds:openedIds,closureEvents:closures.map(e=>({id:e.id,at:e.at,kind:e.kind,positionId:e.data.positionId})),
   financialReconciliation:reconciled?'RECONCILED':'UNVERIFIED',
   reference:'AUTHORITATIVE_EXISTING_PAPER_LEDGER',notRealExchangeExecution:true};
 }
 function publicRecord(r){
  let candidate=null,paper=null,readerError=null;
  try{candidate=actualCandidate(r);if(candidate)paper=paperEvidence(r,candidate);}catch(e){readerError=trunc(e.message);}
  const effectiveStatus=readerError?'BLOCKED':r.status;
  let meeting=null,supervision=null;
  try{if(r.meetingId)meeting=committee.get(r.meetingId);}catch(e){readerError=trunc(e.message);}
  try{if(supervisor?.state){const state=supervisor.state();const ids=new Set(paper?.openedPositionIds||[]);
    supervision={reviews:(state.reviews||[]).filter(x=>ids.has(x.positionId)&&x.account===r.mode).map(x=>({id:x.id,positionId:x.positionId,at:x.createdAt||x.at||null,status:x.status||null})),
     actions:(state.actions||[]).filter(x=>ids.has(x.positionId)&&x.account===r.mode).map(x=>({id:x.id,positionId:x.positionId,status:x.status,ledgerEventId:x.ledgerEventId||null}))};
   }}catch(e){readerError=trunc(e.message);}
  const lifecycle=[
   {stage:'RESEARCH_TASK',status:'RECORDED',reference:r.id},
   {stage:'INVESTMENT_COMMITTEE',status:meeting?.status==='complete'?'COMPLETED':meeting?.status||'UNVERIFIED',reference:r.meetingId},
   {stage:'DIMON_RESEARCH_DECISION',status:meeting?.decision?.ceoReceiptId?'RECORDED':'UNVERIFIED',reference:meeting?.decision?.ceoReceiptId||null},
   {stage:'TRADING_CANDIDATE',status:candidate?'RECORDED':'PENDING',reference:candidate?.id||null},
   {stage:'CEO_PAPER_DIRECTIVE',status:candidate?.status==='CEO_ORDER_READY'?'RECORDED_DIMON_DIRECTIVE':candidate?.status==='RISK_APPROVED'?'LEGACY_RISK_APPROVED':candidate?.status||'PENDING',reference:candidate?.id||null},
   {stage:'PAPER_ORDER',status:paper?.status||'NOT_RECORDED',reference:paper?.orderId||null},
   {stage:'POSITION_MONITORING',status:paper?.openPositions?.length?'POSITION_RECORDED':'UNVERIFIED',reference:paper?.openPositions?.map(x=>x.id)||[]},
   {stage:'DIMON_REASSESSMENT',status:supervision?.reviews?.length?'RECORDED':'NOT_RECORDED',reference:supervision?.reviews?.map(x=>x.id)||[]},
   {stage:'POSITION_MANAGEMENT',status:supervision?.actions?.some(x=>x.status==='RECORDED')?'FINANCIAL_EVENT_RECORDED':'NOT_RECORDED',reference:supervision?.actions?.map(x=>x.id)||[]},
   {stage:'CLOSE',status:paper?.closureEvents?.some(x=>x.kind==='CLOSE')?'RECORDED':'NOT_RECORDED',reference:paper?.closureEvents?.map(x=>x.id)||[]},
   {stage:'PERFORMANCE_EVALUATION',status:r.evaluationRefs?.length?'RECORDED_SOURCE_LINK':'NOT_INDEPENDENTLY_LINKED',reference:r.evaluationRefs?.map(x=>x.id)||null}
  ];
  return {...copy(r),status:readerError?'BLOCKED':effectiveStatus,
   candidate:candidate?{id:candidate.id,status:candidate.status,orderId:candidate.orderId||null}:null,paper,supervision,lifecycle,
   readerError,modelCallsByCoordinator:0,fictionalOrdersByCoordinator:0,
   limitations:'Candidate reviews, paper orders, Dimon supervision, and performance remain authoritative in their original services. Missing evidence stays unverified.'};
 }
 function list(){return {release:'8.2.0',paperOnly:true,realMoneyExecution:'DISABLED',at:stamp(now),workflows:records(),
  counts:db.records.reduce((out,r)=>(out[r.status]=(out[r.status]||0)+1,out),{}),
  note:'Only the explicit Owner-approved meeting and optional already-consented research-candidate handoff may be initiated here. No automatic paid review or order.'};}
 function get(id){check();const r=byId(id);if(!r)return null;return {...publicRecord(r),events:eventLog(id)};}
 function set(r,status,stage,details={}){
  r.status=status;r.stage=stage;r.updatedAt=stamp(now);if(details.error!==undefined)r.error=trunc(details.error);commit('STAGE_'+stage,r.id,details);
 }
 async function start({requestId,agendaId,directive='',horizon='',focus=[],constraints='',mode='NONE',autoHandoff=false,
  maxCalls=0,approval='',candidateApproval=''}={}){
  check();if(typeof requestId!=='string'||!/^[-a-zA-Z0-9]{16,90}$/.test(requestId))throw Error('V810_STABLE_REQUEST_ID_REQUIRED');
  const prior=db.records.find(r=>r.requestId===requestId);
  if(prior)return {duplicate:true,workflow:publicRecord(prior)}; // No repeat paid dispatch even if prior attempt uncertain.
  if(approval!=='AUTHORISE V7 32 RESEARCH CALLS'||maxCalls!==32)throw Error('V810_32_CALL_OWNER_APPROVAL_REQUIRED');
  if(!ACCOUNTS.has(mode)||typeof autoHandoff!=='boolean'||(autoHandoff&&mode==='NONE'))throw Error('V810_EXPLICIT_ACCOUNT_MODE_REQUIRED');
  if(autoHandoff&&candidateApproval!=='CREATE V705 RESEARCH CANDIDATE')throw Error('V810_CANDIDATE_HANDOFF_CONSENT_REQUIRED');
  if(typeof directive!=='string'||directive.length>900||typeof constraints!=='string'||constraints.length>400||typeof horizon!=='string'||horizon.length>120||!Array.isArray(focus)||focus.length>10||focus.some(x=>typeof x!=='string'||x.length>100))throw Error('V810_RESEARCH_INPUT_INVALID');
  const a=committee.status().agendas.find(a=>a.id===agendaId);if(!a)throw Error('V810_EXISTING_AGENDA_REQUIRED');
  const combined=[directive,focus.length?'Focus: '+focus.join('; '):'',constraints?'Constraints: '+constraints:'',horizon?'Owner horizon: '+horizon:''].filter(Boolean).join('\n');
  if(combined.length>900)throw Error('V810_RESEARCH_CONTEXT_TOO_LONG');
  const r={id:'v810-'+crypto.randomUUID(),requestId,createdAt:stamp(now),updatedAt:stamp(now),status:'CREATED',stage:'RESEARCH_DISPATCH_INTENT',error:null,
   originalRequest:{agendaId,question:a.question,symbol:a.symbol,existingAgendaHorizon:a.horizon,directive:combined,focus:copy(focus),constraints,horizon:horizon||a.horizon},
   assignedSpecialists:[],mode,autoHandoff,approvals:{committee32Calls:true,candidateOnly:autoHandoff,paperExecution:false},meetingId:null,candidateId:null,
   observation:'No paid model or paper order has been dispatched by the workflow journal.'};
  db.records.push(r);commit('OWNER_APPROVED_RESEARCH_DISPATCH_INTENT',r.id,{requestId,agendaId,mode,autoHandoff,potentialModelCalls:32});
  try{
   const result=await committee.run({agendaId,directive:combined,maxCalls:32,approval:'AUTHORISE V7 32 RESEARCH CALLS'});
   if(!result?.accepted||!result.id)throw Error('V810_COMMITTEE_DID_NOT_CONFIRM_DISPATCH');
   r.meetingId=result.id;r.assignedSpecialists=committee.get(result.id)?.participants||[];
   set(r,'WAITING_FOR_AGENT','COMMITTEE_IN_PROGRESS',{meetingId:r.meetingId,assignedAgents:r.assignedSpecialists.length});
   return {duplicate:false,workflow:publicRecord(r),accepted:true,meetingId:r.meetingId};
  }catch(e){
   // An error during dispatch may have an unknown provider outcome. Do not retry.
   set(r,'NEEDS_REVIEW','MEETING_DISPATCH_UNCERTAIN',{error:trunc(e.message)});
   return {accepted:false,workflow:publicRecord(r),error:'V810_RESEARCH_DISPATCH_NOT_CONFIRMED',detail:trunc(e.message),neverAutoRetry:true};
  }
 }
 async function syncInternal(id,{createCandidate=false,approval=''}={}){
  check();const r=byId(id);if(!r)throw Error('V810_WORKFLOW_NOT_FOUND');
  if(!r.meetingId)return publicRecord(r); // Uncertain dispatch: no guessing meeting ID.
  const meeting=committee.get(r.meetingId);
  if(!meeting){set(r,'NEEDS_REVIEW','MEETING_NOT_FOUND',{error:'Original committee journal does not contain the meeting ID'});return publicRecord(r);}
  if(['interrupted','blocked','needs_review','cancelled'].includes(meeting.status)){
   if(r.stage!=='COMMITTEE_NEEDS_REVIEW'||r.error!==trunc(meeting.error))set(r,'NEEDS_REVIEW','COMMITTEE_NEEDS_REVIEW',{error:meeting.error||meeting.status});return publicRecord(r);
  }
  if(meeting.status!=='complete'||!meeting.decision?.ceoReceiptId||!meeting.decision?.cioReceiptId){
   if(!['COMMITTEE_IN_PROGRESS','WAITING_FOR_AGENT'].includes(r.stage))set(r,'WAITING_FOR_AGENT','COMMITTEE_IN_PROGRESS');
   return publicRecord(r);
  }
  if(r.status==='NEEDS_REVIEW'&&r.stage==='CANDIDATE_DISPATCH_UNCERTAIN'){
   const found=actualCandidate(r);
   if(found){r.candidateId=found.id;r.error=null;set(r,'WAITING_FOR_OWNER','TRADING_AGENT_REVIEW_REQUIRED',{candidateId:found.id,reconciledExisting:true});}
   return publicRecord(r);
  }
  if(r.stage==='CANDIDATE_DISPATCHING'){const found=actualCandidate(r);if(found){r.candidateId=found.id;set(r,'WAITING_FOR_OWNER','TRADING_AGENT_REVIEW_REQUIRED',{candidateId:found.id});}else set(r,'NEEDS_REVIEW','CANDIDATE_DISPATCH_UNCERTAIN',{error:'Inspect existing candidate journal; no automatic re-dispatch'});return publicRecord(r);}
  const candidate=actualCandidate(r);
  // Never erase an unknown paid-model or financial dispatch merely because
  // the source still displays the old READY/RISK_APPROVED candidate status.
  if(r.reviewIntent&&['NEEDS_REVIEW','INTENT_RECORDED'].includes(r.reviewIntent.status)
    && candidate&&['READY','RUNNING'].includes(candidate.status)){
   if(r.stage!=='TRADING_REVIEW_OUTCOME_UNCERTAIN')set(r,'NEEDS_REVIEW','TRADING_REVIEW_OUTCOME_UNCERTAIN',{error:'Original Hermes review outcome unconfirmed. Inspect the original candidate journal; never auto-repeat.'});
   return publicRecord(r);
  }
  if(r.paperIntent&&['NEEDS_REVIEW','INTENT_RECORDED'].includes(r.paperIntent.status)
    && candidate&&!['PAPER_FILLED','PAPER_PENDING'].includes(candidate.status)){
   if(r.stage!=='PAPER_ORDER_OUTCOME_UNCERTAIN')set(r,'NEEDS_REVIEW','PAPER_ORDER_OUTCOME_UNCERTAIN',{error:'Original paper-order outcome unconfirmed. Reconcile source ledger before any new attempt.'});
   return publicRecord(r);
  }
  if(candidate){
   let progress='TRADING_AGENT_REVIEW_REQUIRED',workflowStatus='WAITING_FOR_OWNER';
   if(candidate.status==='RUNNING'||candidate.status==='CEO_RUNNING'){progress=candidate.status==='CEO_RUNNING'?'DIMON_DIRECTIVE_IN_PROGRESS':'LEGACY_AGENT_REVIEW_IN_PROGRESS';workflowStatus='WAITING_FOR_AGENT';}
   else if(candidate.status==='RISK_APPROVED'||candidate.status==='CEO_ORDER_READY')progress='OWNER_PAPER_APPROVAL_REQUIRED';
   else if(['PAPER_FILLED','PAPER_PENDING','ORDER_SUBMITTING'].includes(candidate.status)){
    const paper=paperEvidence(r,candidate);
    progress=paper?.openPositions?.length?'POSITION_MONITORING':'PAPER_ORDER_RECORDED';
    workflowStatus='READY';
   }
   else if(['NO_TRADE','BLOCKED','NEEDS_REVIEW'].includes(candidate.status)){
    progress='TRADING_REVIEW_TERMINATED';workflowStatus='NEEDS_REVIEW';
   }
   if(r.candidateId!==candidate.id||r.stage!==progress||r.status!==workflowStatus){
    r.candidateId=candidate.id;r.error=null;set(r,workflowStatus,progress,{candidateId:candidate.id,candidateStatus:candidate.status,existing:true});
   }return publicRecord(r);
  }
  if(!r.autoHandoff&&!createCandidate){if(r.stage!=='RESEARCH_COMPLETED_AWAITING_HANDOFF')set(r,'WAITING_FOR_OWNER','RESEARCH_COMPLETED_AWAITING_HANDOFF',{meetingId:r.meetingId,ceoReceipt:meeting.decision.ceoReceiptId});return publicRecord(r);}
  if(r.mode==='NONE')throw Error('V810_PAPER_ACCOUNT_NOT_SELECTED');
  if(createCandidate&&approval!=='CREATE V705 RESEARCH CANDIDATE')throw Error('V810_CANDIDATE_APPROVAL_REQUIRED');
  if(r.stage==='CANDIDATE_DISPATCH_UNCERTAIN'&&!createCandidate)return publicRecord(r);
  r.error=null;set(r,'RUNNING','CANDIDATE_DISPATCHING',{meetingId:r.meetingId,mode:r.mode,financialMutation:false,paidModelCalls:0});
  try{
   const result=await execution.propose({meetingId:r.meetingId,mode:r.mode,approval:'CREATE V705 RESEARCH CANDIDATE'});
   const candidateId=result?.original?.id||result?.candidate?.id||result?.id||result?.candidateId||actualCandidate(r)?.id;
   if(!candidateId)throw Error('V810_CANDIDATE_RESULT_UNCONFIRMED');
   r.candidateId=candidateId;r.error=null;set(r,'WAITING_FOR_OWNER','TRADING_AGENT_REVIEW_REQUIRED',{candidateId,mode:r.mode,modelCalls:0,paperOrders:0});
  }catch(e){set(r,'NEEDS_REVIEW','CANDIDATE_DISPATCH_UNCERTAIN',{error:'Candidate not confirmed: '+trunc(e.message)});}
  return publicRecord(r);
 }
 async function sync(id,options={}){
  if(syncInflight.has(id))return syncInflight.get(id);
  const promise=syncInternal(id,options);syncInflight.set(id,promise);
  try{return await promise;}finally{if(syncInflight.get(id)===promise)syncInflight.delete(id);}
 }

 /** Explicitly authorised paid agent review. Original services own Hermes
  * receipts, billing uncertainty, risk checks and resulting candidate status.
  * This coordinator records intention BEFORE dispatch and never auto-retries.
  */
 async function reviewCandidate(id,{requestId,approval='',paperApproval='',mode}={}){
  check();const r=byId(id);if(!r||!r.candidateId)throw Error('V810_CANDIDATE_REQUIRED');
  if(mode!==r.mode)throw Error('V810_ACCOUNT_MODE_MISMATCH');
  if(typeof requestId!=='string'||!/^[-a-zA-Z0-9]{16,90}$/.test(requestId))throw Error('V810_STABLE_REVIEW_REQUEST_ID_REQUIRED');
  if(r.reviewIntent)return {duplicate:true,workflow:publicRecord(r),reviewIntent:copy(r.reviewIntent),mayHaveIncurredCost:true,noAutomaticRetry:true};
  const c=actualCandidate(r);if(!c||c.id!==r.candidateId||c.status!=='READY')throw Error('V810_ORIGINAL_CANDIDATE_NOT_REVIEW_READY');
  const ceoDirect=r.mode==='MODE_B_DERIVATIVES'&&approval==='AUTHORISE ONE DIMON HERMES ORDER CALL';
  if(r.mode==='MODE_B_DERIVATIVES'&&!ceoDirect&&approval!=='AUTHORISE V705 TWO HERMES CALLS')throw Error('V810_EXPLICIT_PAID_REVIEW_APPROVAL_REQUIRED');
  if(r.mode==='MODE_A_SPOT'&& (approval!=='AUTHORISE V703 TWO HERMES RESEARCH AGENTS'||paperApproval!=='AUTHORISE V703 FICTIONAL PAPER EXECUTION'))throw Error('V810_MODE_A_SEPARATE_PAID_AND_PAPER_APPROVAL_REQUIRED');
  r.reviewIntent={requestId,at:stamp(now),mode:r.mode,status:'INTENT_RECORDED',possiblePaidCalls:ceoDirect?1:2,
   modeAPaperMayExecute:r.mode==='MODE_A_SPOT',note:'Actual Hermes completion and billing outcome are owned by the original bridge.'};
  set(r,'RUNNING','TRADING_REVIEW_DISPATCH_INTENT',{requestId,mode:r.mode,potentiallyPaidCalls:ceoDirect?1:2,modeAPaperMayExecute:r.mode==='MODE_A_SPOT'});
  try{
   const response=r.mode==='MODE_B_DERIVATIVES'?(ceoDirect?await execution.dimonDirective(c.id,{approval,mode}):await execution.review(c.id,{approval,mode})):await legacyExecution.review(c.id,{approval,paperApproval});
   r.reviewIntent.status='ACKNOWLEDGED';r.reviewIntent.externalStatus=response?.status||'UNVERIFIED';
   set(r,'WAITING_FOR_AGENT',(ceoDirect?'DIMON_PAPER_DIRECTIVE_RUNNING':'TRADING_AGENT_REVIEW_RUNNING'),{candidateId:c.id,externalStatus:r.reviewIntent.externalStatus});
   return {accepted:true,workflow:publicRecord(r),external:copy(response)};
  }catch(e){r.reviewIntent.status='NEEDS_REVIEW';r.reviewIntent.error=trunc(e.message);
   set(r,'NEEDS_REVIEW','TRADING_REVIEW_DISPATCH_UNCERTAIN',{error:trunc(e.message),noAutomaticRetry:true});
   return {accepted:false,workflow:publicRecord(r),error:'V810_PAID_REVIEW_OUTCOME_UNCERTAIN',noAutomaticRetry:true};
  }
 }
 /** Explicit fictional paper execution for Mode B ONLY. Mode A's legacy
  * combined review+paper flow stays with its already audited bridge.
  */
 async function submitPaper(id,{requestId,approval='',mode}={}){
  check();const r=byId(id);if(!r||r.mode!=='MODE_B_DERIVATIVES'||mode!==r.mode||!r.candidateId)throw Error('V810_MODE_B_CANDIDATE_REQUIRED');
  if(typeof requestId!=='string'||!/^[-a-zA-Z0-9]{16,90}$/.test(requestId))throw Error('V810_STABLE_PAPER_REQUEST_ID_REQUIRED');
  if(r.paperIntent)return {duplicate:true,workflow:publicRecord(r),paperIntent:copy(r.paperIntent),noAutomaticReplay:true};
  const ceoDirect=approval==='AUTHORISE ONE DIMON DIRECTED PAPER ORDER';
  if(!ceoDirect&&approval!=='AUTHORISE V705 DERIVATIVES PAPER ORDER')throw Error('V810_EXPLICIT_FICTIONAL_ORDER_APPROVAL_REQUIRED');
  const c=actualCandidate(r);if(!c||c.id!==r.candidateId||(ceoDirect?c.status!=='CEO_ORDER_READY':c.status!=='RISK_APPROVED'))throw Error(ceoDirect?'V810_VALIDATED_DIMON_ORDER_REQUIRED':'V810_CIRCUIT_AND_DETERMINISTIC_RISK_REQUIRED');
  r.paperIntent={requestId,at:stamp(now),mode:r.mode,status:'INTENT_RECORDED',candidateId:c.id,modelCalls:0};
  set(r,'RUNNING','PAPER_ORDER_DISPATCH_INTENT',{requestId,candidateId:c.id,mode:r.mode,modelCalls:0});
  try{
   const response=ceoDirect?await execution.executeDimonPaper(c.id,{approval,mode:r.mode}):await execution.executePaper(c.id,{approval,mode:r.mode});
   r.paperIntent.status='ACKNOWLEDGED';r.paperIntent.externalStatus=response?.status||'UNVERIFIED';
   set(r,'READY','PAPER_ORDER_RECONCILIATION_REQUIRED',{candidateId:c.id,externalStatus:r.paperIntent.externalStatus});
   return {accepted:true,workflow:publicRecord(r),external:copy(response)};
  }catch(e){r.paperIntent.status='NEEDS_REVIEW';r.paperIntent.error=trunc(e.message);
   set(r,'NEEDS_REVIEW','PAPER_ORDER_OUTCOME_UNCERTAIN',{error:trunc(e.message),noAutomaticReplay:true});
   return {accepted:false,workflow:publicRecord(r),error:'V810_PAPER_ORDER_OUTCOME_UNCERTAIN',noAutomaticReplay:true};
  }
 }

 /** Non-financial v8.2 evaluation reference: source proof is always reread
  * from the old authoritative paper journal. No order/model call or account write. */
 function linkEvaluation(id,{referenceId,closeEventId,positionId,sourceDigest}={}){
  check();const r=byId(id);if(!r||r.mode==='NONE'||!r.candidateId)throw Error('V820_WORKFLOW_CANDIDATE_REQUIRED');
  if(!/^[a-zA-Z0-9_-]{12,120}$/.test(referenceId||'')||!closeEventId||!positionId||!sourceDigest)throw Error('V820_EVALUATION_LINK_INVALID');
  const old=(r.evaluationRefs||[]).find(x=>x.closeEventId===closeEventId);
  if(old){if(old.id!==referenceId||old.sourceDigest!==sourceDigest)throw Error('V820_EVALUATION_LINK_CONFLICT');return {...copy(old),duplicate:true};}
  const candidate=actualCandidate(r);if(!candidate||candidate.id!==r.candidateId)throw Error('V820_CANDIDATE_ORIGINAL_MISMATCH');
  const evidence=paperEvidence(r,candidate);
  if(evidence?.financialReconciliation!=='RECONCILED')throw Error('V820_FINANCIAL_RECONCILIATION_REQUIRED');
  if(!evidence.openedPositionIds.includes(positionId)||!evidence.closureEvents.some(x=>x.id===closeEventId&&x.positionId===positionId&&x.kind==='CLOSE'))throw Error('V820_AUTHORITATIVE_CLOSE_MISSING');
  const link={id:referenceId,closeEventId,positionId,sourceDigest,at:stamp(now),evidenceKind:'PAPER_FINANCIAL_CLOSE_LINK_NOT_EXCHANGE_FILL'};
  r.evaluationRefs||=[];r.evaluationRefs.push(link);commit('INDEPENDENT_PERFORMANCE_SOURCE_LINKED',r.id,{referenceId,closeEventId,positionId,sourceDigest});
  return copy(link);
 }
 async function syncAll(){if(working||stopped)return;working=true;try{check();for(const r of db.records){
  // Strictly no paid calls; only advance a completed meeting and an explicitly
  // pre-consented candidate handoff. Never re-dispatch uncertain operations.
  if(r.meetingId&&['WAITING_FOR_AGENT','RUNNING','CREATED','READY','WAITING_FOR_OWNER'].includes(r.status)&&r.stage!=='CANDIDATE_DISPATCHING')await sync(r.id);
 }}finally{working=false;}}
 const timer=autoTimer?setInterval(()=>void syncAll().catch(e=>{if(/INTEGRITY|TAMPER|CORRUPT|PERSISTENCE|JOURNAL_SCHEMA/.test(e.message))corrupt=trunc(e.message);}),intervalMs):null;timer?.unref?.();
 function stop(){stopped=true;if(timer)clearInterval(timer);}
 function diagnostic(){try{check();return {status:'READY',checkedAt:stamp(now),workflows:db.records.length,pending:db.records.filter(r=>!['COMPLETED','TRADING_AGENT_REVIEW_REQUIRED'].includes(r.stage)).length,autonomousPaidCalls:false,autonomousOrders:false};}
  catch(e){return {status:'BLOCKED',checkedAt:stamp(now),error:trunc(e.message)};}}
 return {start,sync,syncAll,reviewCandidate,submitPaper,linkEvaluation,list,get,stop,diagnostic,eventLog};
}
function attach(app,{service}={}){
 if(!service)throw Error('V810_WORKFLOW_SERVICE_REQUIRED');
 app.use('/api/v810',localOnly);
 const safe=fn=>async(req,res)=>{try{res.setHeader('Cache-Control','no-store');res.json(await fn(req));}catch(e){res.status(409).json({error:trunc(e.message,350)});}};
 app.get('/api/v810/workflows',safe(()=>service.list()));
 app.get('/api/v810/workflows/:id',safe(req=>service.get(req.params.id)||{error:'V810_WORKFLOW_NOT_FOUND'}));
 app.post('/api/v810/workflows',safe(req=>service.start(req.body||{})));
 app.post('/api/v810/workflows/:id/sync',safe(req=>service.sync(req.params.id)));
 app.post('/api/v810/workflows/:id/candidate',safe(req=>service.sync(req.params.id,{createCandidate:true,approval:req.body?.approval})));
 app.post('/api/v810/workflows/:id/review',safe(req=>service.reviewCandidate(req.params.id,req.body||{})));
 app.post('/api/v810/workflows/:id/paper',safe(req=>service.submitPaper(req.params.id,req.body||{})));
 app.get('/api/v810/diagnostics',safe(()=>service.diagnostic()));
 return service;
}
module.exports={create,attach,STATES};
