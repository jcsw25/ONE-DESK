'use strict';
/**
 * Luna Desk v5.5 — deterministic RESEARCH-ONLY anchored walk-forward framework.
 * Three fixed long/flat strategies compete only on past training bars. OOS folds
 * are never consulted for rule selection. No real fills, signals, orders or broker.
 */
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {write}=require('./persistJSON');
const {hash}=require('./quantDataV4');
const {RULES,positionSignal,metrics,bootstrap}=require('./quantResearchV4');
const {localOnly}=require('./hermesGatewayProbe');
const FORMAT='luna-quant-validation-v55-1';
const STRATEGIES=Object.freeze(['ma-crossover','reversion','breakout']);
const ROOT=path.join(__dirname,'data','quant-validation-v55');
const fixed=n=>Number.isFinite(n)?Number(n.toFixed(7)):null;
const fail=s=>{const e=Error(s);e.code=s;throw e;};
function validateOptions(input={}){
 const feeBps=input.feeBps??10,slippageBps=input.slippageBps??5,foldCount=input.foldCount??3;
 if(!Number.isInteger(feeBps)||feeBps<0||feeBps>100)fail('INVALID_TRANSACTION_FEE_BPS');
 if(!Number.isInteger(slippageBps)||slippageBps<0||slippageBps>100)fail('INVALID_SLIPPAGE_BPS');
 if(!Number.isInteger(foldCount)||foldCount<3||foldCount>6)fail('INVALID_FOLD_COUNT');
 return {feeBps,slippageBps,foldCount};
}
function evaluateRange(closes,strategy,start,end,cost){
 if(start<65||end>closes.length||start>=end)fail('INVALID_WALKFORWARD_BOUNDARY');
 const records=[];let held=0,turnovers=0;
 for(let t=start;t<end;t++){
  // Latest observation used for decision is t-2. Historical t-1 is a
  // hypothetical execution-reference close, NOT a real fill.
  const target=strategy==='flat'?0:positionSignal(strategy,closes,t-2,held);
  const turnover=Math.abs(target-held),rawReturn=closes[t]/closes[t-1]-1;
  const net=target*rawReturn-turnover*cost;
  if(!Number.isFinite(net)||net<=-1)fail('INVALID_BACKTEST_RETURN');
  records.push({bar:t,signalThrough:t-2,executionReference:t-1,position:target,turnover,
   net:fixed(net),gross:fixed(target*rawReturn),benchmark:fixed(rawReturn),flat:0});
  turnovers+=turnover;held=target;
 }
 return {returns:records.map(r=>r.net),records,turnovers,finalPosition:held};
}
function choosePastOnly(closes,end,{feeBps=10,slippageBps=5}={}){
 const cost=(feeBps+slippageBps)/10000;
 if(end<160||end>closes.length)fail('INSUFFICIENT_TRAIN_HISTORY');
 const start=65;let top={strategy:'flat',score:0,drawdown:0,train:metrics(Array(end-start).fill(0))};
 const evaluated=[];
 for(const strategy of STRATEGIES){
  const trace=evaluateRange(closes.slice(0,end),strategy,start,end,cost),m=metrics(trace.returns);
  const score=(m.sharpe??-100)-0.1*Math.max(0,-(m.maxDrawdown||0)*100);
  evaluated.push({strategy,sharpe:m.sharpe,drawdown:m.maxDrawdown,turnovers:trace.turnovers,score:fixed(score)});
  // Conservative selector: stay flat if training score not positive or too few
  // transitions. No arbitrary parameter optimisation and no OOS peeking.
  if(trace.turnovers>=2&&m.maxDrawdown>=-.35&&score>top.score+1e-9)top={strategy,score,drawdown:m.maxDrawdown,train:m};
 }
 return {selected:top.strategy,score:fixed(top.score),trainThrough:end-1,candidates:evaluated,
  selectionMethod:'Pre-registered top positive training risk-adjusted score; flat fallback; minimum two training transitions; training drawdown <=35%; no holdout used.'};
}
function validate(dataset,input={}){
 const opts=validateOptions(input),rows=dataset?.rows;
 if(!Array.isArray(rows)||rows.length<300||rows.length>6500||!rows.every(r=>Number.isFinite(r.close)&&r.close>0))fail('WALKFORWARD_REQUIRES_300_VALID_DAILY_BARS');
 const closes=rows.map(r=>r.close),annualization=dataset.calendar==='CONTINUOUS'?365:252;
 const firstTest=Math.max(180,Math.floor(rows.length*.55)),window=Math.floor((rows.length-firstTest)/opts.foldCount);
 if(window<30)fail('INSUFFICIENT_OUT_OF_SAMPLE_FOLDS');
 const cost=(opts.feeBps+opts.slippageBps)/10000;
 const folds=[],joined=[],benchmark=[],flat=[],complement=[];
 for(let i=0;i<opts.foldCount;i++){
  const trainEnd=firstTest+i*window;
  const testEnd=i===opts.foldCount-1?rows.length:trainEnd+window;
  const selection=choosePastOnly(closes,trainEnd,opts);
  const tested=evaluateRange(closes,selection.selected,trainEnd,testEnd,cost);
  const bm=tested.records.map(r=>r.benchmark);
  // Complement-of-position placebo: always long when the selected rule is flat.
  // This is a diagnostic negative control, not a tradable short strategy.
  let previousComplement=0;const inverted=tested.records.map(r=>{const hold=1-r.position;const turnover=Math.abs(hold-previousComplement);previousComplement=hold;return fixed(hold*r.benchmark-turnover*cost);});
  joined.push(...tested.returns);benchmark.push(...bm);flat.push(...tested.records.map(r=>r.flat));complement.push(...inverted);
  folds.push({fold:i+1,selection,trainThrough:rows[trainEnd-1].date,testFrom:rows[trainEnd].date,testThrough:rows[testEnd-1].date,
   trainBars:trainEnd-65,testBars:testEnd-trainEnd,strategy:selection.selected,
   tradingAssumption:'flat at each OOS fold start, no portfolio continuity claimed',
   oos:metrics(tested.returns,annualization),benchmark:metrics(bm,annualization),complementPlacebo:metrics(inverted,annualization),turnovers:tested.turnovers,
   trace:tested.records.map(r=>({...r,date:rows[r.bar].date,signalThroughDate:rows[r.signalThrough].date,executionReferenceDate:rows[r.executionReference].date}))});
 }
 // Rerun each FROZEN selected strategy with more pessimistic costs. The
 // strategy is never reselected based on the OOS response to the stress.
 const costStress=[1,2,4].map(multiplier=>{
  const returns=[];
  for(const fold of folds){
   const start=fold.trace[0].bar,end=fold.trace.at(-1).bar+1;
   returns.push(...evaluateRange(closes,fold.strategy,start,end,cost*multiplier).returns);
  }
  return {costMultiplier:multiplier,totalCostBps:(opts.feeBps+opts.slippageBps)*multiplier,
   holdout:metrics(returns,annualization)};
 });
 const differential=joined.map((r,i)=>r-benchmark[i]);
 const analysis={format:FORMAT,method:'anchored-expanding-origin-supervised-model-selection',
  assetId:dataset.assetId,datasetId:dataset.id,dataHash:dataset.contentHash,sourceName:dataset.sourceName,
  synthetic:!!dataset.synthetic,verifiedProvider:!!dataset.verifiedProvider,
  currency:dataset.assetId==='btc'?'USD quoted perpetual or spot depending supplied data':'Input dataset instrument currency not independently verified',
  instrument:dataset.instrument,calendar:dataset.calendar,
  options:opts,strategies:[...STRATEGIES],trainingRule:'No train after test begins; first 65 bars warmup; signal uses t-2; reference close t-1; no true fill assumptions.',
  folds,oos:{strategy:metrics(joined,annualization),buyHold:metrics(benchmark,annualization),flat:metrics(flat,annualization),complementPlacebo:metrics(complement,annualization),
   costStress,
   excessVsBuyHoldMean:fixed(differential.reduce((a,b)=>a+b,0)/differential.length),
   excessBootstrap95:bootstrap(differential,742911),
   totalTestBars:joined.length,folds:opts.foldCount},
  controlTests:{flatZeroPositions:true,buyHoldReferenceIncluded:true,
   researchOnlyNoBrokerOrders:true,ruleSelectionBasedOnPastTrainingOnly:true,
   negativeControl:'Zero-position cash, buy-and-hold reference and long-flat complementary-position placebo; no multiple-testing correction or statistical proof of edge.'},
  limits:['Not an actual tradable backtest: theoretical prior-close fills; no exchange queue, funding, borrow, market impact, corporate actions, trading holidays or position size optimisation.',
   'Candidate selection over three rules has multiple-testing bias; block bootstrap confidence interval is exploratory and not a corrected p-value.',
   'Train/validation overlap by design in anchored folds; folds have increasing train sets but non-overlapping OOS windows.',
   'Synthetic, manually sourced or perpetual historical candles cannot independently qualify broker-executable strategy performance.',
   'Repeated experimentation on one dataset invalidates a pristine holdout. Need truly untouched future observations, independent market regimes and human review.'],
  promotion:{status:'BLOCKED',autoExecution:false,liveOrders:false,paperPromotion:false,
   requires:['source independently confirmed with licensing/adjustments','untouched future holdout and multiple-testing correction','risk/compliance review and Owner acceptance','model/provider trace if AI involved']},
  trading:'OFF'};
 analysis.fingerprint=hash(analysis);analysis.id=analysis.fingerprint.slice(0,20);
 return analysis;
}
function create({directory=ROOT,catalog,clock=()=>new Date().toISOString()}={}){
 if(!catalog||typeof catalog.get!=='function')throw Error('Immutable quant-v4 catalogue required');
 const file=path.join(directory,'validations.json');
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{format:FORMAT,records:[],events:[]};
 function checked(){
  if(db.format!==FORMAT||!Array.isArray(db.records)||!Array.isArray(db.events))fail('VALIDATION_ARCHIVE_SCHEMA_INVALID');
  let head='GENESIS';
  for(let i=0;i<db.events.length;i++){const e=db.events[i];if(e.sequence!==i+1||e.previous!==head||e.digest!==hash([e.sequence,e.at,e.type,e.data,e.previous]))fail('VALIDATION_EVENT_TAMPERED');head=e.digest;}
  for(const r of db.records){const {createdAt,fingerprint,id,...content}=r;if(hash(content)!==fingerprint||id!==fingerprint.slice(0,20))fail('VALIDATION_RECORD_TAMPERED');
   const origin=catalog.get(r.datasetId);if(origin.contentHash!==r.dataHash)fail('VALIDATION_DATASET_CHANGED');}
  return {records:db.records.length,events:db.events.length,hashHead:head,integrity:'local-digest-checked-not-owner-signed',trading:'OFF'};
 }
 checked();
 function persist(){fs.mkdirSync(directory,{recursive:true});write(file,db);}
 function event(type,data){const e={sequence:db.events.length+1,at:clock(),type,data,previous:db.events.at(-1)?.digest||'GENESIS'};e.digest=hash([e.sequence,e.at,e.type,e.data,e.previous]);db.events.push(e);persist();}
 function list(){checked();return db.records.slice(-50).reverse().map(({id,createdAt,datasetId,assetId,synthetic,options,oos,promotion,sourceName})=>({id,createdAt,datasetId,assetId,synthetic,options,oos,promotion,sourceName}));}
 function get(id){checked();const r=db.records.find(x=>x.id===id);if(!r)fail('VALIDATION_NOT_FOUND');return structuredClone(r);}
 function run(input={}){
  if(input.approval!=='RUN RESEARCH-ONLY WALKFORWARD')fail('OWNER_RESEARCH_APPROVAL_REQUIRED');
  if(typeof input.datasetId!=='string'||!input.datasetId)fail('DATASET_REQUIRED');
  if(db.records.length>=60)fail('VALIDATION_ARCHIVE_CAPACITY');
  if(db.events.filter(e=>e.type==='validation.requested'&&e.at.slice(0,10)===clock().slice(0,10)).length>=12)fail('DAILY_VALIDATION_LIMIT');
  // Do not record an attempt or charge a model call for pure preflight failures.
  const data=catalog.get(input.datasetId);const opts=validateOptions(input);
  event('validation.requested',{datasetId:input.datasetId,options:opts});
  const analysis=validate(data,opts);
  const already=db.records.find(r=>r.id===analysis.id);
  if(already){event('validation.duplicate',{id:already.id});return get(already.id);}
  db.records.push({...analysis,createdAt:clock()});event('validation.completed',{id:analysis.id,datasetId:analysis.datasetId,fingerprint:analysis.fingerprint});return get(analysis.id);
 }
 return {list,get,run,verify:checked,status:()=>({release:'5.5',schema:FORMAT,strategies:STRATEGIES,records:db.records.length,simulation:'deterministic-long-flat-historical-research',modelCalls:0,brokerOrders:0,requiresOwnerConsent:true,promotion:'BLOCKED',trading:'OFF'})};
}
function attach(app,{catalog,service,ownerCheck}={}){
 let error=null;try{catalog||=require('./quantDataV4').create();service||=create({catalog});}catch(e){error=e.code||e.message;}
 app.use('/api/quant-validation-v55',localOnly);
 const owner=req=>{if(ownerCheck)return ownerCheck(req);
  try{const auth=req.headers?.authorization,guard=require('./governance').current();return !!guard&&/^Bearer [A-Za-z0-9_-]{32,128}$/.test(auth||'')&&guard.authenticate(auth.slice(7))&&guard.verify()?.healthy===true;}catch{return false;}
 };
 const route=fn=>async(req,res)=>{res.setHeader('Cache-Control','no-store');if(error)return res.status(503).json({error:'VALIDATION_ARCHIVE_UNAVAILABLE'});try{res.json(await fn(req));}catch(e){res.status(400).json({error:e.code||e.message});}};
 app.get('/api/quant-validation-v55/status',route(()=>service.status()));
 app.get('/api/quant-validation-v55/verify',route(()=>service.verify()));
 app.get('/api/quant-validation-v55/validations',route(()=>({records:service.list()})));
 app.get('/api/quant-validation-v55/validations/:id',route(req=>service.get(req.params.id)));
 app.post('/api/quant-validation-v55/validations',function gate(req,res,next){if(!owner(req))return res.status(401).json({error:'OWNER_GOVERNANCE_TOKEN_REQUIRED'});next();},route(req=>service.run(req.body||{})));
 return service;
}
module.exports={STRATEGIES,FORMAT,validateOptions,evaluateRange,choosePastOnly,validate,create,attach};
