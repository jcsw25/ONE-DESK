'use strict';
/**
 * LD-DIRECTIVE-008 — selective evidence-linked, RESEARCH-ONLY Strategy Laboratory extension.
 * A historical memory filter is reconstructed solely from earlier TRAINING outcomes.
 * Owner-authored lessons are recorded at receipt time and never backdated into tests.
 * No orders, agents, new financial ledger, brokerage APIs, or runtime permissions.
 */
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {write}=require('./persistJSON');
const labEngine=require('./strategyLab');
const FORMAT='LD-STRATEGY-INTELLIGENCE-v708-1';
const CATEGORIES=Object.freeze(['TRADE_EVIDENCE','STRATEGY_EVIDENCE','MARKET_REGIME_EVIDENCE','RESEARCH_EVIDENCE']);
const POLICY=Object.freeze({volatilityWindow:20,lowVolMax:0.012,mediumVolMax:0.030,minRegimeSamples:12,minMeanNetReturn:0,testing:'frozen-training-regime-evidence',trading:'OFF'});
const digest=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const round=(n,places=9)=>Number.isFinite(n)?Number(n.toFixed(places)):null;
function checkTimestamp(s){const n=Date.parse(s);if(typeof s!=='string'||!/^\d{4}-\d\d-\d\dT/.test(s)||!Number.isFinite(n)||new Date(n).toISOString()!==s)throw Error('INVALID_UTC_TIMESTAMP');return n;}
function ensureLabRun(run){
 if(!run||typeof run!=='object'||!Array.isArray(run.dataset)||!run.createdAt)throw Error('MISSING_STRATEGY_EXPERIMENT');
 const recalculated=labEngine.experiment({rows:run.dataset,parameters:run.parameters,synthetic:!!run.synthetic});
 if(recalculated.id!==run.id||recalculated.fingerprint!==run.fingerprint||digest(recalculated.trace)!==digest(run.trace))throw Error('SOURCE_EXPERIMENT_INTEGRITY_FAILED');
 checkTimestamp(run.createdAt);return run;
}
function pointInTimeRegime(prices,t){
 if(t<22)return 'UNKNOWN';const returns=[];
 // Signal for bar t is chosen BEFORE its return, using closes <= t-1.
 for(let i=t-20;i<t;i++)returns.push(prices[i]/prices[i-1]-1);
 const mean=returns.reduce((a,b)=>a+b,0)/returns.length;
 const vol=Math.sqrt(returns.reduce((a,b)=>a+(b-mean)**2,0)/returns.length);
 return vol<POLICY.lowVolMax?'LOW_VOL':vol<POLICY.mediumVolMax?'MEDIUM_VOL':'HIGH_VOL';
}
function pairedStatistics(delta){
 const n=delta.length,mean=n?delta.reduce((a,b)=>a+b,0)/n:null;
 if(n<10)return {count:n,meanExcessPerBar:round(mean),confidence95:null,conclusion:'INCONCLUSIVE_INSUFFICIENT_SAMPLE'};
 // Lag-5 Bartlett weighted HAC: heuristic interval, not a proof of alpha.
 const centered=delta.map(x=>x-mean);let lr=centered.reduce((s,x)=>s+x*x,0)/n;
 for(let lag=1;lag<=Math.min(5,n-1);lag++){
  let covariance=0;for(let i=lag;i<n;i++)covariance+=centered[i]*centered[i-lag];
  lr+=2*(1-lag/6)*covariance/n;
 }
 const se=Math.sqrt(Math.max(0,lr)/n),interval=[mean-1.96*se,mean+1.96*se].map(x=>round(x,10));
 let verdict='INCONCLUSIVE';if(interval[0]>0)verdict='MEMORY_BETTER_ON_THIS_HOLDOUT_NOT_PROVEN';if(interval[1]<0)verdict='MEMORY_WORSE_ON_THIS_HOLDOUT';
 return {count:n,meanExcessPerBar:round(mean),hacStandardError:round(se,10),confidence95:interval,conclusion:verdict,warning:'Exploratory normal-approximation interval; serial correlation and repeated testing can invalidate inference; not evidence of reliable alpha.'};
}
function summary(returns,positions){
 if(!returns.length)return {bars:0,netReturn:null,maxDrawdown:null,sharpe:null,trades:0,positiveBars:0};
 let wealth=1,peak=1,maxDrawdown=0,trades=0,positiveBars=0;
 const mean=returns.reduce((a,b)=>a+b,0)/returns.length;
 for(let i=0;i<returns.length;i++){
  const ret=returns[i];if(!Number.isFinite(ret)||ret<=-1)throw Error('INVALID_HISTORICAL_RETURN');
  wealth*=1+ret;peak=Math.max(peak,wealth);maxDrawdown=Math.min(maxDrawdown,wealth/peak-1);
  if(ret>0)positiveBars++;trades+=Math.abs(positions[i]-(i?positions[i-1]:0));
 }
 const sigma=Math.sqrt(returns.reduce((s,x)=>s+(x-mean)**2,0)/returns.length);
 return {bars:returns.length,netReturn:round(wealth-1),maxDrawdown:round(maxDrawdown),sharpe:sigma>0?round(mean/sigma*Math.sqrt(252)):null,trades:round(trades),positiveBars};
}
function compareExperiment(run){
 run=ensureLabRun(run);const {dataset:rows,trace,parameters:p}=run;
 const splitIndex=rows.findIndex(r=>r.date===run.splitDate);
 if(splitIndex<120||splitIndex>=rows.length-1)throw Error('INVALID_CHRONOLOGICAL_SPLIT');
 const firstTraceIndex=rows.findIndex(r=>r.date===trace[0]?.date);
 if(firstTraceIndex<0)throw Error('TRACE_DOES_NOT_MATCH_DATASET');
 const prices=rows.map(r=>r.close),fee=p.feeBps/10000;
 const trainEvidence={LOW_VOL:[],MEDIUM_VOL:[],HIGH_VOL:[]};
 const replay=[];let previousBaseline=0,previousEnhanced=0;
 for(let t=firstTraceIndex;t<rows.length;t++){
  const original=trace[t-firstTraceIndex];if(original.date!==rows[t].date||!['train','test'].includes(original.segment))throw Error('SOURCE_TRACE_ORDER_MISMATCH');
  if((t>=splitIndex)!==(original.segment==='test'))throw Error('SOURCE_TEST_BOUNDARY_MISMATCH');
  const regime=pointInTimeRegime(prices,t),baselinePosition=original.position;
  if(![0,1].includes(baselinePosition))throw Error('UNSUPPORTED_ORIGINAL_STRATEGY_POSITION');
  const past=trainEvidence[regime]||[];
  // The classification is frozen at the END of the training period. Each test decision
  // uses only the training outcomes available before the first OOS bar.
  let allowed=true;if(t>=splitIndex&&past.length>=POLICY.minRegimeSamples){
   allowed=past.reduce((s,r)=>s+r.netReturn,0)/past.length>POLICY.minMeanNetReturn;
  }
  const enhancedPosition=t<splitIndex?baselinePosition:(allowed?baselinePosition:0);
  const priceReturn=prices[t]/prices[t-1]-1;
  const baselineNet=baselinePosition*priceReturn-Math.abs(baselinePosition-previousBaseline)*fee;
  const enhancedNet=enhancedPosition*priceReturn-Math.abs(enhancedPosition-previousEnhanced)*fee;
  if(Math.abs(baselineNet-original.strategy)>0.000000003)throw Error('SOURCE_BASELINE_ARITHMETIC_MISMATCH');
  const row={date:rows[t].date,segment:original.segment,regime,signalThroughDate:rows[t-1].date,
   baselinePosition,enhancedPosition,baselineReturn:round(baselineNet,12),enhancedReturn:round(enhancedNet,12),
   priceReturn:round(priceReturn,12),feeBps:p.feeBps,memoryTrainingSamples:past.length,
   memoryGate:t<splitIndex?'TRAINING':past.length<POLICY.minRegimeSamples?'INSUFFICIENT_PAST_EVIDENCE':allowed?'RETAIN':'BLOCK_BASELINE_POSITION'};
  replay.push(row);
  if(t<splitIndex&&regime!=='UNKNOWN')trainEvidence[regime].push({date:rows[t].date,netReturn:baselineNet});
  previousBaseline=baselinePosition;previousEnhanced=enhancedPosition;
 }
 const test=replay.filter(r=>r.segment==='test');
 const a=summary(test.map(r=>r.baselineReturn),test.map(r=>r.baselinePosition));
 const b=summary(test.map(r=>r.enhancedReturn),test.map(r=>r.enhancedPosition));
 const baselineOriginal=run.result.test.strategy.cumulativeReturn;
 if(Math.abs(a.netReturn-baselineOriginal)>0.0000001)throw Error('BASELINE_EXPERIMENT_RESULTS_DIFFER');
 const trainingSummary=Object.fromEntries(Object.entries(trainEvidence).map(([name,entries])=>[name,{observations:entries.length,meanBaselineNetReturn:round(entries.length?entries.reduce((sum,x)=>sum+x.netReturn,0)/entries.length:0),eligible:entries.length>=POLICY.minRegimeSamples,sourceLastDate:entries.at(-1)?.date||null}]));
 return {format:FORMAT,mode:'RESEARCH_ONLY',strategyId:run.id,sourceFingerprint:run.fingerprint,sourceCreatedAt:run.createdAt,
  dataType:run.dataType,synthetic:!!run.synthetic,policy:POLICY,splitDate:run.splitDate,firstDate:run.firstDate,lastDate:run.lastDate,
  assumptions:{baseline:'Original immutable Strategy Laboratory long/flat crossover',enhanced:'Same crossover; deterministic frozen training-only regime outcome gate',costs:'Identical fee bps; no slippage, funding, real orders or account balance',risk:'Identical long/flat exposure limits, enhanced can only reduce exposure',sourceTrust:run.synthetic?'SYNTHETIC SOFTWARE FIXTURE':'USER-PROVIDED, NOT INDEPENDENTLY VERIFIED'},
  trainingEvidence:trainingSummary,trainingEvidenceHash:digest(trainEvidence),
  test:{baseline:a,memoryEnhanced:b,paired:pairedStatistics(test.map(r=>r.enhancedReturn-r.baselineReturn)),buyAndHold:run.result.test.buyAndHold},
  trace:replay,conclusion:'Research-only comparison; same dataset, period and fee assumptions. Training-derived regime memory frozen before test. Owner-authored lessons excluded from retrospective replay. No evidence of deployable edge.'};
}
function create({directory=path.join(__dirname,'data','strategy-lab'),strategyLab=labEngine.create(),clock=()=>new Date().toISOString()}={}){
 fs.mkdirSync(directory,{recursive:true});const file=path.join(directory,'trading-intelligence-v708.json');
 const state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{schema:1,lessons:[],comparisons:[]};
 if(state.schema!==1||!Array.isArray(state.lessons)||!Array.isArray(state.comparisons))throw Error('STRATEGY_MEMORY_ARCHIVE_INVALID');
 const verifyEntry=entry=>{const {hash,...record}=entry;if(hash!==digest(record))throw Error('STRATEGY_MEMORY_INTEGRITY_FAILED');return entry;};
 const verify=()=>{state.lessons.forEach(verifyEntry);state.comparisons.forEach(verifyEntry);return true;};verify();
 const persist=()=>{verify();write(file,state);};
 function addLesson(body={}){
  verify();if(state.lessons.length>=1000)throw Error('MEMORY_ARCHIVE_FULL_BACKUP_REQUIRED');
  const category=String(body.category||'');if(!CATEGORIES.includes(category))throw Error('INVALID_MEMORY_CATEGORY');
  const sourceRunId=String(body.sourceRunId||'');if(!/^[a-f0-9]{18}$/.test(sourceRunId))throw Error('EXPERIMENT_REFERENCE_REQUIRED');
  const run=ensureLabRun(strategyLab.get(sourceRunId));
  const observation=String(body.observation||'').trim(),interpretation=String(body.interpretation||'').trim();
  if(!observation||observation.length>800||interpretation.length>1200)throw Error('MEMORY_TEXT_REQUIRED_AND_BOUNDED');
  const recordedAt=clock();checkTimestamp(recordedAt);
  const sourceDate=String(body.sourceDate||run.lastDate);
  if(!run.dataset.some(r=>r.date===sourceDate))throw Error('OBSERVATION_DATE_NOT_PRESENT_IN_SOURCE');
  const sourceAvailableAt=run.createdAt;
  const availableAt=new Date(Math.max(checkTimestamp(recordedAt),checkTimestamp(sourceAvailableAt))).toISOString();
  const record={id:crypto.randomUUID(),category,source:{kind:'STRATEGY_LAB_EXPERIMENT',id:run.id,fingerprint:run.fingerprint,date:sourceDate},
   observation,interpretation,recordedAt,sourceAvailableAt,availableAt,
   evidenceStatus:run.synthetic?'SYNTHETIC_SOURCE_NOT_MARKET_PROOF':'EXPERIMENT_LINKED_UNVERIFIED_ORIGIN',
   interpretationStatus:'OWNER_RESEARCH_INTERPRETATION_UNTESTED',
   application:'RESEARCH_MEMORY_ONLY_NO_TRADING_AUTHORITY',
   warning:category==='TRADE_EVIDENCE'?'Experiment reference is not proof of a paper fill or account transaction.':'Source is an experiment record, not independent proof of the interpretation.'};
  const entry={...record,hash:digest(record)};state.lessons.push(entry);persist();return entry;
 }
 function lessons(asOf=null){verify();const boundary=asOf?checkTimestamp(asOf):Infinity;return state.lessons.filter(r=>Date.parse(r.availableAt)<=boundary).map(x=>({...x})).reverse();}
 function runComparison(sourceRunId){
  verify();const original=ensureLabRun(strategyLab.get(String(sourceRunId)));
  const evaluation=compareExperiment(original);
  const fingerprint=digest({format:FORMAT,sourceFingerprint:original.fingerprint,policy:POLICY});
  const previous=state.comparisons.find(x=>x.fingerprint===fingerprint);
  if(previous){verifyEntry(previous);return previous;}
  if(state.comparisons.length>=120)throw Error('COMPARISON_ARCHIVE_FULL_BACKUP_REQUIRED');
  const record={id:fingerprint.slice(0,20),fingerprint,createdAt:clock(),evaluation,
   conclusion:'INDEPENDENT COMPARISON, NOT TRADING PROOF',ownerLessonsExcluded:true};checkTimestamp(record.createdAt);
  const entry={...record,hash:digest(record)};state.comparisons.push(entry);persist();return entry;
 }
 function getComparison(id){verify();const result=state.comparisons.find(x=>x.id===id);if(!result)throw Error('COMPARISON_NOT_FOUND');return result;}
 function index(){verify();return {format:FORMAT,trading:'OFF',policy:POLICY,lessons:state.lessons.length,
   comparisons:state.comparisons.slice().reverse().map(({id,createdAt,evaluation})=>({id,createdAt,sourceExperiment:evaluation.strategyId,synthetic:evaluation.synthetic,baseline:evaluation.test.baseline.netReturn,memoryEnhanced:evaluation.test.memoryEnhanced.netReturn,conclusion:evaluation.test.paired.conclusion}))};}
 return {file,verify,lessons,addLesson,runComparison,getComparison,index};
}
function attach(app,{service=create()}={}){
 const local=(req,res,next)=>{res.setHeader('Cache-Control','no-store');if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||!['localhost','127.0.0.1','[::1]'].includes(req.hostname)||req.headers.origin&&req.headers.origin!==`${req.protocol}://${req.headers.host}`)return res.sendStatus(403);next();};
 app.use('/api/strategy-intelligence',local);
 app.get('/api/strategy-intelligence',(req,res)=>{try{res.json(service.index());}catch(e){res.status(503).json({error:e.message});}});
 app.get('/api/strategy-intelligence/lessons',(req,res)=>{try{res.json({items:service.lessons(req.query.asOf||null)});}catch(e){res.status(400).json({error:e.message});}});
 app.post('/api/strategy-intelligence/lessons',(req,res)=>{try{res.json(service.addLesson(req.body||{}));}catch(e){res.status(400).json({error:e.message});}});
 app.post('/api/strategy-intelligence/compare',(req,res)=>{try{res.json(service.runComparison(req.body?.sourceRunId));}catch(e){res.status(400).json({error:e.message});}});
 app.get('/api/strategy-intelligence/compare/:id',(req,res)=>{try{res.json(service.getComparison(req.params.id));}catch(e){res.status(404).json({error:e.message});}});
 return service;
}
module.exports={FORMAT,POLICY,CATEGORIES,pointInTimeRegime,pairedStatistics,summary,compareExperiment,create,attach,ensureLabRun};
