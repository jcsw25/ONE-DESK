'use strict';
/** v7.0.9 Owner-bounded, local-only portfolio supervision of fictional positions.
 * Models can recommend actions; ONLY existing paper engines can mutate their financial ledgers.
 * No exchange keys, exchange order submission, or wallet interfaces exist here.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {write}=require('../persistJSON');
const {checkQuote:checkPerp}=require('../derivativesPaperV704');
const {checkQuote:checkSpot}=require('../terminalPaperV691');
const STORE=path.join(__dirname,'..','data','v709-portfolio-supervision','journal.json');
const sha=x=>crypto.createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
const iso=t=>new Date(t).toISOString();
const modes=['MODE_A_SPOT_SYNTHETIC','MODE_B_DERIVATIVES'];
const choices=['HOLD','REDUCE','CLOSE','REASSESS'];
const numeric=n=>typeof n==='number'&&Number.isFinite(n);
const clean=x=>typeof x==='string'?x.trim():'';
const bounded=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const onlyAsciiId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{8,100}$/.test(x);
function structured(s){const raw=clean(s).replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');if(!raw.startsWith('{')||!raw.endsWith('}'))throw Error('V709_STRUCTURED_JSON_REQUIRED');let v;try{v=JSON.parse(raw)}catch{throw Error('V709_INVALID_MODEL_JSON')}return v;}
function validateReview(r,position){if(!r||!choices.includes(r.action)||typeof r.rationale!=='string'||r.rationale.trim().length<24||r.rationale.length>2400||typeof r.thesisStatus!=='string'||!['SUPPORTED','WEAKENED','INVALIDATED','UNCERTAIN'].includes(r.thesisStatus)||!Array.isArray(r.risks)||r.risks.length>8||r.risks.some(x=>typeof x!=='string'||x.length>200)||!Array.isArray(r.evidenceRefs)||r.evidenceRefs.length>8||r.evidenceRefs.some(x=>typeof x!=='string'||x.length>100))throw Error('V709_INVALID_DIMON_PORTFOLIO_REVIEW');
 if(r.action==='REDUCE'&&(!bounded(r.reducePct,1,99)||!Number.isInteger(r.reducePct)))throw Error('V709_REDUCTION_PERCENT_INVALID');
 if(r.positionId!==position.id||r.account!==position.account)throw Error('V709_MODEL_POSITION_IDENTITY_MISMATCH');
 return {action:r.action,positionId:r.positionId,account:r.account,reducePct:r.action==='REDUCE'?r.reducePct:null,thesisStatus:r.thesisStatus,rationale:r.rationale,risks:r.risks,evidenceRefs:r.evidenceRefs,proposedStop:r.proposedStop??null,proposedTake:r.proposedTake??null};
}
function create({perpPaper,perpMarket,spotPaper,spotMarket,converse=null,ready=null,now=Date.now,file=STORE,autoTimer=true}={}){
 if(!perpPaper||!perpMarket||!spotPaper||!spotMarket)throw Error('V709_BOTH_MARKETS_AND_PAPERS_REQUIRED');
 const runModel=converse||require('../hermesMessaging').converse;
 const modelReady=()=>ready?!!ready():(process.env.LUNA_HERMES_PROBE==='1'&&require('../hermesGatewayProbe').hasAttachConfig());
 fs.mkdirSync(path.dirname(file),{recursive:true});
 const fresh=()=>({schema:1,createdAt:iso(now()),mandates:[],reviews:[],jobs:[],actions:[],events:[],digest:''});
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):fresh(),blocked=null,active=null,timer=null;
 const signature=x=>sha({schema:x.schema,createdAt:x.createdAt,mandates:x.mandates,reviews:x.reviews,jobs:x.jobs,actions:x.actions,events:x.events});
 function verify(){if(blocked)throw Error('V709_SUPERVISION_PERSISTENCE_BLOCKED:'+blocked);
  if(db.schema!==1||!['mandates','reviews','jobs','actions','events'].every(k=>Array.isArray(db[k])))throw Error('V709_SUPERVISION_SCHEMA_INVALID');
  if(db.digest&&db.digest!==signature(db))throw Error('V709_SUPERVISION_JOURNAL_TAMPERED');let prior='GENESIS';
  for(const e of db.events){if(e.prev!==prior||e.hash!==sha({id:e.id,at:e.at,kind:e.kind,detail:e.detail,prev:e.prev}))throw Error('V709_SUPERVISION_EVENT_CHAIN_CORRUPT');prior=e.hash;}
  return prior;
 }
 // copy-before-write: a failed journal commit cannot authorize a paid call or a paper order.
 function commit(kind,detail,fn=()=>{}){verify();const original=structuredClone(db);
  try{fn();const e={id:crypto.randomUUID(),at:iso(now()),kind,detail:structuredClone(detail),prev:db.events.at(-1)?.hash||'GENESIS'};
   e.hash=sha({id:e.id,at:e.at,kind:e.kind,detail:e.detail,prev:e.prev});db.events.push(e);db.digest=signature(db);write(file,db);return e;
  }catch(error){db=original;blocked='JOURNAL_WRITE_UNCERTAIN: '+error.message;throw Error('V709_SUPERVISION_JOURNAL_WRITE_FAILED:'+error.message);}
 }
 function service(account){if(!modes.includes(account))throw Error('V709_EXPLICIT_ACCOUNT_SELECTION_REQUIRED');return account==='MODE_B_DERIVATIVES'?{paper:perpPaper,market:perpMarket,quoteCheck:checkPerp}:{paper:spotPaper,market:spotMarket,quoteCheck:checkSpot};}
 function position(account,id){const {paper}=service(account),p=(paper.summary().positions||[]).find(x=>x.id===id);if(!p)throw Error('V709_OPEN_POSITION_NOT_FOUND');return {...p,account};}
 function eligibleMandate(m){if(!m||m.status!=='ACTIVE'||Date.parse(m.expiresAt)<=now())throw Error('V709_SUPERVISION_MANDATE_INACTIVE_OR_EXPIRED');return m;}
 function context(account,positionId){verify();const {paper}=service(account),s=paper.summary(),p=position(account,positionId);
  const observed=account==='MODE_B_DERIVATIVES'?s.observations?.[p.symbol]:null;
  const mark=account==='MODE_B_DERIVATIVES'?observed?.price:(p.markPrice||p.lastMark);
  const inferredUpl=Number.isFinite(mark)?Number(((mark-p.entry)*(p.side==='LONG'?1:-1)*p.quantity-mark*p.quantity*.001).toFixed(5)):null;
  const risk=account==='MODE_B_DERIVATIVES'?paper.audit().reconciliation:paper.reconcile();
  const referenced=(s.orders||[]).find(o=>o.id===p.orderId||o.positionId===p.id),origin=(referenced?.source||p.source||'OWNER_MANUAL');
  const reviews=db.reviews.filter(r=>r.account===account&&r.positionId===positionId);
  const output={snapshotAt:iso(now()),account,accountLabel:s.account||s.mode,positionId:p.id,position:p,origin:origin==='OWNER_MANUAL'?'OWNER_MANUAL':'INSTITUTIONAL_AGENT',
   originalResearch:p.researchLink||referenced?.researchLink||null,accountState:{balanceUsd:s.balanceUsd,equityUsd:s.paperEquityUsd??s.equityUsd,
   unrealizedUsd:s.unrealizedUsd,availableMarginUsd:s.availableMarginUsd,usedMarginUsd:s.usedMarginUsd,riskHalt:s.riskHalt||false,
   reconciliation:risk.status,otherOpenPositions:(s.positions||[]).filter(x=>x.id!==positionId).map(x=>({id:x.id,symbol:x.symbol,side:x.side,leverage:x.leverage}))},
   mark:{price:mark??null,observedAt:observed?.at||p.lastMarkAt||p.referenceAt||null,source:observed?.provider||'Existing sampled spot mark',
    status:Number.isFinite(mark)?'LAST_RECORDED_ONLY':'UNAVAILABLE',estimatedPositionPnlUsd:account==='MODE_B_DERIVATIVES'?inferredUpl:(p.unrealizedNetUsd??null),
    fundingSettled:false,pricePathUncertain:!!p.observationGapUncertain},
   stops:{stop:p.stop,take:p.take},priorReview:reviews.at(-1)||null,
   constraints:'FINANCIAL DATA IS FICTIONAL; last recorded mark may be stale; paper fills are NOT exchange-confirmed. Owner mandate and deterministic validation required for any action.'};
  output.digest=sha(output);output.availableEvidenceRefs=[output.digest,p.sourceDigest,observed?.sourceDigest,output.originalResearch?.marketSourceDigest].filter(x=>typeof x==='string'&&x.length>5);return output;
 }
 function state(){verify();return {release:'7.0.9',accounts:modes.map(account=>{let s;try{s=service(account).paper.summary()}catch(e){return {account,error:String(e.message)}}return {account,balanceUsd:s.balanceUsd,equityUsd:s.paperEquityUsd??s.equityUsd,enabled:s.enabled,riskHalt:s.riskHalt||false,positions:s.positions?.map(p=>({id:p.id,symbol:p.symbol,side:p.side,entry:p.entry,quantity:p.quantity,
   stop:p.stop,take:p.take,leverage:p.leverage,origin:p.researchLink?'INSTITUTIONAL_AGENT':'OWNER_MANUAL'}))||[]};}),
  mandates:structuredClone(db.mandates),reviews:structuredClone(db.reviews.slice(-60)),jobs:structuredClone(db.jobs.slice(-60)),actions:structuredClone(db.actions.slice(-60)),
  lastEvents:structuredClone(db.events.slice(-35)),activeJobId:active,modelConfigured:modelReady(),noBrokerExecution:true};}
 function createMandate({account,positionId,actions=['HOLD','REASSESS','REDUCE','CLOSE'],maxCalls=3,maxAdjustmentPct=50,
  ttlMinutes=60,lossTriggerPct=3,gainTriggerPct=3,minIntervalMinutes=15,allowAutonomousActions=false,
  requireSpecialistReview=false,approval,clientRequestId}={}){
  verify();if(approval!=='AUTHORISE BOUNDED PAPER SUPERVISION')throw Error('V709_EXPLICIT_MANDATE_APPROVAL_REQUIRED');
  if(!onlyAsciiId(clientRequestId))throw Error('V709_MANDATE_CLIENT_ID_REQUIRED');const prior=db.mandates.find(m=>m.id===clientRequestId);if(prior)return {...prior,duplicate:true};
  const p=position(account,positionId);if(!Array.isArray(actions)||!actions.length||actions.some(x=>!choices.includes(x)))throw Error('V709_MANDATE_ACTION_SCOPE_INVALID');
  if(!Number.isInteger(maxCalls)||maxCalls<1||maxCalls>30||!Number.isInteger(maxAdjustmentPct)||maxAdjustmentPct<1||maxAdjustmentPct>100||!Number.isInteger(ttlMinutes)||ttlMinutes<5||ttlMinutes>10080||!Number.isInteger(minIntervalMinutes)||minIntervalMinutes<1||minIntervalMinutes>1440||!bounded(lossTriggerPct,.2,50)||!bounded(gainTriggerPct,.2,100)||typeof allowAutonomousActions!=='boolean'||typeof requireSpecialistReview!=='boolean')throw Error('V709_MANDATE_LIMIT_INVALID');
  if(allowAutonomousActions&&!actions.some(x=>['REDUCE','CLOSE'].includes(x)))throw Error('V709_AUTONOMOUS_ACTION_SCOPE_REQUIRED');
  const m={id:clientRequestId,account,positionId,symbol:p.symbol,allowedActions:[...new Set(actions)],maxCalls,callsUsed:0,unknownBillingCalls:0,
   maxAdjustmentPct,createdAt:iso(now()),expiresAt:iso(now()+ttlMinutes*60000),lossTriggerPct,gainTriggerPct,
   minIntervalMinutes,allowAutonomousActions,requireSpecialistReview,status:'ACTIVE',lastReviewAt:null,lastTriggerKey:null,
   approvals:{owner:'AUTHORISE BOUNDED PAPER SUPERVISION',at:iso(now())},restartPolicy:'PAUSE; OWNER MUST REARM'};
  commit('OWNER_MANDATE_GRANTED',{id:m.id,account,positionId,maxCalls,allowAutonomousActions,requireSpecialistReview},()=>db.mandates.push(m));return structuredClone(m);
 }
 function revoke({mandateId,approval}={}){verify();if(approval!=='REVOKE PAPER SUPERVISION')throw Error('V709_REVOKE_APPROVAL_REQUIRED');const m=db.mandates.find(x=>x.id===mandateId);if(!m)throw Error('V709_MANDATE_NOT_FOUND');
  if(m.status==='REVOKED')return {...m,duplicate:true};commit('OWNER_MANDATE_REVOKED',{mandateId},()=>m.status='REVOKED');return structuredClone(m);}
 function rearm({mandateId,approval}={}){verify();if(approval!=='REARM BOUNDED PAPER SUPERVISION')throw Error('V709_REARM_APPROVAL_REQUIRED');const m=db.mandates.find(x=>x.id===mandateId);if(!m||m.status!=='PAUSED')throw Error('V709_PAUSED_MANDATE_NOT_FOUND');if(Date.parse(m.expiresAt)<=now())throw Error('V709_MANDATE_EXPIRED');position(m.account,m.positionId);
  commit('OWNER_MANDATE_REARMED',{mandateId},()=>m.status='ACTIVE');return structuredClone(m);}
 async function hermes(agent,prompt,job){let done=null;await runModel(agent,prompt,[],evt=>{
  if(evt?.type==='done'&&evt.message?.status==='complete'&&evt.message?.id&&clean(evt.message?.content))
   done={agent,id:evt.message.id,at:evt.message.at||iso(now()),text:evt.message.content,digest:sha(evt.message.content),
    modelEvidence:evt.message.modelEvidence||null,source:converse?'OFFLINE_INJECTED_RUNNER':'OBSERVED_HERMES_COMPLETED_EVENT'};
 },{safeResearchOnly:true,storageDirectory:path.join(path.dirname(file),'sessions',job.id)});
 if(!done)throw Error('V709_AUTHENTICATED_MODEL_COMPLETION_NOT_OBSERVED');return done;}
 function spendCall(m,jobId,agent){if(m){eligibleMandate(m);if(m.callsUsed>=m.maxCalls)throw Error('V709_MODEL_CALL_BUDGET_EXHAUSTED');
  commit('POTENTIALLY_PAID_REQUEST_DISPATCHED',{jobId,agent,mandateId:m.id,chargeMayBeUnknown:true},()=>{m.callsUsed++;m.unknownBillingCalls++;});}
  else commit('OWNER_ON_DEMAND_PAID_REQUEST_DISPATCHED',{jobId,agent,chargeMayBeUnknown:true});}
 function evidencePrompt(ctx){return JSON.stringify({account:ctx.account,positionId:ctx.positionId,origin:ctx.origin,position:{id:ctx.position.id,symbol:ctx.position.symbol,side:ctx.position.side,
  entry:ctx.position.entry,quantity:ctx.position.quantity,notionalUsd:ctx.position.notionalUsd,leverage:ctx.position.leverage,stop:ctx.position.stop,take:ctx.position.take,
  openedAt:ctx.position.openedAt,researchLink:ctx.originalResearch},accountState:ctx.accountState,mark:ctx.mark,priorReview:ctx.priorReview?.decision||null}).slice(0,3300);}
 async function reviewContext(account,positionId){
  const c=context(account,positionId);const {market,quoteCheck}=service(account);
  try{const q=await market.quote(c.position.symbol,{force:true});quoteCheck(q,c.position.symbol,now());
   c.currentPublicQuote={status:'FRESH_PROVIDER_OBSERVATION',symbol:q.symbol,price:q.markPx??q.price,source:q.provider,
    at:q.at,retrievedAt:q.retrievedAt,sourceDigest:q.sourceDigest||null,marketType:q.marketType||'SPOT',
    description:'Current public quote for advice; this does NOT rewrite ledger marks or demonstrate exchange fills.'};
   if(q.sourceDigest)c.availableEvidenceRefs.push(q.sourceDigest);
  }catch(e){c.currentPublicQuote={status:'UNAVAILABLE',reason:String(e.message||e).slice(0,150)};}
  c.digest=sha({...c,digest:null});c.availableEvidenceRefs=[...new Set([...c.availableEvidenceRefs,c.digest])];return c;
 }
 function jobStatus(id){verify();const j=db.jobs.find(x=>x.id===id);if(!j)throw Error('V709_JOB_NOT_FOUND');return structuredClone(j);}
 function review({clientRequestId,account,positionId,question='Reassess this paper position',approval,mandateId=null,trigger=null,autoAct=false,requireSpecialists=false}={}){
  verify();if(!onlyAsciiId(clientRequestId))throw Error('V709_REVIEW_CLIENT_ID_REQUIRED');const old=db.jobs.find(j=>j.id===clientRequestId);if(old)return {...structuredClone(old),duplicate:true};
  if(active)throw Error('V709_ANOTHER_SUPERVISION_JOB_RUNNING');const p=position(account,positionId);
  const m=mandateId?db.mandates.find(x=>x.id===mandateId):null;
  if(m){eligibleMandate(m);if(m.account!==account||m.positionId!==positionId)throw Error('V709_MANDATE_POSITION_SCOPE_MISMATCH');}
  else if(!['AUTHORISE DIMON HERMES REVIEW','AUTHORISE THREE HERMES REVIEWS'].includes(approval))throw Error('V709_OWNER_HERMES_COST_APPROVAL_REQUIRED');
  if(!modelReady())throw Error('V709_HERMES_NOT_READY');if(typeof question!=='string'||question.length<8||question.length>400)throw Error('V709_REVIEW_QUESTION_INVALID');
  if(autoAct&&(!m||!m.allowAutonomousActions))throw Error('V709_AUTONOMOUS_MANAGEMENT_MANDATE_REQUIRED');
  if(requireSpecialists&&!m&&approval!=='AUTHORISE THREE HERMES REVIEWS')throw Error('V709_THREE_AGENT_COST_APPROVAL_REQUIRED');
  const specialists=requireSpecialists||!!m?.requireSpecialistReview;
  const calls=specialists?3:1;if(m&&m.callsUsed+calls>m.maxCalls)throw Error('V709_REVIEW_EXCEEDS_REMAINING_CALL_BUDGET');
  const j={id:clientRequestId,account,positionId,symbol:p.symbol,question,mandateId:m?.id||null,trigger,status:'RUNNING',createdAt:iso(now()),completedAt:null,
   autoAct:!!autoAct,requireSpecialists:specialists,maxPotentialPaidCalls:calls,receipts:[],reviewId:null,error:null};
  commit('REVIEW_ADMITTED',{jobId:j.id,account,positionId,mandateId:j.mandateId,potentialCalls:calls,trigger},()=>db.jobs.push(j));active=j.id;
  setImmediate(()=>void (async()=>{try{
   const ctx=await reviewContext(account,positionId),p0=position(account,positionId);
   commit('SUPERVISION_CONTEXT_RECORDED',{jobId:j.id,snapshotDigest:ctx.digest,sourceAt:ctx.mark.observedAt,tradeOrigin:ctx.origin});
   spendCall(m,j.id,'Dimon');
   const prompt=`You are Dimon, the institution's CEO and portfolio supervisor. This is an authenticated LOCAL fictional PAPER account, not live exchange access. Review the ORIGINAL thesis (if missing say unavailable), current market, P&L, margin, stop/target, and evidence quality. You may advise HOLD, REDUCE, CLOSE, or REASSESS. Do not imply broker fills. No arbitrary position increase. Cite ONLY the availableEvidenceRefs in the snapshot, or use an empty list. Snapshot: ${evidencePrompt(ctx)}. Owner request: ${question}. Return ONLY JSON {"action":"HOLD|REDUCE|CLOSE|REASSESS","account":"${account}","positionId":"${p0.id}","reducePct":25,"thesisStatus":"SUPPORTED|WEAKENED|INVALIDATED|UNCERTAIN","rationale":"specific, evidenced evaluation at least 24 chars","risks":["..."],"evidenceRefs":["..."]}. Only include reducePct for REDUCE; do not invent citations. Your output CANNOT execute orders.`;
   const receipt=await hermes('Dimon',prompt,j);commit('DIMON_MODEL_RESPONSE_SAVED',{jobId:j.id,receiptId:receipt.id,responseHash:receipt.digest,source:receipt.source},()=>j.receipts.push(receipt));
   const decision=validateReview(structured(receipt.text),p0);
   if(decision.evidenceRefs.some(ref=>!ctx.availableEvidenceRefs.includes(ref)))throw Error('V709_UNVERIFIED_MODEL_EVIDENCE_REFERENCE');
   const r={id:'v709-review-'+sha(j.id).slice(0,24),jobId:j.id,mandateId:j.mandateId,account,positionId,createdAt:iso(now()),context:ctx,
    decision,dimondReceiptId:receipt.id,receipts:[receipt],status:'VALIDATED',specialistReviews:[],actionId:null};
   commit('DIMON_REVIEW_VALIDATED',{jobId:j.id,reviewId:r.id,action:decision.action,receiptId:receipt.id},()=>{db.reviews.push(r);j.reviewId=r.id;if(m)m.lastReviewAt=iso(now());});
   if(specialists){
    for(const agent of ['Meridian','Circuit']){
     spendCall(m,j.id,agent);
     const evidence=JSON.stringify({account,positionId,decision,position:{side:p0.side,entry:p0.entry,quantity:p0.quantity},mark:ctx.mark,portfolio:ctx.accountState}).slice(0,3000);
     const resp=await hermes(agent,`You are ${agent}; independently review Dimon's proposed paper position management. Assess actual available evidence, ${agent==='Circuit'?'cross-margin and whether action is within risk controls':'thesis, market microstructure and execution assumptions'}. ${evidence}. Return ONLY JSON {"verdict":"APPROVE|BLOCK","reason":"specific substantive explanation at least 20 chars"}. Do not execute an order.`,j);
     commit('SPECIALIST_MODEL_RESPONSE_SAVED',{jobId:j.id,agent,receiptId:resp.id,responseHash:resp.digest},()=>{j.receipts.push(resp);r.receipts.push(resp);});
     const v=structured(resp.text);if(!['APPROVE','BLOCK'].includes(v.verdict)||typeof v.reason!=='string'||v.reason.length<20)throw Error('V709_INVALID_SPECIALIST_REVIEW');
     commit('SPECIALIST_REVIEW_VALIDATED',{reviewId:r.id,agent,verdict:v.verdict},()=>r.specialistReviews.push({agent,verdict:v.verdict,reason:v.reason,receiptId:resp.id}));
    }
   }
   commit('SUPERVISION_REVIEW_COMPLETED',{jobId:j.id,reviewId:r.id,action:decision.action},()=>{j.status='COMPLETE';j.completedAt=iso(now());});
   if(autoAct&&['REDUCE','CLOSE'].includes(decision.action)){
    try{await act({reviewId:r.id,mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'});}catch(e){commit('AUTHORIZED_AUTO_ACTION_BLOCKED',{jobId:j.id,reviewId:r.id,reason:String(e.message).slice(0,200)});}
   }
  }catch(e){const msg=String(e.message||e).slice(0,250);commit('SUPERVISION_REVIEW_NEEDS_REVIEW',{jobId:j.id,error:msg,possiblePaidCost:true},()=>{j.status='NEEDS_REVIEW';j.error=msg;});}
  finally{active=null;}})());
  return {id:j.id,status:j.status,potentialPaidCalls:calls,account,positionId};
 }
 async function act({reviewId,mandateId,authorization,clientActionId=null}={}){
  verify();if(authorization!=='EXECUTE WITHIN BOUNDED PAPER MANDATE')throw Error('V709_EXPLICIT_PAPER_ACTION_AUTHORIZATION_REQUIRED');
  const r=db.reviews.find(x=>x.id===reviewId);if(!r||r.status!=='VALIDATED')throw Error('V709_VALID_REVIEW_REQUIRED');
  const decision=r.decision;if(!['CLOSE','REDUCE'].includes(decision.action))throw Error('V709_NOT_A_POSITION_CHANGING_ACTION');
  const m=db.mandates.find(x=>x.id===mandateId);eligibleMandate(m);
  if(r.mandateId!==m.id||m.positionId!==r.positionId||m.account!==r.account||!m.allowedActions.includes(decision.action))throw Error('V709_ACTION_NOT_WITHIN_OWNER_MANDATE');
  if(r.specialistReviews.some(x=>x.verdict==='BLOCK'))throw Error('V709_SPECIALIST_VETO_BLOCKS_ACTION');
  if(m.requireSpecialistReview&&r.specialistReviews.length!==2)throw Error('V709_REQUIRED_SPECIALISTS_MISSING');
  const actionId='v709-action-'+sha(reviewId).slice(0,24);
  if(clientActionId&&clientActionId!==actionId)throw Error('V709_DETERMINISTIC_ACTION_ID_REQUIRED');
  const prior=db.actions.find(x=>x.id===actionId);if(prior)return {...structuredClone(prior),duplicate:true};
  const {paper,market,quoteCheck}=service(r.account);if(now()-Date.parse(r.createdAt)>300000)throw Error('V709_REVIEW_TOO_OLD_FOR_ACTION');
  const before=position(r.account,r.positionId);
  if(Math.abs(before.quantity-r.context.position.quantity)>1e-9)throw Error('V709_POSITION_CHANGED_SINCE_REVIEW');
  if(before.symbol!==r.context.position.symbol)throw Error('V709_POSITION_CHANGED_MARKET');
  const requestedPct=decision.action==='CLOSE'?100:Math.min(decision.reducePct,m.maxAdjustmentPct);
  if(decision.action==='REDUCE'&&decision.reducePct>m.maxAdjustmentPct)throw Error('V709_REDUCTION_EXCEEDS_MANDATE_CAP');
  if(decision.action==='CLOSE'&&m.maxAdjustmentPct<100)throw Error('V709_FULL_CLOSE_EXCEEDS_MANDATE_CAP');
  const reconciliation=r.account==='MODE_B_DERIVATIVES'?paper.audit().reconciliation:paper.reconcile();
  if(reconciliation.status!=='RECONCILED')throw Error('V709_PAPER_LEDGER_NOT_RECONCILED');
  if(!paper.summary().enabled||paper.summary().riskHalt||before.observationGapUncertain)throw Error('V709_PAPER_MODE_DISABLED_OR_UNCERTAIN');
  // Costless quote retrieval. No order can follow a stale market observation.
  const q=await market.quote(before.symbol,{force:true});quoteCheck(q,before.symbol,now());
  // The position can have closed or changed while fetching. Always recompute before the ledger mutation.
  const priorAfterQuote=db.actions.find(x=>x.id===actionId);if(priorAfterQuote)return {...structuredClone(priorAfterQuote),duplicate:true};
  const current=position(r.account,r.positionId);
  if(Math.abs(current.quantity-before.quantity)>1e-9)throw Error('V709_POSITION_CHANGED_DURING_QUOTE_FETCH');
  const quantity=requestedPct===100?null:Number((current.quantity*requestedPct/100).toFixed(12));
  if(quantity!==null&&(!numeric(quantity)||quantity<=0||quantity>=current.quantity))throw Error('V709_PARTIAL_REDUCTION_NOT_FEASIBLE');
  const link={actionId,reviewId,mandateId:m.id,dimondReceiptId:r.dimondReceiptId,origin:'DIMON_SUPERVISED_PAPER_ACTION',
   account:r.account,positionId:r.positionId,ownerMandateAt:m.approvals.at,marketSourceDigest:q.sourceDigest||null};
  const intent={id:actionId,reviewId,mandateId:m.id,account:r.account,positionId:r.positionId,symbol:current.symbol,
   requestedAction:decision.action,requestedPct,quantityBefore:current.quantity,status:'SUBMITTING',createdAt:iso(now()),link,ledgerEventId:null};
  commit('PAPER_ACTION_SUBMIT_CHECKPOINT',{actionId,reviewId,account:r.account,positionId:r.positionId,requestedPct},()=>{db.actions.push(intent);r.actionId=actionId;});
  let result;try{result=paper.close(current.symbol,q,{reason:decision.action==='REDUCE'?'DIMON_SUPERVISED_REDUCE':'DIMON_SUPERVISED_CLOSE',quantity,managementLink:link});}
  catch(e){commit('PAPER_ACTION_LEDGER_UNCONFIRMED',{actionId,reason:String(e.message).slice(0,170)},()=>{intent.status='NEEDS_REVIEW';intent.error=String(e.message).slice(0,220);});throw e;}
  const ledgerEvents=r.account==='MODE_B_DERIVATIVES'?paper.audit().reconciliation.status==='RECONCILED'?paper.summary().events:[]:paper.auditLedger().events;
  const ledgerEvent=ledgerEvents.find(e=>e.data?.managementLink?.actionId===actionId);
  commit('PAPER_ACTION_FINANCIALLY_RECORDED',{actionId,ledgerEventId:ledgerEvent?.id||null,netUsd:result.netUsd,remainingQuantity:result.remainingQuantity||0},()=>{
   intent.status='RECORDED';intent.completedAt=iso(now());intent.ledgerEventId=ledgerEvent?.id||null;intent.result=result;
  });
  return structuredClone(intent);
 }
 // Event monitoring is data/permission-driven. No models on startup: every previous mandate is paused.
 async function tick(){verify();if(active)return {status:'BUSY'};
  const dispatched=[];for(const m of db.mandates.filter(x=>x.status==='ACTIVE')){
   if(Date.parse(m.expiresAt)<=now()){commit('SUPERVISION_MANDATE_EXPIRED',{mandateId:m.id},()=>m.status='EXPIRED');continue;}
   let p,s;try{p=position(m.account,m.positionId);s=service(m.account).paper.summary();}catch{commit('SUPERVISION_POSITION_NO_LONGER_OPEN',{mandateId:m.id},()=>m.status='FINISHED');continue;}
   if(!s.enabled||s.riskHalt||p.observationGapUncertain)continue;
   const at=Date.parse(m.account==='MODE_B_DERIVATIVES'?s.observations?.[p.symbol]?.at:(p.lastMarkAt||p.referenceAt));
   if(!Number.isFinite(at)||now()-at>(m.account==='MODE_B_DERIVATIVES'?25000:90000))continue;
   if(m.lastReviewAt&&now()-Date.parse(m.lastReviewAt)<m.minIntervalMinutes*60000)continue;
   const px=m.account==='MODE_B_DERIVATIVES'?s.observations[p.symbol].price:(p.lastMark||p.markPrice||p.entry);
   const pct=100*(px-p.entry)*(p.side==='LONG'?1:-1)/p.entry;
   const trigger=pct<=-m.lossTriggerPct?'LOSS':pct>=m.gainTriggerPct?'GAIN':null;
   if(!trigger)continue;const key=trigger+':'+Math.floor(now()/(m.minIntervalMinutes*60000));if(key===m.lastTriggerKey)continue;
   if(!modelReady()||m.callsUsed+(m.requireSpecialistReview?3:1)>m.maxCalls)continue;
   commit('SUPERVISION_MARKET_TRIGGER_RECORDED',{mandateId:m.id,trigger,positionId:p.id,price:px,observedAt:iso(at)},()=>m.lastTriggerKey=key);
   try{const result=review({clientRequestId:'v709-trigger-'+sha(m.id+key).slice(0,24),account:m.account,positionId:p.id,
    mandateId:m.id,trigger,question:`The observed ${trigger.toLowerCase()} threshold was reached. Reassess the current paper position under the Owner mandate.`,
    autoAct:m.allowAutonomousActions});dispatched.push(result.id);}catch(error){commit('SUPERVISION_TRIGGER_NOT_DISPATCHED',{mandateId:m.id,reason:String(error.message).slice(0,130)});}
   break;
  }
  return {status:'PROCESSED',dispatched};
 }
 function intelligenceSummary({symbol=null}={}){verify();const recent=db.reviews.filter(r=>!symbol||r.context.position.symbol===symbol).slice(-8);
  return {status:'TIMESTAMPED_PAPER_SUPERVISION_MEMORY',interpretationPolicy:'Agent assessments are interpretations, not verified predictive skill',
   reviews:recent.map(r=>({reviewId:r.id,at:r.createdAt,positionId:r.positionId,account:r.account,symbol:r.context.position.symbol,
    tradeOrigin:r.context.origin,action:r.decision.action,thesisStatus:r.decision.thesisStatus,receiptId:r.dimondReceiptId,
    evidenceRefs:r.decision.evidenceRefs,actionLedgerEventId:db.actions.find(a=>a.reviewId===r.id)?.ledgerEventId||null,
    observedPaperActionNetUsd:db.actions.find(a=>a.reviewId===r.id)?.result?.netUsd??null,
    managementPerformanceAssessment:'INSUFFICIENT_EVIDENCE_FOR_CAUSAL_SUPERVISION_BENEFIT'})),
   limitations:'No causal claim that Dimon outperforms a precommitted stop/target exit; historical counterfactual paths not verified.'};
 }
 function audit(){verify();return {release:'7.0.9',events:structuredClone(db.events),reviews:structuredClone(db.reviews),actions:structuredClone(db.actions),
  mandates:structuredClone(db.mandates),jobs:structuredClone(db.jobs),digest:db.digest,
  limitations:'Agent supervision is synthetic paper only; historical price gaps, exchange fills, funding settlement and live Windows/Hermes acceptance remain unverified.'};}
 // startup: never repeat uncertain paid requests, unconfirmed paper actions, or reactivate active mandates.
 verify();for(const m of db.mandates.filter(x=>x.status==='ACTIVE'))commit('RESTART_PAUSES_PAID_SUPERVISION',{mandateId:m.id},()=>m.status='PAUSED');
 for(const j of db.jobs.filter(x=>x.status==='RUNNING'))commit('RESTART_MARKS_UNKNOWN_PAID_CALL',{jobId:j.id},()=>{j.status='NEEDS_REVIEW';j.error='Uncertain prior paid call; no automatic retry';});
 for(const a of db.actions.filter(x=>x.status==='SUBMITTING'||x.status==='NEEDS_REVIEW')){
  let hit=null;try{const {paper}=service(a.account);const data=a.account==='MODE_B_DERIVATIVES'?paper.summary().events:paper.auditLedger().events;
   hit=data.find(e=>e.data?.managementLink?.actionId===a.id);}catch{}
  if(!hit&&a.status==='NEEDS_REVIEW')continue;
  commit(hit?'RESTART_RECONCILED_SAVED_PAPER_ACTION':'RESTART_UNCERTAIN_PAPER_ACTION',{actionId:a.id,ledgerEventId:hit?.id||null},()=>{
   a.status=hit?'RECORDED':'NEEDS_REVIEW';a.ledgerEventId=hit?.id||null;a.error=hit?null:'No matching ledger event; do not retry automatically';});
 }
 if(autoTimer){timer=setInterval(()=>{void tick().catch(()=>{});},15000);timer.unref?.();}
 return {state,createMandate,revoke,rearm,review,jobStatus,act,context,tick,audit,verify,intelligenceSummary,stop:()=>clearInterval(timer)};
}
function attach(app,{service}={}){if(!service)throw Error('V709_SUPERVISION_SERVICE_REQUIRED');const {localOnly}=require('../hermesGatewayProbe');
 app.use('/api/portfolio-supervision-v709',localOnly);const safe=fn=>async(req,res)=>{
  try{res.set('Cache-Control','no-store').json(await fn(req));}catch(e){res.status(409).json({error:String(e.message||e).slice(0,260)});}};
 app.get('/api/portfolio-supervision-v709/state',safe(()=>service.state()));
 app.get('/api/portfolio-supervision-v709/audit',safe(()=>service.audit()));
 app.get('/api/portfolio-supervision-v709/reviews/:id',safe(req=>service.jobStatus(req.params.id)));
 app.get('/api/portfolio-supervision-v709/context',safe(req=>service.context(req.query.account,req.query.positionId)));
 app.post('/api/portfolio-supervision-v709/mandate',safe(req=>service.createMandate(req.body||{})));
 app.post('/api/portfolio-supervision-v709/revoke',safe(req=>service.revoke(req.body||{})));
 app.post('/api/portfolio-supervision-v709/rearm',safe(req=>service.rearm(req.body||{})));
 app.post('/api/portfolio-supervision-v709/review',safe(req=>service.review(req.body||{})));
 app.post('/api/portfolio-supervision-v709/action',safe(req=>service.act(req.body||{})));
 app.post('/api/portfolio-supervision-v709/check',safe(req=>{if(req.body?.approval!=='CHECK PAPER SUPERVISION EVENTS')throw Error('V709_EVENT_CHECK_CONFIRMATION_REQUIRED');return service.tick();}));
 return service;
}
module.exports={create,attach,validateReview,structured};
