'use strict';
/** Deterministic research evaluation v3.0. Absolutely NO broker, order, or trade APIs.
 * Extends the fixed-parameter Strategy Lab with holdout robustness, block bootstrap,
 * cost sensitivity and chronological regime segmentation. No optimization allowed.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {write}=require('./persistJSON');
const lab=require('./strategyLab');
const MARKETS=Object.freeze({SPX:{name:'S&P 500',frequency:'252 annual observations assumed'},BTC:{name:'Bitcoin',frequency:'252 in this baseline; crypto 365-day annualisation not calibrated'},XAU:{name:'Gold',frequency:'252 annual observations assumed'},WTI:{name:'WTI crude oil',frequency:'252 annual observations assumed'},NVDA:{name:'NVIDIA',frequency:'252 annual observations assumed'}});
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const avg=x=>x.reduce((a,b)=>a+b,0)/x.length;
const round=x=>Number.isFinite(x)?Number(x.toFixed(7)):null;
function bootstrap(deltas,{draws=750,blockSize=5,seed=11709}={}){
 if(!Array.isArray(deltas)||deltas.length<15||deltas.some(x=>!Number.isFinite(x)))throw Error('Insufficient holdout return differences');
 let x=seed>>>0;const rand=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296;};
 const n=deltas.length,b=Math.min(blockSize,n),results=[];
 for(let i=0;i<draws;i++){let total=0,j=0;while(j<n){const start=Math.floor(rand()*n);for(let k=0;k<b&&j<n;k++,j++)total+=deltas[(start+k)%n];}results.push(total/n);}
 results.sort((a,b)=>a-b);
 return {method:'circular moving-block bootstrap',draws,blockSize:b,seed,lower95:round(results[Math.floor(.025*draws)]),median:round(results[Math.floor(.5*draws)]),upper95:round(results[Math.floor(.975*draws)])};
}
function pct(returns){let equity=1,peak=1,dd=0;for(const x of returns){equity*=1+x;if(!Number.isFinite(equity)||equity<=0)throw Error('Invalid capital path');peak=Math.max(peak,equity);dd=Math.min(dd,equity/peak-1);}return {return:round(equity-1),maxDrawdown:round(dd)};}
function review(experiment,market='BTC'){
 if(!MARKETS[market])throw Error('Unsupported market');
 if(!experiment||experiment.engine!=='LD-LAB-v1'||!Array.isArray(experiment.trace)||!Array.isArray(experiment.dataset))throw Error('Unknown or unverified experiment engine');
 if(experiment.synthetic!==true&&experiment.dataType!=='USER PROVIDED / UNVERIFIED PROVENANCE')throw Error('Unrecognised data provenance');
 // Verify full input against the deterministic baseline before accepting an artifact.
 const rebuilt=lab.experiment({rows:experiment.dataset,parameters:experiment.parameters,synthetic:experiment.synthetic});
 if(rebuilt.fingerprint!==experiment.fingerprint||sha(rebuilt.trace)!==sha(experiment.trace))throw Error('Experiment artifact failed independent re-run integrity comparison');
 const held=rebuilt.trace.filter(x=>x.segment==='test');
 if(held.length<25)throw Error('Holdout is too short');
 const relative=held.map(x=>x.strategy-x.benchmark);
 const ci=bootstrap(relative),control=held.map(x=>x.negativeControl-x.benchmark),relativeToControl=bootstrap(held.map(x=>x.strategy-x.negativeControl),{seed:493});
 const thirds=[0,1,2].map(i=>{
  const a=Math.floor(i*held.length/3),b=i===2?held.length:Math.floor((i+1)*held.length/3),s=held.slice(a,b);
  return {window:i+1,from:s[0].date,to:s.at(-1).date,bars:s.length,strategy:pct(s.map(r=>r.strategy)),benchmark:pct(s.map(r=>r.benchmark)),negativeControl:pct(s.map(r=>r.negativeControl)),avgDailyExcess:round(avg(s.map(r=>r.strategy-r.benchmark)))};
 });
 const fees=[0,5,10,25,50].map(feeBps=>{
  const r=lab.experiment({rows:rebuilt.dataset,parameters:{...rebuilt.parameters,feeBps},synthetic:rebuilt.synthetic});
  return {feeBps,testNetReturn:r.result.test.strategy.cumulativeReturn,testSharpe:r.result.test.strategy.sharpe,testMaxDrawdown:r.result.test.strategy.maxDrawdown,testTrades:r.result.test.strategy.trades};
 });
 const test=rebuilt.result.test,strategyExcess=avg(relative);
 const evaluation={version:'LD-QUANT-REVIEW-v3',market,marketName:MARKETS[market].name,
  inputExperimentId:experiment.id,inputFingerprint:experiment.fingerprint,datasetSha256:sha(rebuilt.dataset),
  synthetic:rebuilt.synthetic,provenance:rebuilt.dataType,scope:'HISTORICAL RESEARCH / PAPER PREPARATION ONLY',trading:'OFF',
  datasetBars:rebuilt.dataset.length,holdoutBars:held.length,holdoutFrom:held[0].date,holdoutTo:held.at(-1).date,
  method:'Fixed-parameter 10/40-style MA baseline, chronological 70/30 holdout, independently regenerated trace. No model selection on test.',
  headline:{testNetReturn:test.strategy.cumulativeReturn,buyHoldReturn:test.buyAndHold.cumulativeReturn,
   negativeControlReturn:test.negativeControl.cumulativeReturn,meanDailyExcess:round(strategyExcess),
   excessConfidence95:ci,excessToNegativeControlConfidence95:relativeToControl,
   maxDrawdown:test.strategy.maxDrawdown,trades:test.strategy.trades},
  chronologicalWindows:thirds,feeSensitivity:fees,
  verdict:rebuilt.synthetic?'SYNTHETIC SOFTWARE CHECK ONLY':ci.lower95>0&&relativeToControl.lower95>0?'PROMISING HISTORICAL DIAGNOSTIC — NOT TRADABLE':'NO ROBUST INDEPENDENT EDGE DEMONSTRATED',
  risks:[
   'Block-bootstrap confidence interval is a diagnostic, not a guarantee of IID data or multiple-testing correction.',
   'Fixed strategy is not fitted in this review; three chronological windows reuse the same holdout period and are not independent tests.',
   'Prices are local input with unverified vendor provenance, corporate actions, calendar, symbols, point-in-time rights and licensing.',
   'Crypto and other markets may require different annualisation and distinct funding, borrow, latency, liquidity, gap, slippage or market-impact assumptions.',
   'Fee sensitivity is not a venue-specific execution simulation, and is not grounds to optimise parameters on the holdout.',
   'No tested predictive edge, validated model, funded account, order routing, live or autonomous execution.'
  ]};
 evaluation.reviewSha256=sha(evaluation);return evaluation;
}
function create({directory=path.join(__dirname,'data','quant-validation-v3'),strategyLab=lab.create(),clock=()=>new Date().toISOString()}={}){
 fs.mkdirSync(directory,{recursive:true});const filename=path.join(directory,'reviews.json');
 let doc=fs.existsSync(filename)?JSON.parse(fs.readFileSync(filename,'utf8')):{version:1,reviews:[]};
 if(doc.version!==1||!Array.isArray(doc.reviews))throw Error('Quant review archive invalid; original preserved');
 const check=()=>{for(const r of doc.reviews){const saved=r.reviewSha256;const noHash={...r};delete noHash.reviewSha256;delete noHash.createdAt;if(sha(noHash)!==saved)throw Error('Quant review archive integrity failed');}return true;};
 // v3 reports are content-addressed, createdAt is outside the digest and never used as statistical evidence.
 check();
 function list(){return doc.reviews.slice().reverse().map(r=>({id:r.reviewSha256.slice(0,24),market:r.market,verdict:r.verdict,createdAt:r.createdAt,experimentId:r.inputExperimentId,synthetic:r.synthetic,holdoutBars:r.holdoutBars}));}
 function run({experimentId,market}={}){
  if(typeof experimentId!=='string'||experimentId.length>80)throw Error('Choose an existing Strategy Laboratory experiment');
  const r=review(strategyLab.get(experimentId),market||'BTC');
  const old=doc.reviews.find(x=>x.reviewSha256===r.reviewSha256);if(old)return old;
  if(doc.reviews.length>=100)throw Error('Review archive limit reached; export before continuing');
  const entry={...r,createdAt:clock()};doc.reviews.push(entry);write(filename,doc);return entry;
 }
 function get(id){const r=doc.reviews.find(x=>x.reviewSha256.slice(0,24)===id);if(!r)throw Error('Quant review not found');return r;}
 return {run,list,get,check,markets:MARKETS,filename};
}
const localOnly=(req,res,next)=>{res.setHeader('Cache-Control','no-store');if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||!['localhost','127.0.0.1','[::1]'].includes(req.hostname)||req.headers.origin&&req.headers.origin!==`${req.protocol}://${req.headers.host}`)return res.sendStatus(403);next();};
function attach(app,{engine}={}){
 let error=null;try{engine||=create();}catch(e){error=String(e.message||e).slice(0,300);}
 app.use('/api/quant-v3',localOnly);
 const handler=(f)=>(req,res)=>{if(error)return res.status(503).json({error:'Quant review archive unavailable; original preserved',detail:error});try{res.json(f(req));}catch(e){res.status(400).json({error:String(e.message||e).slice(0,300)});}};
 app.get('/api/quant-v3',handler(()=>({version:'LD-QUANT-REVIEW-v3',markets:MARKETS,reviews:engine.list(),trading:'OFF',dataPolicy:'User-supplied input only; synthetic flagged'})));
 app.post('/api/quant-v3/reviews',handler(req=>engine.run(req.body||{})));
 app.get('/api/quant-v3/reviews/:id',handler(req=>engine.get(req.params.id)));
 app.get('/api/quant-v3/verify',handler(()=>({archiveValid:engine.check(),realMoneyTrading:'OFF',brokerConnected:false})));
 return engine;
}
module.exports={review,bootstrap,create,attach,MARKETS};
