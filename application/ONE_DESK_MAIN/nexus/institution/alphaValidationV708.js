'use strict';
/** v7.0.8 institutional alpha research. NO model calls, broker API, paper-account writes or execution authority.
 * All conclusions are RESEARCH ONLY; immutable archived inputs and time-availability guards are mandatory.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {write}=require('../persistJSON');
const {hash}=require('../quantDataV4');
const {RULES,positionSignal,metrics}=require('../quantResearchV4');
const {localOnly}=require('../hermesGatewayProbe');
const FORMAT='ld-alpha-708-1',ROOT=path.join(__dirname,'..','data','alpha-v708');
const STAGES=['DRAFT','DATA_VERIFIED','BACKTESTED','OUT_OF_SAMPLE_EVALUATED','SHADOW_TESTING','PAPER_ELIGIBLE','PAPER_ACTIVE','BLOCKED','INVALIDATED','SUSPENDED'];
const round=v=>Number.isFinite(v)?Number(v.toFixed(9)):null;
const fail=s=>{const e=Error(s);e.code=s;throw e;};
const validTime=s=>typeof s==='string'&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString()===s;
const recordDigest=x=>hash(Object.fromEntries(Object.entries(x).filter(([k])=>k!=='digest')));
const strictNumber=(v,min,max,name)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)fail(name);return v;};
const positive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0;
const safeText=(x,max=500)=>typeof x==='string'?x.trim().slice(0,max):'';
function researchDiagnostics(trace,position='baselinePosition',net='baseline'){
 let active=false,capital=1,closed=[];const returns=trace.map(r=>r[net]);
 let turnover=0;
 for(const r of trace){const p=r[position],delta=net==='baseline'?r.baselineTurnover:net==='memory'?r.memoryTurnover:r.buyHoldTurnover;
  turnover+=delta;
  if(p){active=true;capital*=1+r[net];}
  else if(active){capital*=1+r[net];closed.push(capital-1);capital=1;active=false;}
 }
 const positive=closed.filter(x=>x>0),negative=closed.filter(x=>x<0);
 const downside=returns.filter(x=>x<0),downsideSd=downside.length?Math.sqrt(downside.reduce((a,b)=>a+b*b,0)/returns.length):null;
 const mean=returns.length?returns.reduce((a,b)=>a+b,0)/returns.length:0;
 const annual=365;
 const byRegime={};for(const regime of ['LOW_VOL','MODERATE_VOL','HIGH_VOL','UNCLASSIFIED']){const xs=trace.filter(x=>x.regime===regime).map(x=>x[net]);if(xs.length)byRegime[regime]={bars:xs.length,return:metrics(xs,annual).return};}
 return {closedTrades:closed.length,openTradesOmitted:active?1:0,winRate:closed.length?round(positive.length/closed.length):null,
  avgWin:positive.length?round(positive.reduce((a,b)=>a+b,0)/positive.length):null,
  avgLoss:negative.length?round(negative.reduce((a,b)=>a+b,0)/negative.length):null,
  profitFactor:negative.length?round(positive.reduce((a,b)=>a+b,0)/Math.abs(negative.reduce((a,b)=>a+b,0))):null,
  avgClosedTradeReturn:closed.length?round(closed.reduce((a,b)=>a+b,0)/closed.length):null,
  sortino:downsideSd?round(mean/downsideSd*Math.sqrt(annual)):null,
  turnover:round(turnover),byRegime,
  caveat:'Closed trades are defined from fixed OOS model transitions only. Open holdings excluded; prior-close hypothetical fills.'};
}
function feeOptions(b={}){const f=b.feeBps??10,s=b.slippageBps??5;
 if(!Number.isInteger(f)||f<0||f>100||!Number.isInteger(s)||s<0||s>100)fail('ALPHA_INVALID_COST_BPS');
 return {feeBps:f,slippageBps:s};}
function regimes(closes,i){const window=closes.slice(i-20,i+1),r=[];
 for(let k=1;k<window.length;k++)r.push(window[k]/window[k-1]-1);
 if(r.length<20)return 'UNCLASSIFIED';const avg=r.reduce((a,b)=>a+b,0)/r.length;
 const vol=Math.sqrt(r.reduce((a,b)=>a+(b-avg)**2,0)/r.length);
 return vol>=0.035?'HIGH_VOL':vol>=0.015?'MODERATE_VOL':'LOW_VOL';
}
function bootstrapAdjusted(deltas,comparisons=1,{draws=1000,blockSize=7,seed=708008}={}){
 if(!Array.isArray(deltas)||deltas.length<30||deltas.some(x=>!Number.isFinite(x)))return {status:'INSUFFICIENT_SAMPLE',n:deltas?.length||0};
 if(!Number.isInteger(comparisons)||comparisons<1||comparisons>10000)fail('ALPHA_INVALID_MULTIPLE_TEST_COUNT');
 let x=seed>>>0;const rnd=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
 const b=Math.max(1,Math.min(blockSize,deltas.length)),values=[];
 for(let d=0;d<draws;d++){let sum=0,k=0;while(k<deltas.length){const start=Math.floor(rnd()*deltas.length);for(let j=0;j<b&&k<deltas.length;j++,k++)sum+=deltas[(start+j)%deltas.length];}values.push(sum/deltas.length);}
 values.sort((a,b)=>a-b);const alpha=Math.max(0.0001,.05/comparisons),left=values[Math.max(0,Math.floor((alpha/2)*draws))],right=values[Math.min(draws-1,Math.ceil((1-alpha/2)*draws)-1)];
 return {status:'EXPLORATORY_DEPENDENCE_AWARE_INTERVAL',n:deltas.length,draws,blockSize:b,comparisons,correction:'Bonferroni simultaneous bootstrap percentile intervals (exploratory; not a formal data-snooping test)',alphaFamily:.05,lower:round(left),upper:round(right),lowerAboveZero:left>0};
}
function evaluateFixed(dataset,strategy,{feeBps=10,slippageBps=5,memory=[]}={}){
 if(!RULES[strategy])fail('ALPHA_UNREGISTERED_RULE');const rows=dataset?.rows;
 if(!Array.isArray(rows)||rows.length<300||rows.length>6500||!rows.every((r,i)=>positive(r.close)&&typeof r.date==='string'&&(!i||rows[i-1].date<r.date)))fail('ALPHA_DATASET_REQUIRES_ASCENDING_300_BARS');
 feeOptions({feeBps,slippageBps});const closes=rows.map(x=>x.close),annual=dataset.calendar==='CONTINUOUS'?365:252;
 const first=Math.max(180,Math.floor(rows.length*.55)),window=Math.floor((rows.length-first)/3);
 if(window<30)fail('ALPHA_INSUFFICIENT_OOS_FOLDS');
 const folds=[],baseline=[],enhanced=[],buyhold=[],cash=[],complement=[],trace=[];
 for(let fold=0;fold<3;fold++){
  const start=first+fold*window,end=fold===2?rows.length:start+window;
  let previousBase=0,previousEnhanced=0,previousBuy=0,previousComplement=0,enhancedEligible=0;
  const fr=[],fe=[],fb=[];
  for(let t=start;t<end;t++){
   // t-2 = last known historical close for signal. No current return bar or t-1 reference in the signal.
   const decisionDate=rows[t-2].date+'T23:59:59.999Z';
   const direction=positionSignal(strategy,closes,t-2,previousBase>0?1:0);
   const regime=regimes(closes,t-2);
   const eligible=memory.filter(m=>m.strategy===strategy&&m.assetId===dataset.assetId&&m.status==='VERIFIED_OBSERVATION'&&m.effect==='REDUCE_RISK'&&m.regime===regime&&validTime(m.availableAt)&&Date.parse(m.availableAt)<=Date.parse(decisionDate));
   // Multiple lessons do not compound mechanically: any valid preceding observation only reduces 1x allocation to 0.5x.
   const base=direction,adjusted=eligible.length?base*.5:base,ret=closes[t]/closes[t-1]-1;
   const cost=(feeBps+slippageBps)/10000;
   const br=base*ret-Math.abs(base-previousBase)*cost,er=adjusted*ret-Math.abs(adjusted-previousEnhanced)*cost;
   const bh=ret-Math.abs(1-previousBuy)*cost,complementHold=1-base,placebo=complementHold*ret-Math.abs(complementHold-previousComplement)*cost;
   if([br,er,bh,placebo].some(v=>!Number.isFinite(v)||v<=-1))fail('ALPHA_INVALID_RETURNS');
   const observation={fold:fold+1,date:rows[t].date,signalThrough:rows[t-2].date,executionReference:rows[t-1].date,
    grossReturn:round(ret),baselineTurnover:round(Math.abs(base-previousBase)),memoryTurnover:round(Math.abs(adjusted-previousEnhanced)),buyHoldTurnover:round(Math.abs(1-previousBuy)),
    regime,baselinePosition:base,memoryPosition:adjusted,eligibleLessonIds:eligible.map(x=>x.id),
    baseline:round(br),memory:round(er),buyHold:round(bh),complement:round(placebo),cash:0};
   if(eligible.length)enhancedEligible++;fr.push(br);fe.push(er);fb.push(bh);baseline.push(br);enhanced.push(er);buyhold.push(bh);complement.push(placebo);cash.push(0);trace.push(observation);
   previousBase=base;previousEnhanced=adjusted;previousBuy=1;previousComplement=complementHold;
  }
  folds.push({fold:fold+1,trainThrough:rows[start-1].date,firstOos:rows[start].date,lastOos:rows[end-1].date,
   bars:end-start,baseline:metrics(fr,annual),memory:metrics(fe,annual),buyHold:metrics(fb,annual),eligibleMemoryBars:enhancedEligible});
 }
 const difference=enhanced.map((v,i)=>v-baseline[i]),benchmarkDelta=baseline.map((v,i)=>v-buyhold[i]);
 const family=Math.max(1,3+(memory.length||0));
 return {rule:strategy,datasetId:dataset.id,datasetHash:dataset.contentHash,calendar:dataset.calendar,source:dataset.sourceName,
  provenance:dataset.synthetic?'SYNTHETIC_TEST_DATA':dataset.verifiedProvider?'PUBLIC_PROVIDER_CANDLES_NOT_EXECUTION_PROOF':'USER_PROVIDED_UNVERIFIED',
  rows:rows.length,period:{firstTrain:rows[0].date,trainThrough:rows[first-1].date,firstOos:rows[first].date,lastOos:rows.at(-1).date},
  options:{feeBps,slippageBps,foldCount:3,lagBars:2,comparisons:family},folds,
  oos:{baseline:metrics(baseline,annual),memory:metrics(enhanced,annual),buyHold:metrics(buyhold,annual),cash:metrics(cash,annual),negativeControl:metrics(complement,annual),
   barAndTradeDiagnostics:{baseline:researchDiagnostics(trace),memory:researchDiagnostics(trace,'memoryPosition','memory')},
   memoryDeltaMean:round(difference.reduce((a,b)=>a+b,0)/difference.length),
   baselineVsBuyHoldMean:round(benchmarkDelta.reduce((a,b)=>a+b,0)/benchmarkDelta.length),
   memoryBootstrap:bootstrapAdjusted(difference,family),baselineVsBuyHoldBootstrap:bootstrapAdjusted(benchmarkDelta,family),
   oosBars:baseline.length,eligibleMemoryBars:trace.filter(x=>x.eligibleLessonIds.length).length},
  costStress:[1,2,4].map(mult=>{const cb=(feeBps+slippageBps)*mult/10000;return {multiple:mult,costBps:(feeBps+slippageBps)*mult,
   baseline:metrics(trace.map(t=>t.baselinePosition*t.grossReturn-t.baselineTurnover*cb),annual),
   memory:metrics(trace.map(t=>t.memoryPosition*t.grossReturn-t.memoryTurnover*cb),annual),
   buyHold:metrics(trace.map(t=>t.grossReturn-t.buyHoldTurnover*cb),annual),
   method:'Recalculated frozen signals on identical OOS bars with increased transaction-cost assumptions; theoretical fills only.'};}),
  trace,limits:['Historical fills are prior-close assumptions, not exchange confirmations.','No lookahead: t-2 signal, t-1 reference, t return.',
  'Three contiguous OOS folds use frozen fixed rule; no tuning or untouched-holdout certification.','Multiple prior experiments contaminate purported untouched holdouts.',
  'Correlation across forecast labels and returns means confidence intervals are exploratory.','Memory observations logged after a date cannot affect that date.']};
}
function create({directory=ROOT,catalog,clock=()=>new Date().toISOString()}={}){
 if(!catalog||typeof catalog.get!=='function')fail('ALPHA_IMMUTABLE_QUANT_CATALOGUE_REQUIRED');
 fs.mkdirSync(directory,{recursive:true});const file=path.join(directory,'alpha-journal.json');
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{format:FORMAT,strategies:[],experiments:[],memory:[],shadow:[],outcomes:[],reviews:[],events:[]};
 function check(){if(fs.existsSync(file)){
  // A second process or manual editor may have changed the journal after startup.
  // Do not trust an earlier in-memory verification when the on-disk source of truth has diverged.
  let disk;try{disk=JSON.parse(fs.readFileSync(file,'utf8'));}catch{fail('ALPHA_ON_DISK_JOURNAL_UNREADABLE');}
  if(hash(disk)!==hash(db))fail('ALPHA_ON_DISK_STATE_DIVERGED');
 }
 if(db.format!==FORMAT||!['strategies','experiments','memory','shadow','outcomes','reviews','events'].every(k=>Array.isArray(db[k]))|| (db.institutionalEvidence!==undefined&&!Array.isArray(db.institutionalEvidence)))fail('ALPHA_ARCHIVE_FORMAT_INVALID');
  for(const k of ['strategies','experiments','memory','shadow','outcomes','reviews','institutionalEvidence'])for(const r of (db[k]||[]))if(r.digest!==recordDigest(r))fail('ALPHA_'+k.toUpperCase()+'_INTEGRITY_ERROR');
  let previous='GENESIS';for(let i=0;i<db.events.length;i++){const e=db.events[i];if(e.ordinal!==i+1||e.previous!==previous||e.digest!==recordDigest(e))fail('ALPHA_EVENT_CHAIN_TAMPERED');previous=e.digest;}
  for(const e of db.experiments){const d=catalog.get(e.datasetId);if(d.contentHash!==e.datasetHash)fail('ALPHA_DATASET_INTEGRITY_CHANGED');}
  return {integrity:'local-sha256-hash-chains-not-cryptographically-signed',counts:{strategies:db.strategies.length,experiments:db.experiments.length,memory:db.memory.length,shadow:db.shadow.length,outcomes:db.outcomes.length,reviews:db.reviews.length,institutionalEvidence:db.institutionalEvidence?.length||0},eventHead:previous};}
 check();
 const save=()=>write(file,db);function event(type,details){const e={ordinal:db.events.length+1,at:clock(),type,details,previous:db.events.at(-1)?.digest||'GENESIS'};e.digest=recordDigest(e);db.events.push(e);save();}
 const append=(key,body)=>{const r={...body,digest:recordDigest(body)};db[key].push(r);event(key+'.added',{id:r.id,digest:r.digest});return structuredClone(r);};
 const requireStrategy=id=>{check();const s=db.strategies.find(s=>s.id===id);if(!s)fail('ALPHA_UNKNOWN_STRATEGY');return s;};
 const requireExperiment=id=>{check();const e=db.experiments.find(e=>e.id===id);if(!e)fail('ALPHA_UNKNOWN_EXPERIMENT');return e;};
 function register({name,hypothesis,rule='ma-crossover',assetId='btc',origin='OWNER',rationale,versionOf=null}={}){
  check();if(db.strategies.length>=100)fail('ALPHA_STRATEGY_CAPACITY');
  if(!RULES[rule]||!['btc','eth','sol','doge'].includes(assetId)||safeText(name,100).length<3||safeText(hypothesis,800).length<20)fail('ALPHA_MACHINE_TESTABLE_STRATEGY_REQUIRED');
  if(versionOf){const old=requireStrategy(versionOf);if(old.assetId!==assetId)fail('ALPHA_VERSION_ASSET_CONFLICT');}
  const body={id:crypto.randomUUID(),createdAt:clock(),name:safeText(name,100),hypothesis:safeText(hypothesis,800),rationale:safeText(rationale,700),rule,ruleDefinition:RULES[rule],assetId,origin:safeText(origin,80)||'OWNER',versionOf,version:versionOf?1+requireStrategy(versionOf).version:1,
   entry:'EXISTING_FIXED_RULE_DELAYED_T_MINUS_2',exit:'EXISTING_FIXED_RULE_EXIT',sizing:'ONE_UNIT_LONG_OR_FLAT_RESEARCH_ONLY',
   risk:'NO_PAPER_ORDER_AUTHORITY',stage:'DRAFT',format:FORMAT};return append('strategies',body);
 }
 function report({strategyId,datasetId,feeBps=10,slippageBps=5,approval}={}){
  if(approval!=='RUN OFFLINE ALPHA RESEARCH')fail('ALPHA_OWNER_EXPERIMENT_APPROVAL_REQUIRED');
  if(db.experiments.length>=120)fail('ALPHA_EXPERIMENT_CAPACITY');const s=requireStrategy(strategyId),d=catalog.get(datasetId);
  if(s.assetId!==d.assetId)fail('ALPHA_STRATEGY_DATASET_MISMATCH');
  const memory=db.memory.filter(m=>m.strategy===s.rule&&m.assetId===s.assetId&&m.status==='VERIFIED_OBSERVATION');
  const priorHoldoutRuns=db.experiments.filter(x=>x.datasetId===datasetId).length;
  const outcome=evaluateFixed(d,s.rule,{feeBps,slippageBps,memory});
  // Record hypotheses and attempted experiments even when the comparison is negative; never cherry-pick based on returns.
  const body={id:crypto.randomUUID(),strategyId:s.id,strategyDigest:s.digest,datasetId,datasetHash:d.contentHash,createdAt:clock(),
   memoryIds:memory.map(x=>x.id),memorySnapshot:memory,comparison:'MATCHED_BASELINE_VS_TIMESTAMP_SAFE_MEMORY',
   holdoutStatus:priorHoldoutRuns===0?'FIRST_USE_IN_THIS_RESEARCH_ARCHIVE_NOT_CERTIFIED_UNTOUCHED':'REUSED_HOLDOUT_SELECTION_BIAS',
   priorHoldoutExperiments:priorHoldoutRuns,
   results:outcome,qualification:qualificationFor(outcome,0),reproducibility:'RERUN_FROM_PRESERVED_DATASET_AND_LESSON_SNAPSHOT',
   verification:'DETERMINISTIC_OFFLINE_RESEARCH_NOT_LIVE_ALPHA'};
  return append('experiments',body);
 }
 function qualificationFor(result,settled=0){
  if(result.provenance==='SYNTHETIC_TEST_DATA')return {label:'NO_DEMONSTRATED_EDGE',reasons:['Synthetic demonstration data cannot establish economic advantage.']};
  if(result.provenance!=='PUBLIC_PROVIDER_CANDLES_NOT_EXECUTION_PROOF')return {label:'NO_DEMONSTRATED_EDGE',reasons:['User-supplied historical source has not been independently verified; cannot substantiate an edge.']};
  if(result.oos.baseline.return===null||result.oos.baselineVsBuyHoldMean<=0||!result.oos.baselineVsBuyHoldBootstrap.lowerAboveZero)return {label:'NO_DEMONSTRATED_EDGE',reasons:['No conservatively supported after-cost advantage over buy and hold on exploratory OOS assessment.']};
  return {label:'PROMISING_BUT_UNPROVEN',reasons:[`Only ${settled} settled prospective shadow observations; minimum 30 non-overlapping events and independent data audit required.`,`Backtest evidence alone cannot promote to a paper account.`]};
 }
 function lesson({experimentId,observation,interpretation,regime,effect='REDUCE_RISK',status='INTERPRETATION',approval}={}){
  if(approval!=='RECORD RESEARCH LESSON')fail('ALPHA_OWNER_MEMORY_APPROVAL_REQUIRED');const e=requireExperiment(experimentId),s=requireStrategy(e.strategyId);
  if(status==='VERIFIED_OBSERVATION'&&e.results.provenance!=='PUBLIC_PROVIDER_CANDLES_NOT_EXECUTION_PROOF')fail('ALPHA_VERIFIED_MEMORY_REQUIRES_PUBLIC_PROVIDER_EVIDENCE');
  if(db.memory.length>=200)fail('ALPHA_MEMORY_CAPACITY');
  if(!['HIGH_VOL','MODERATE_VOL','LOW_VOL'].includes(regime)||effect!=='REDUCE_RISK'||!['VERIFIED_OBSERVATION','INTERPRETATION'].includes(status)||safeText(observation,700).length<15)fail('ALPHA_UNSUPPORTED_LESSON');
  const body={id:crypto.randomUUID(),createdAt:clock(),availableAt:clock(),evidenceId:experimentId,evidenceDigest:e.digest,
   observation:safeText(observation,700),interpretation:safeText(interpretation,700),regime,effect,assetId:s.assetId,strategy:s.rule,status,
   historicalEffectiveBeforeCreatedAt:false,authority:'RESEARCH_ONLY_DOES_NOT_FILTER_LIVE_ORDERS'};
  return append('memory',body);
 }
 function reproduce(id){const e=requireExperiment(id),d=catalog.get(e.datasetId);const s=requireStrategy(e.strategyId);
  const r=evaluateFixed(d,s.rule,{feeBps:e.results.options.feeBps,slippageBps:e.results.options.slippageBps,memory:e.memorySnapshot});
  if(hash(r)!==hash(e.results))fail('ALPHA_EXPERIMENT_REPRODUCIBILITY_FAILURE');return {experimentId:id,reproducible:true,actualHash:hash(r),storedHash:hash(e.results),datasetHash:d.contentHash,method:'COMPLETE_DETERMINISTIC_RERUN'};
 }
 function shadowSignal({strategyId,datasetId,horizonDays=7,approval}={}){
  if(approval!=='RECORD PROSPECTIVE SHADOW SIGNAL')fail('ALPHA_SHADOW_OWNER_APPROVAL_REQUIRED');const s=requireStrategy(strategyId),d=catalog.get(datasetId);
  if(s.assetId!==d.assetId||d.synthetic||!d.verifiedProvider)fail('ALPHA_SHADOW_VERIFIED_PUBLIC_DATA_REQUIRED');
  if(db.shadow.length>=350)fail('ALPHA_SHADOW_CAPACITY');if(!Number.isInteger(horizonDays)||horizonDays<1||horizonDays>30)fail('ALPHA_BAD_FORECAST_HORIZON');
  const last=d.rows.at(-1),lastCloseAt=Date.parse(last.date+'T00:00:00Z')+86400000,now=Date.parse(clock());
  if(!Number.isFinite(now)||lastCloseAt>now||now-lastCloseAt>72*3600000)fail('ALPHA_SHADOW_NEEDS_FRESH_CLOSED_MARKET_BAR');
  const position=positionSignal(s.rule,d.rows.map(x=>x.close),d.rows.length-1,0),targetAt=new Date(now+horizonDays*86400000).toISOString();
  const key=hash({strategyId,datasetId,lastDate:last.date,horizonDays});const old=db.shadow.find(x=>x.key===key);if(old)return structuredClone(old);
  const body={id:crypto.randomUUID(),key,strategyId,createdAt:clock(),targetAt,horizonDays,datasetId,datasetHash:d.contentHash,
   instrument:d.instrument,assetId:s.assetId,decisionThrough:last.date,referencePrice:last.close,
   direction:position?'LONG':'FLAT',category:'PROSPECTIVE_DIRECTION_ONLY_NOT_A_FILL',status:'PENDING',costAssumptions:'NO_PAPER_FILL',paperAccountWrites:0};
  return append('shadow',body);
 }
 function settleShadow({signalId,datasetId,approval}={}){
  if(approval!=='REVIEW SHADOW OBSERVATION')fail('ALPHA_SHADOW_SETTLEMENT_APPROVAL_REQUIRED');check();
  const sig=db.shadow.find(x=>x.id===signalId);if(!sig)fail('ALPHA_SHADOW_SIGNAL_NOT_FOUND');
  const existing=db.outcomes.find(x=>x.signalId===signalId);if(existing)return structuredClone(existing);
  const now=Date.parse(clock());if(now<Date.parse(sig.targetAt))fail('ALPHA_SHADOW_TARGET_NOT_DUE');
  const d=catalog.get(datasetId);if(d.assetId!==sig.assetId||d.synthetic||!d.verifiedProvider||d.instrument!==sig.instrument)fail('ALPHA_SHADOW_INCOMPATIBLE_SOURCE');
  const candidate=d.rows.find(r=>Date.parse(r.date+'T00:00:00Z')+86400000>=Date.parse(sig.targetAt));
  if(!candidate||Date.parse(candidate.date+'T00:00:00Z')+86400000>now)fail('ALPHA_SHADOW_NO_POST_TARGET_CLOSED_BAR');
  const observedAt=new Date(Date.parse(candidate.date+'T00:00:00Z')+86400000).toISOString();
  if(Date.parse(observedAt)-Date.parse(sig.targetAt)>3*86400000)fail('ALPHA_SHADOW_SETTLEMENT_GAP_TOO_LONG');
  const actualReturn=candidate.close/sig.referencePrice-1;
  const body={id:crypto.randomUUID(),signalId,createdAt:clock(),targetAt:sig.targetAt,observedAt,sourceDatasetId:d.id,sourceHash:d.contentHash,
   referencePrice:sig.referencePrice,observedClose:candidate.close,marketReturn:round(actualReturn),
   directionalCorrect:sig.direction==='LONG'?actualReturn>0:sig.direction==='FLAT'?null:null,
   result:'DIRECTIONAL_OBSERVATION_NOT_HYPOTHETICAL_EXECUTED_PNL',
   marketEvidence:'PUBLIC_CANDLE_PROXY_NOT_EXCHANGE_EXECUTION'};
  return append('outcomes',body);
 }
 function evaluateQualification({strategyId}={}){
  const s=requireStrategy(strategyId),exp=db.experiments.filter(e=>e.strategyId===s.id);const last=exp.at(-1);
  const settled=db.outcomes.filter(o=>db.shadow.some(sh=>sh.id===o.signalId&&sh.strategyId===s.id));
  const status=last?qualificationFor(last.results,settled.length):{label:'NO_DEMONSTRATED_EDGE',reasons:['No recorded strategy experiment.']};
  return {strategyId,symbol:s.assetId,technicalStage:exp.length?'OUT_OF_SAMPLE_EVALUATED':'DRAFT',researchAssessment:status,
   experimentCount:exp.length,settledShadowCount:settled.length,holdoutStatus:last?.holdoutStatus||'NO_HOLDOUT',qualifiedForAutomaticTrading:false,
   paperPromotion:'DISABLED_UNTIL_SEPARATE_OWNER_APPROVAL_AND_LIVE_ACCEPTANCE',
   notes:'No automatic change to Meridian/Circuit, Dimon, either paper account or brokerage authority.'};
 }
 function reviewQualification({strategyId,decision='REJECT',rationale,approval}={}){
  if(approval!=='REVIEW ALPHA QUALIFICATION')fail('ALPHA_OWNER_QUALIFICATION_REVIEW_REQUIRED');
  const summary=evaluateQualification({strategyId});if(!['REJECT','REQUEST_MORE_EVIDENCE','APPROVE_SHADOW'].includes(decision)||safeText(rationale,700).length<12)fail('ALPHA_INVALID_QUALIFICATION_DECISION');
  if(decision==='APPROVE_SHADOW'&&(!summary.experimentCount||summary.researchAssessment.label==='NO_DEMONSTRATED_EDGE'))fail('ALPHA_INSUFFICIENT_EVIDENCE_FOR_SHADOW_REVIEW');
  // Owner approval is a research-state review only: NEVER an account or trading entitlement.
  return append('reviews',{id:crypto.randomUUID(),strategyId,at:clock(),decision,rationale:safeText(rationale,700),
   assessedStatus:summary.researchAssessment.label,authority:'RESEARCH_ONLY_NO_PAPER_OR_BROKER_PERMISSION'});
 }

 // v8.2: source-backed lifecycle observations in the EXISTING Alpha archive.
 // No research-lesson promotion, trade filter, model call, or financial mutation.
 function recordInstitutionalEvidence({id,workflowId,account,candidateId,meetingId,positionId,closeEventId,symbol=null,
   closedAt,availableAt,sourceDigest,sourceLedger,netPaperPnlUsd=null,executionUncertain=true,
   supervisionReviewIds=[],evidenceClass='SIMULATED_FINANCIAL_RESULT'}={}){
  check();if(typeof id!=='string'||!/^v820-[a-f0-9]{24}$/.test(id)||!workflowId||!candidateId||!meetingId||!positionId||!closeEventId||
     !['MODE_A_SPOT','MODE_B_DERIVATIVES'].includes(account)||!sourceDigest||!sourceLedger||
     !(symbol===null||/^(BTC|ETH|SOL|DOGE)$/.test(symbol))||!Number.isFinite(Date.parse(closedAt))||!Number.isFinite(Date.parse(availableAt))||Date.parse(availableAt)<Date.parse(closedAt)||
     (netPaperPnlUsd!==null&&!Number.isFinite(netPaperPnlUsd))||evidenceClass!=='SIMULATED_FINANCIAL_RESULT')fail('V820_INVALID_INSTITUTIONAL_SOURCE_EVIDENCE');
  const prior=(db.institutionalEvidence||[]).find(x=>x.id===id);
  if(prior){if(prior.sourceDigest!==sourceDigest||prior.closeEventId!==closeEventId)fail('V820_INSTITUTIONAL_EVIDENCE_CONFLICT');return {...structuredClone(prior),duplicate:true};}
  db.institutionalEvidence||=[];
  return append('institutionalEvidence',{id,workflowId,account,candidateId,meetingId,positionId,closeEventId,closedAt,availableAt,
   sourceDigest,sourceLedger,symbol,netPaperPnlUsd,executionUncertain,supervisionReviewIds,
   evidenceClass,sourceType:'REPLAYED_AUTHORITATIVE_PAPER_LEDGER',interpretation:'SOURCE_OBSERVATION_ONLY_NO_LEARNED_EDGE',
   authority:'RESEARCH_ONLY_NO_PAPER_ORDER_AUTHORITY',recordedAt:clock()});
 }
 function institutionalEvidence({asOf=clock(),limit=50,account=null}={}){
  check();const t=Date.parse(asOf);if(!Number.isFinite(t))fail('V820_INVALID_EVIDENCE_CUTOFF');
  return (db.institutionalEvidence||[]).filter(x=>Date.parse(x.availableAt)<=t&&Date.parse(x.recordedAt)<=t&&(!account||x.account===account))
   .slice(-Math.min(100,Math.max(1,limit))).reverse().map(x=>structuredClone(x));
 }
 function agentSummary({assetId}={}){
  check();const eligible=db.strategies.filter(s=>!assetId||s.assetId===assetId).slice(-8);
  return {status:'READ_ONLY_UNPROVEN_RESEARCH',strategies:eligible.map(s=>{const q=evaluateQualification({strategyId:s.id});
   const last=db.experiments.filter(e=>e.strategyId===s.id).at(-1);return {
   id:s.id,name:s.name,rule:s.rule,market:s.assetId,status:q.researchAssessment.label,
   experiments:q.experimentCount,prospectiveSettlements:q.settledShadowCount,
   mostRecentOos:last?{provenance:last.results.provenance,baselineReturn:last.results.oos.baseline.return,buyHoldReturn:last.results.oos.buyHold.return,memoryReturn:last.results.oos.memory.return,holdoutStatus:last.holdoutStatus}:null,
   caveat:'Never claim approved trading alpha; no paper execution authority.'};}),
   limits:'Only controlled research and actual observed shadow data may support any conclusions.'};
 }
 function overview(){check();return {release:'7.0.8',mode:'RESEARCH_AND_PROSPECTIVE_SHADOW_ONLY',
  strategies:db.strategies.map(s=>({id:s.id,name:s.name,version:s.version,rule:s.rule,assetId:s.assetId,origin:s.origin,createdAt:s.createdAt,stage:evaluateQualification({strategyId:s.id}).technicalStage})),
  experiments:db.experiments.slice(-100).reverse().map(e=>({id:e.id,strategyId:e.strategyId,datasetId:e.datasetId,createdAt:e.createdAt,provenance:e.results.provenance,
   oos:e.results.oos,qualification:e.qualification,holdoutStatus:e.holdoutStatus,folds:e.results.folds.map(({fold,firstOos,lastOos,eligibleMemoryBars})=>({fold,firstOos,lastOos,eligibleMemoryBars}))})),
  memory:db.memory.slice(-100).reverse(),reviews:db.reviews.slice(-100).reverse(),shadow:db.shadow.slice(-100).reverse().map(sh=>({...sh,outcome:db.outcomes.find(o=>o.signalId===sh.id)||null})),institutionalEvidence:institutionalEvidence({limit:50}),
  limitations:['No live account mutation or trading authority.','Public historical OHLCV is not validated order-book execution.','No proven positive alpha or untouched holdout from repeated researcher interaction.','Memory cannot influence a date before it was actually recorded.'],integrity:check()};}
 return {register,report,reproduce,lesson,shadowSignal,settleShadow,qualification:evaluateQualification,reviewQualification,agentSummary,overview,check,recordInstitutionalEvidence,institutionalEvidence,getExperiment:requireExperiment,getStrategy:requireStrategy,file};
}
function attach(app,{catalog,service,ownerCheck}={}){
 let error=null;try{catalog||=require('../quantDataV4').create();service||=create({catalog});}catch(e){error=e.code||e.message;}
 app.use('/api/alpha-v708',localOnly);
 const approved=req=>{if(typeof ownerCheck==='function')return !!ownerCheck(req);
  try{const a=req.headers?.authorization,g=require('../governance').current();return /^Bearer [A-Za-z0-9_-]{32,128}$/.test(a||'')&&!!g&&g.authenticate(a.slice(7))&&g.verify()?.healthy===true;}catch{return false;}};
 const wrap=(fn,requiresOwner=false)=>async(req,res)=>{res.setHeader('Cache-Control','no-store');if(error)return res.status(503).json({error:'ALPHA_ARCHIVE_UNAVAILABLE',detail:error});
  if(requiresOwner&&!approved(req))return res.status(401).json({error:'ALPHA_OWNER_GOVERNANCE_REQUIRED'});
  try{res.json(await fn(req));}catch(e){res.status(400).json({error:String(e.code||e.message).slice(0,170)});}};
 app.get('/api/alpha-v708/overview',wrap(()=>service.overview()));
 app.get('/api/alpha-v708/verify',wrap(()=>service.check()));
 app.get('/api/alpha-v708/strategies/:id',wrap(req=>service.getStrategy(req.params.id)));
 app.get('/api/alpha-v708/experiments/:id',wrap(req=>service.getExperiment(req.params.id)));
 app.get('/api/alpha-v708/experiments/:id/reproduce',wrap(req=>service.reproduce(req.params.id)));
 app.get('/api/alpha-v708/strategies/:id/qualification',wrap(req=>service.qualification({strategyId:req.params.id})));
 app.get('/api/alpha-v708/strategies/:id/agent-context',wrap(req=>service.agentSummary({assetId:service.getStrategy(req.params.id).assetId})));
 app.post('/api/alpha-v708/qualification-review',wrap(req=>service.reviewQualification(req.body),true));
 app.post('/api/alpha-v708/strategies',wrap(req=>service.register(req.body),true));
 app.post('/api/alpha-v708/experiments',wrap(req=>service.report(req.body),true));
 app.post('/api/alpha-v708/memory',wrap(req=>service.lesson(req.body),true));
 app.post('/api/alpha-v708/shadow',wrap(req=>service.shadowSignal(req.body),true));
 app.post('/api/alpha-v708/shadow/settle',wrap(req=>service.settleShadow(req.body),true));
 return service;
}
module.exports={FORMAT,STAGES,feeOptions,regimes,bootstrapAdjusted,evaluateFixed,create,attach};
