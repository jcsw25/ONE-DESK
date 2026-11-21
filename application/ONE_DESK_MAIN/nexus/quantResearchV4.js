'use strict';
/** Fixed-rule, one-bar delayed evaluation. Data does not generate trade recommendations. */
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {write}=require('./persistJSON');const {hash}=require('./quantDataV4');
const ENGINE='LD-QUANT-RESEARCH-v4.0';
const RULES=Object.freeze({
 'ma-crossover':{label:'20 / 60-day trend',description:'Long if trailing MA20 > MA60; one additional bar delay before hypothetical execution.',warmup:65},
 'reversion':{label:'20-day z-score reversion',description:'Enter long when trailing close is below MA20 by 1.5 standard deviations; exit when price exceeds mean.',warmup:25},
 'breakout':{label:'50-day breakout / 20-day exit',description:'Enter on an observed prior close above the prior 50-session high; exit below trailing 20-session low.',warmup:55}
});
const r7=x=>Number.isFinite(x)?Number(x.toFixed(7)):null;
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
function signal(strategy,closes,prior){ // prior is the index of last AVAILABLE bar; never access bar t or t-1 when evaluating return t.
 if(!RULES[strategy])throw Error('Unknown registered strategy');if(prior<RULES[strategy].warmup-1)return 0;
 const avg=n=>mean(closes.slice(prior-n+1,prior+1));
 if(strategy==='ma-crossover')return avg(20)>avg(60)?1:0;
 if(strategy==='reversion'){const last=closes[prior],m=avg(20),sd=Math.sqrt(mean(closes.slice(prior-19,prior+1).map(x=>(x-m)**2)));return sd>0&&(last-m)/sd< -1.5?1:0;}
 if(strategy==='breakout'){const last=closes[prior],recent=closes.slice(prior-50,prior);return last>Math.max(...recent)?1:0;}
 return 0;
}
function positionSignal(strategy,closes,prior,previous=0){
 if(strategy!=='reversion'&&strategy!=='breakout')return signal(strategy,closes,prior);
 if(prior<RULES[strategy].warmup-1)return 0;
 if(strategy==='reversion'){
  const last=closes[prior],prev=closes.slice(prior-19,prior+1),m=mean(prev),sd=Math.sqrt(mean(prev.map(v=>(v-m)**2)));
  if(previous&&last>m)return 0;
  return previous||sd>0&&(last-m)/sd< -1.5?1:0;
 }
 const last=closes[prior],high=Math.max(...closes.slice(prior-50,prior)),low=Math.min(...closes.slice(prior-20,prior));
 return previous?(last<low?0:1):(last>high?1:0);
}
function metrics(returns,annualization=252){
 if(!returns.length)return {bars:0,return:null,volatility:null,sharpe:null,maxDrawdown:null};
 let equity=1,peak=1,maxDD=0;for(const v of returns){if(v<=-1||!Number.isFinite(v))throw Error('Invalid strategy return, refusing evaluation');equity*=1+v;peak=Math.max(peak,equity);maxDD=Math.min(maxDD,equity/peak-1);}
 const m=mean(returns),sd=Math.sqrt(mean(returns.map(x=>(x-m)**2)));
 return {bars:returns.length,return:r7(equity-1),annualizedReturn:r7(equity**(annualization/returns.length)-1),volatility:r7(sd*Math.sqrt(annualization)),sharpe:sd? r7(m/sd*Math.sqrt(annualization)):null,maxDrawdown:r7(maxDD)};
}
function bootstrap(xs,seed=742911){if(xs.length<20)return {lower95:null,upper95:null,method:'Insufficient observations'};let x=seed>>>0;const rnd=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);const z=[];for(let j=0;j<500;j++){let sum=0,n=0;while(n<xs.length){const k=Math.floor(rnd()*xs.length);for(let i=0;i<5&&n<xs.length;i++,n++)sum+=xs[(k+i)%xs.length];}z.push(sum/xs.length);}z.sort((a,b)=>a-b);return {lower95:r7(z[12]),upper95:r7(z[487]),method:'Seeded 5-bar circular block bootstrap; exploratory, no multiple-testing adjustment'};}
function compute(dataset,{strategy='ma-crossover',feeBps=10,slippageBps=5}={}){
 if(!RULES[strategy])throw Error('Unknown research strategy');if(![feeBps,slippageBps].every(x=>Number.isInteger(x)&&x>=0&&x<=100))throw Error('Fees and slippage must be 0–100 integer basis points');
 const rows=dataset.rows,prices=rows.map(x=>x.close),warm=Math.max(RULES[strategy].warmup+2,65),start=Math.max(warm,Math.floor(rows.length*.2));
 const split=Math.floor(rows.length*.6),annualization=dataset.calendar==='CONTINUOUS'?365:252;
 if(split<start+20||rows.length-split<35)throw Error('Insufficient train and holdout history');
 const trace=[],cost=(feeBps+slippageBps)/10000;let lastPosition=0;
 for(let t=start;t<rows.length;t++){
  // t-2 is the last price in the signal. t-1 is the hypothetical execution price and t is the return bar.
  const desired=positionSignal(strategy,prices,t-2,lastPosition),turnover=Math.abs(desired-lastPosition),gross=desired*(prices[t]/prices[t-1]-1),net=gross-turnover*cost;
  trace.push({date:rows[t].date,signalDate:rows[t-2].date,executionReferenceDate:rows[t-1].date,price:prices[t],position:desired,turnover,net:r7(net),benchmark:r7(prices[t]/prices[t-1]-1),flatControl:0,negativeControl:r7((1-desired)*(prices[t]/prices[t-1]-1)-Math.abs((1-desired)-(1-lastPosition))*cost),segment:t<split?'train':'holdout'});
  lastPosition=desired;
 }
 const aggregate=(subset)=>({strategy:metrics(subset.map(x=>x.net),annualization),buyHold:metrics(subset.map(x=>x.benchmark),annualization),negativeControl:metrics(subset.map(x=>x.negativeControl),annualization),flat:metrics(subset.map(x=>x.flatControl),annualization),turnovers:subset.reduce((a,b)=>a+b.turnover,0)});
 const train=trace.filter(x=>x.segment==='train'),holdout=trace.filter(x=>x.segment==='holdout');
 const windows=[0,1,2].map(i=>{const a=Math.floor(i*holdout.length/3),b=i===2?holdout.length:Math.floor((i+1)*holdout.length/3),slice=holdout.slice(a,b);return {window:i+1,from:slice[0].date,to:slice.at(-1).date,...aggregate(slice)};});
 const diff=holdout.map(x=>x.net-x.benchmark),ci=bootstrap(diff);
 return {trace,stats:{train:aggregate(train),holdout:aggregate(holdout),rollingOriginWindows:windows,meanHoldoutExcess:r7(mean(diff)),excessConfidence95:ci,annualization},method:'Fixed strategy, no parameter tuning; signals use observations through t-2, fills assume the close of t-1, return evaluated at t. This one-bar lag is conservative but real fill availability is NOT established.',dataWarning:dataset.synthetic?'SYNTHETIC — software demonstration only':dataset.verifiedProvider?'Official public historical candles; not broker-executable data':'Unverified user-supplied historical data; corporate actions, licensing, calendar and roll adjustments are unverified'};
}
function experiment(dataset,opts={}){
 const {strategy='ma-crossover',feeBps=10,slippageBps=5}=opts;const r=compute(dataset,{strategy,feeBps,slippageBps});
 const sensitivity=[];for(const fee of [0,10,25,50])for(const slip of [0,5,20]){const x=compute(dataset,{strategy,feeBps:fee,slippageBps:slip});sensitivity.push({feeBps:fee,slippageBps:slip,holdoutReturn:x.stats.holdout.strategy.return,holdoutMaxDrawdown:x.stats.holdout.strategy.maxDrawdown});}
 const record={engine:ENGINE,assetId:dataset.assetId,datasetId:dataset.id,dataHash:dataset.contentHash,sourceName:dataset.sourceName,provenance:dataset.sourceType,synthetic:dataset.synthetic,calendar:dataset.calendar,strategy,feeBps,slippageBps,assumptions:r.method,warning:r.dataWarning,strategyRule:RULES[strategy],stats:r.stats,costSensitivity:sensitivity,trace:r.trace,limitations:['Not an execution simulator: no queue, borrow, funding, tick size, corporate actions or market impact.','Rolling-origin windows are consecutive holdout slices of a fixed rule, not separately trained walk-forward folds.','Tested rules were selected in advance; comparing several rules creates multiple-testing risk.','No predictive edge or real trading readiness certified.']};
 const fingerprint=hash(record);return {...record,id:fingerprint.slice(0,20),fingerprint};
}
function create({directory=path.join(__dirname,'data','quant-v4'),catalog,clock=()=>new Date().toISOString()}={}){
 if(!catalog)throw Error('Dataset catalogue required');fs.mkdirSync(directory,{recursive:true});const file=path.join(directory,'experiments.json');let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{schema:4,experiments:[]};
 if(db.schema!==4||!Array.isArray(db.experiments))throw Error('Experiment archive schema invalid — preserving file');
 const verify=e=>{const tmp={...e};delete tmp.createdAt;delete tmp.fingerprint;delete tmp.id;if(hash(tmp)!==e.fingerprint||e.id!==e.fingerprint.slice(0,20))throw Error('Experiment archive tampered or corrupted');return true;};db.experiments.forEach(verify);
 const list=()=>db.experiments.slice().reverse().map(x=>({id:x.id,createdAt:x.createdAt,assetId:x.assetId,strategy:x.strategy,datasetId:x.datasetId,synthetic:x.synthetic,stats:x.stats,provenance:x.provenance,feeBps:x.feeBps,slippageBps:x.slippageBps}));
 const get=id=>{const e=db.experiments.find(x=>x.id===id);if(!e)throw Error('Experiment not found');verify(e);return e;};
 function run({datasetId,strategy,feeBps,slippageBps}={}){const d=catalog.get(datasetId),e=experiment(d,{strategy,feeBps,slippageBps});const prev=db.experiments.find(x=>x.id===e.id);if(prev)return get(prev.id);if(db.experiments.length>=80)throw Error('Research experiment limit reached; export before proceeding');db.experiments.push({...e,createdAt:clock()});write(file,db);return get(e.id);}
 return {list,get,run,verifyArchive:()=>db.experiments.every(verify),file};
}
module.exports={ENGINE,RULES,signal,positionSignal,metrics,bootstrap,compute,experiment,create};
