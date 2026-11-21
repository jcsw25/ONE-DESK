'use strict';
/** GD03 / D022: read-through, evidence-gated investment lifecycle projection.
 * Extends real V830 work; never invents committee turns or authorizes financial mutation.
 * Research outcomes / forecasts are immutable, paper orders remain in original ledgers.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {write}=require('../persistJSON');
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const clone=x=>structuredClone(x);
const txt=(v,n=600)=>typeof v==='string'?v.trim().slice(0,n):'';
const fmt='gd03-investment-v022-1';
const DIRECTIONS=new Set(['LONG','SHORT','FLAT']);
function validateHypothesis(value,job){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('V022_HYPOTHESIS_MISSING');
 if(!DIRECTIONS.has(value.direction)||!Number.isInteger(value.horizonDays)||value.horizonDays<1||value.horizonDays>90)throw Error('V022_HYPOTHESIS_DIRECTION_OR_HORIZON');
 if(value.probability!=null&&(!Number.isFinite(value.probability)||value.probability<0||value.probability>1))throw Error('V022_HYPOTHESIS_PROBABILITY');
 if(!txt(value.mechanism,1500)||!txt(value.invalidation,1000)||!txt(value.testMethod,1200))throw Error('V022_HYPOTHESIS_NOT_FALSIFIABLE');
 if(!Array.isArray(value.supportingEvidence)||!value.supportingEvidence.length||value.supportingEvidence.length>20)throw Error('V022_HYPOTHESIS_EVIDENCE_REQUIRED');
 const factualSteps=new Set(job.steps.filter(s=>s.status==='COMPLETED'&&(s.kind==='TOOL'||s.kind==='EXPERIMENT')).map(s=>s.id));
 if(!value.supportingEvidence.some(s=>factualSteps.has(s)))throw Error('V022_HYPOTHESIS_CITES_NO_COMPLETED_TOOL');
 if(value.supportingEvidence.some(x=>!job.steps.some(s=>s.id===x&&s.status==='COMPLETED')))throw Error('V022_HYPOTHESIS_UNSUPPORTED_SOURCE_REFERENCE');
 if(!Array.isArray(value.contradictions)||!value.contradictions.length)throw Error('V022_HYPOTHESIS_CONTRADICTIONS_REQUIRED');
 return {direction:value.direction,horizonDays:value.horizonDays,probability:value.probability??null,mechanism:txt(value.mechanism,1500),
  invalidation:txt(value.invalidation,1000),testMethod:txt(value.testMethod,1200),supportingEvidence:clone(value.supportingEvidence),
  contradictions:value.contradictions.slice(0,12).map(x=>txt(x,400)),costAssumptions:txt(value.costAssumptions,700)||'UNSPECIFIED',
  uncertainty:txt(value.uncertainty,700)||'Not calibrated; research hypothesis only',symbol:job.symbol};
}
function qualifyingResearch(job){
 if(!job||job.status!=='COMPLETED'||!Array.isArray(job.steps)||!Array.isArray(job.modelCalls))return false;
 const completed=job.steps.filter(x=>x.status==='COMPLETED');
 const tool=completed.some(x=>x.kind==='TOOL'&&x.result?.sourceDigest);
 const agent=completed.find(x=>x.kind==='AGENT'&&x.receipt?.receiptId);
 const challenge=completed.find(x=>x.kind==='CHALLENGE'&&x.receipt?.receiptId&&x.agent!==agent?.agent);
 const final=completed.at(-1);
 return !!(tool&&agent&&challenge&&final?.kind==='SYNTHESIS'&&final.receipt?.receiptId&&job.modelCalls.filter(x=>x.status==='COMPLETED'&&x.receiptId).length>=3);
}
function evaluateForecast(hypothesis,observation){
 if(!Number.isFinite(hypothesis.baselinePrice)||hypothesis.baselinePrice<=0)throw Error('V022_EVAL_BASELINE_UNVERIFIED');
 const change=observation.value/hypothesis.baselinePrice-1;
 const outcome=hypothesis.direction==='LONG'?Number(change>0):hypothesis.direction==='SHORT'?Number(change<0):Number(change===0);
 const score=hypothesis.probability===null?null:(hypothesis.probability-outcome)**2;
 return {observedReturnPct:Number((change*100).toFixed(6)),directionOutcome:outcome===1?'CORRECT':'INCORRECT',
  brierScore:score===null?null:Number(score.toFixed(6)),neutralBrierBaseline:.25,
  sampleSize:1,method:'PRECOMMITTED_DIRECTIONAL_OUTCOME',financialPnl:null,
  warning:'One observation cannot establish calibration, causal investment skill, or executable paper returns.'};
}
function create({directory,now=Date.now,autonomy,oversight,paperSpot=null,paperPerp=null}={}){
 if(!directory||!autonomy||!oversight)throw Error('V022_INSTITUTIONAL_DEPENDENCIES_REQUIRED');
 const file=path.join(directory,'institutional-investment-v022.json');
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{format:fmt,research:[],hypotheses:[],evaluations:[],decisions:[],monitoring:[],lessons:[],events:[]};
 const state=()=>({research:db.research,hypotheses:db.hypotheses,evaluations:db.evaluations,decisions:db.decisions,monitoring:db.monitoring,lessons:db.lessons});
 function verify(){
  if(fs.existsSync(file)&&sha(JSON.parse(fs.readFileSync(file,'utf8')))!==sha(db))throw Error('V022_INVESTMENT_DISK_CHANGED');
  if(db.format!==fmt||!['research','hypotheses','evaluations','decisions','monitoring','lessons','events'].every(x=>Array.isArray(db[x])))throw Error('V022_INVESTMENT_SCHEMA');
  let prev='GENESIS';for(const [i,e] of db.events.entries()){const {hash,...body}=e;
   if(e.seq!==i+1||e.prev!==prev||e.hash!==sha(body))throw Error('V022_INVESTMENT_EVENT_TAMPERED');prev=e.hash;}
  if(db.events.length&&db.events.at(-1).stateHash!==sha(state()))throw Error('V022_INVESTMENT_STATE_TAMPERED');
  for(const k of ['hypotheses','evaluations','decisions','monitoring','lessons'])for(const x of db[k]){const {digest,...body}=x;if(x.digest!==sha(body))throw Error('V022_INVESTMENT_RECORD_TAMPERED');}
  return true;
 }
 verify();
 const seal=x=>({...x,digest:sha(x)});
 function commit(type,id,details={}){
  const event={seq:db.events.length+1,prev:db.events.at(-1)?.hash||'GENESIS',at:new Date(now()).toISOString(),type,id,details:clone(details),stateHash:sha(state())};
  event.hash=sha(event);db.events.push(event);fs.mkdirSync(directory,{recursive:true});write(file,db);
 }
 function observationFor(symbol,before=now()){
  const hits=oversight.status().evidence.filter(x=>x.decision==='VERIFIED'&&x.kind==='PERPETUAL_MARKET'&&x.symbol===symbol&&Date.parse(x.observedAt)<=before&&Date.parse(x.checkedAt)<=before);
  return hits.sort((a,b)=>b.observedAt.localeCompare(a.observedAt))[0]||null;
 }
 function ingestJob(job){
  verify();if(!job?.id||!/^\w[\w-]{6,}$/.test(job.id))return {status:'IGNORED_INVALID'};
  const existing=db.research.find(x=>x.id===job.id),modified=job.status!==existing?.status||job.updatedAt!==existing?.updatedAt||
   (job.steps?.filter(s=>s.status==='COMPLETED').length||0)!==(existing?.completedSteps||0)||
   (job.modelCalls?.length||0)!==(existing?.modelCalls||0);
  if(!existing||modified){const entry={id:job.id,title:txt(job.title,140),symbol:txt(job.symbol,15),status:txt(job.status,40),origin:txt(job.origin,60),
   createdAt:job.createdAt,updatedAt:job.updatedAt,sourceJob:'V830_AUTHORITATIVE_RESEARCH',modelCalls:job.modelCalls?.length||0,
   completedSteps:job.steps?.filter(s=>s.status==='COMPLETED').length||0,
   meaningfulContributions:job.steps?.filter(s=>['AGENT','CHALLENGE','SYNTHESIS'].includes(s.kind)&&s.status==='COMPLETED'&&s.receipt?.receiptId).length||0,
   evidenceJobId:job.id};
   if(existing)db.research[db.research.indexOf(existing)]=entry;else db.research.push(entry);
   commit('SOURCE_RESEARCH_SYNC',job.id,{status:entry.status,completedSteps:entry.completedSteps});
  }
  if(job.status!=='COMPLETED'||db.hypotheses.some(x=>x.jobId===job.id))return {status:job.status};
  if(!qualifyingResearch(job))return {status:'COMPLETED_RESEARCH_NOT_QUALIFIED_FOR_FORECAST'};
  const last=job.steps.at(-1);
  if(!last.result?.structuredHypothesis)return {status:'COMPLETED_NO_MACHINE_READABLE_HYPOTHESIS'};
  let hypothesis;try{hypothesis=validateHypothesis(last.result.structuredHypothesis,job);}catch(e){return {status:'HYPOTHESIS_INVALID',error:e.message};}
  const baseline=observationFor(job.symbol,now());
  const admittedAt=new Date(now()).toISOString();
  const baseFresh=baseline&&now()-Date.parse(baseline.retrievedAt)<30000&&Date.parse(baseline.observedAt)<=now();
  const row=seal({id:'h022-'+sha(job.id).slice(0,24),jobId:job.id,createdAt:admittedAt,
   specialistContributors:job.steps.filter(s=>['AGENT','CHALLENGE','SYNTHESIS'].includes(s.kind)&&s.receipt?.receiptId).map(s=>({agent:s.agent,step:s.id,receiptId:s.receipt.receiptId,kind:s.kind})),
   originalSynthesisReceipt:last.receipt.receiptId,synthesisHash:sha(last.result),...hypothesis,
   baselinePrice:baseFresh?baseline.value:null,baselineEvidenceId:baseFresh?baseline.id:null,
   targetAt:new Date(now()+hypothesis.horizonDays*86400000).toISOString(),
   status:baseFresh?'PRECOMMITTED_RESEARCH_FORECAST':'BASELINE_UNVERIFIED',strategyQualification:'NOT_QUALIFIED',
   paperTradingAuthority:'NONE',riskApproval:'NOT_ISSUED',source:'ACTUAL_V830_COMPLETED_RECEIPTS'});
  db.hypotheses.push(row);commit('EVIDENCE_LINKED_HYPOTHESIS_RECORDED',row.id,{jobId:job.id,status:row.status,baselineEvidenceId:row.baselineEvidenceId});
  // No-trade is the deterministic default, not a fabricated specialist paper vote.
  const noTrade=seal({id:'d022-'+sha(row.id).slice(0,24),hypothesisId:row.id,recordedAt:new Date(now()).toISOString(),
   action:'NO_TRADE',reason:row.status==='BASELINE_UNVERIFIED'?'NO_TRUSTED_BASELINE':'NO_QUALIFIED_STRATEGY_AND_NO_STANDING_PAPER_AUTHORITY',
   authority:'DETERMINISTIC_POLICY_NOT_AGENT_VOTE',paperOrderId:null,sourceReceipt:row.originalSynthesisReceipt});
  db.decisions.push(noTrade);commit('NON_FINANCIAL_NO_TRADE_DECISION',noTrade.id,{hypothesisId:row.id,reason:noTrade.reason});
  return clone(row);
 }
 function ingestObservation(input){
  const result=oversight.inspect(input,{context:'V022_INVESTMENT_MONITOR'});
  if(result.decision!=='VERIFIED')return {status:'DATA_BLOCKED',evidenceId:result.id,reasons:result.reasons};
  verify();let count=0;
  for(const h of db.hypotheses){
   // Read-only thesis monitoring; never modifies the original forecast or positions.
   if(h.symbol===result.symbol&&h.status==='PRECOMMITTED_RESEARCH_FORECAST'&&Date.parse(result.observedAt)<Date.parse(h.targetAt)
     &&Date.parse(result.observedAt)>Date.parse(h.createdAt)&&Number.isFinite(h.baselinePrice)){
    const change=result.value/h.baselinePrice-1;
    const against=h.direction==='LONG'?change<=-.05:h.direction==='SHORT'?change>=.05:Math.abs(change)>=.05;
    if(against&&!db.monitoring.some(x=>x.hypothesisId===h.id&&x.code==='PRICE_DIVERGENCE_REVIEW_DUE')){
     const monitor=seal({id:'m022-'+sha(h.id+'|PRICE_DIVERGENCE_REVIEW_DUE').slice(0,24),hypothesisId:h.id,
      at:new Date(now()).toISOString(),sourceEvidenceId:result.id,code:'PRICE_DIVERGENCE_REVIEW_DUE',priceChangePct:Number((change*100).toFixed(3)),
      action:'REQUEST_RESEARCH_REVIEW_NOT_ORDER_MODIFICATION',modelReview:'NOT_DISPATCHED'});
     db.monitoring.push(monitor);commit('THESIS_RISK_OBSERVATION',monitor.id,{hypothesisId:h.id,sourceEvidenceId:result.id});
    }
   }
   if(h.symbol!==result.symbol||h.status!=='PRECOMMITTED_RESEARCH_FORECAST'||db.evaluations.some(e=>e.hypothesisId===h.id))continue;
   if(Date.parse(result.observedAt)<Date.parse(h.targetAt)||Date.parse(result.observedAt)<=Date.parse(h.createdAt))continue;
   const metrics=evaluateForecast(h,result);
   const e=seal({id:'e022-'+sha(h.id+'|'+result.id).slice(0,24),hypothesisId:h.id,createdAt:new Date(now()).toISOString(),
    outcomeEvidenceId:result.id,originalForecastDigest:h.digest,originalHypothesisAt:h.createdAt,model:'DETERMINISTIC_INDEPENDENT_SCORER',...metrics,
    confidence:'SINGLE_OBSERVATION_INSUFFICIENT',paperLedgerResult:'NOT_COMPUTED_FROM_FORECAST'});
   db.evaluations.push(e);commit('INDEPENDENT_FORECAST_OUTCOME_RECORDED',e.id,{hypothesisId:h.id,outcomeEvidenceId:result.id});count++;
  }
  return {status:'VERIFIED_OBSERVATION',evidenceId:result.id,forecastsEvaluated:count};
 }
 function sourceEvent(payload){
  // Producer is the real V830 journal. Event notifications do not authorize paid work.
  try{
   if(['PUBLIC_PROVIDER_OBSERVATION_REJECTED','PUBLIC_PROVIDER_FETCH_FAILED'].includes(payload?.event?.type)){
    const d=payload.event.details||{};const at=new Date(now()).toISOString();
    const item=oversight.inspect({kind:'PERPETUAL_MARKET',provider:d.provider||'UNAVAILABLE',symbol:d.symbol||'UNKNOWN',
     value:d.markPx??null,sourceDigest:d.sourceDigest||'',observedAt:d.observedAt||at,
     retrievedAt:d.retrievedAt||at,reportedStatus:'UNVERIFIED'},
     {context:'V830_SOURCE_REJECTED',relatedId:null});
    if(item.decision==='BLOCKED'){
     const pending=oversight.status().incidents.find(x=>x.evidenceId===item.id&&x.status==='OPEN');
     if(pending)oversight.examine(pending.id); // deterministic assessment only, never a fictitious Hale model completion
    }
   }
   if(payload?.event?.type==='OBSERVED_PUBLIC_DERIVATIVES_REFERENCE'&&payload.observations){
    const x=payload.observations.find(y=>y.symbol===payload.event.details.symbol&&y.sourceDigest===payload.event.details.sourceDigest);
    if(x)ingestObservation({kind:'PERPETUAL_MARKET',provider:x.provider||'UNVERIFIED',symbol:x.symbol,
     value:x.price,sourceDigest:x.sourceDigest,observedAt:x.observedAt||x.at,retrievedAt:x.retrievedAt||x.at,reportedStatus:'VERIFIED'});
   }
   if(payload.job)ingestJob(payload.job);
  }catch(e){lastError=txt(e.message,300);}
 }
 let lastError=null;
 function sync(){
  verify();const jobs=autonomy.status().jobs||[];let items=0,added=0;
  for(const brief of jobs){try{const result=ingestJob(autonomy.detail(brief.id));items++;if(result?.id?.startsWith('h022-'))added++;}catch(e){lastError=txt(e.message,250);}}
  return {source:'REAL_V830_JOURNAL',jobsInspected:items,newHypotheses:added,error:lastError};
 }
 function accounts(){
  return ['spot','derivatives'].map((name,i)=>{try{const source=i?paperPerp:paperSpot,summary=source?.summary();
   return {name,status:source?'READ_ONLY_CONNECTED':'UNAVAILABLE',positions:summary?.positions?.length??null,enabled:summary?.enabled??null};}
   catch(e){return {name,status:'UNVERIFIED',error:txt(e.message)};}});
 }
 function status(){verify();const research=clone(db.research.slice(-100).reverse()),hypotheses=clone(db.hypotheses.slice(-100).reverse()),evaluations=clone(db.evaluations.slice(-100).reverse());
  const scored=db.evaluations.filter(x=>Number.isFinite(x.brierScore)),n=scored.length;
  const score=n?scored.reduce((t,x)=>t+x.brierScore,0)/n:null;
  const outcomes=db.evaluations.length;
  const accuracy=outcomes?db.evaluations.filter(x=>x.directionOutcome==='CORRECT').length/outcomes:null;
  return {version:'GD03-DIRECTIVE-022',state:autonomy.status().status,source:'PERSISTED_REAL_V830_JOURNAL',
   research,hypotheses,evaluations,decisions:clone(db.decisions.slice(-100).reverse()),monitoring:clone(db.monitoring.slice(-100).reverse()),
   evaluationSummary:{sampleSize:outcomes,probabilisticSampleSize:n,meanBrier:score===null?null:Number(score.toFixed(5)),
    directionalAccuracy:accuracy===null?null:Number(accuracy.toFixed(5)),neutralBrierReference:.25,
    interpretation:outcomes<30?'INSUFFICIENT_PROSPECTIVE_SAMPLE':'EXPLORATORY_NOT_CAUSAL_PROOF'},
   lessons:clone(db.lessons),dataIntegrity:oversight.status().counters,paperAccounts:accounts(),
   capabilities:{autonomousResearch:'EXISTING_BOUNDED_V830_WITH_OWNER_MANDATE',hypothesisExtraction:'STRUCTURED_REAL_RECEIPTS_ONLY',
    independentForecastEvaluation:'DETERMINISTIC_WHEN_FUTURE_VERIFIED_PROVIDER_OBSERVATION_AVAILABLE',
    automaticPaperEntry:'BLOCKED_NO_APPROVED_STANDING_V705_AUTONOMOUS_EXECUTION_POLICY',
    tradeMonitoring:'EXISTING_V709_SEPARATE_BOUNDED_OWNER_MANDATE',independentHaleModelReview:'NOT_VERIFIED',
    confirmedLearningUplift:'NOT_DEMONSTRATED',engineering:'ORIGINAL_JARVIS_GENESIS_GD02_UNMODIFIED'},
   liveTrading:'DISABLED',lastError};
 }
 return {ingestJob,ingestObservation,sourceEvent,sync,status,verify,file};
}
module.exports={create,validateHypothesis,qualifyingResearch,evaluateForecast};
