'use strict';
/** Luna Desk Quant Strategy Laboratory v0 — pure deterministic research.
 * Forecast comparison only, NOT a trading backtest or broker simulator.
 * Pre-registered constants, chronological holdout, one-step-ahead forecasts,
 * source checksum, block bootstrap and a negative-control diagnostic.
 */
const crypto=require('node:crypto');
const CONFIG=Object.freeze({maxRows:100000,minRows:160,lambda:0.94,lookback:60,
  epsilon:1e-10,holdoutFraction:0.30,blockLength:5,bootstrapDraws:500,seed:20261118});
function fail(code){const e=new Error(code);e.code=code;throw e;}
function sha(v){return crypto.createHash('sha256').update(v).digest('hex');}
function parseCsv(text){
 if(typeof text!=='string'||Buffer.byteLength(text)>12*1024*1024)fail('CSV_INVALID_SIZE');
 const lines=text.trim().replace(/\r/g,'').split('\n');
 if(lines.length<CONFIG.minRows+1||lines.length>CONFIG.maxRows+1)fail('CSV_ROW_COUNT_OUT_OF_RANGE');
 if(lines.shift().toLowerCase().replace(/\s/g,'')!=='timestamp,close')fail('CSV_REQUIRES_TIMESTAMP_CLOSE');
 let previous=0;
 const rows=lines.map((line,i)=>{
  const parts=line.split(',');if(parts.length!==2)fail('CSV_INVALID_ROW_'+(i+2));
  const stamp=parts[0].trim(),priceText=parts[1].trim();
  if(!/^(?:\d{4}-\d{2}-\d{2}|\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z)$/.test(stamp))fail('CSV_TIMESTAMP_UTC_REQUIRED');
  const ms=Date.parse(stamp);
  if(!Number.isFinite(ms)||ms<=previous||new Date(ms).toISOString().slice(0,10)!==stamp.slice(0,10))fail('CSV_UNSORTED_OR_INVALID_TIMESTAMP');
  previous=ms;
  if(!/^\d+(?:\.\d+)?$/.test(priceText))fail('CSV_INVALID_PRICE');
  const close=Number(priceText);if(!(close>0)||!Number.isFinite(close))fail('CSV_INVALID_PRICE');
  return {timestamp:new Date(ms).toISOString(),close};
 });
 return rows;
}
function qlike(y,p){const v=Math.max(CONFIG.epsilon,p);return Math.log(v)+y/v;}
function avg(a){return a.reduce((sum,x)=>sum+x,0)/a.length;}
function blockCI(values){
 const n=values.length,L=Math.min(CONFIG.blockLength,n);let seed=CONFIG.seed>>>0;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const boot=[];
 for(let k=0;k<CONFIG.bootstrapDraws;k++){
  let sum=0,count=0;
  while(count<n){const start=Math.floor(rand()*n);for(let j=0;j<L&&count<n;j++,count++)sum+=values[(start+j)%n];}
  boot.push(sum/n);
 }
 boot.sort((a,b)=>a-b);
 return {lower5:boot[Math.floor(0.05*boot.length)],upper95:boot[Math.floor(0.95*boot.length)]};
}
function analyze(rows,{sourceLabel='user_supplied',sourceSha256=null,synthetic=false}={}){
 if(!Array.isArray(rows)||rows.length<CONFIG.minRows||rows.length>CONFIG.maxRows)fail('INVALID_PRICE_SERIES');
 for(let i=0;i<rows.length;i++){
  if(!Number.isFinite(rows[i]?.close)||rows[i].close<=0||!Number.isFinite(Date.parse(rows[i]?.timestamp)))fail('INVALID_PRICE_SERIES');
  if(i>0 && Date.parse(rows[i].timestamp)<=Date.parse(rows[i-1].timestamp))fail('TIME_ORDER_INVALID');
 }
 const returns=rows.slice(1).map((x,i)=>Math.log(x.close/rows[i].close));
 const r2=returns.map(r=>r*r);
 let ewma=avg(r2.slice(0,CONFIG.lookback));
 const predictions=[];
 // y[t] is the return from price[t] to price[t+1]. Its forecasts use r2 indices < t.
 for(let t=CONFIG.lookback;t<r2.length;t++){
  ewma=CONFIG.lambda*ewma+(1-CONFIG.lambda)*r2[t-1];
  const naive=avg(r2.slice(t-CONFIG.lookback,t));
  predictions.push({timestamp:rows[t+1].timestamp,target:r2[t],naive,ewma,
    lastKnownTimestamp:rows[t].timestamp});
 }
 const start=Math.floor(predictions.length*(1-CONFIG.holdoutFraction));
 const test=predictions.slice(start);
 if(test.length<25)fail('HOLDOUT_TOO_SHORT');
 const losses=test.map(r=>({baseline:qlike(r.target,r.naive),candidate:qlike(r.target,r.ewma)}));
 const difference=losses.map(x=>x.baseline-x.candidate),gain=avg(difference);
 const baseMean=avg(losses.map(x=>x.baseline)),candidateMean=avg(losses.map(x=>x.candidate));
 // A shifted alignment is a negative-control DIAGNOSTIC, not a statistical proof.
 const shift=Math.max(1,Math.floor(test.length/3));
 const misaligned=avg(test.map((r,i)=>qlike(r.target,test[(i+shift)%test.length].ewma)));
 const ci=blockCI(difference);
 return {schema:'ld-strategy-lab-forecast-v1',createdAt:new Date().toISOString(),
  researchOnly:true,simulation:true,realMoneyTrading:'OFF',paperExecution:false,
  marketDataSource:sourceLabel,sourceSha256,synthetic,providerAttested:false,
  claim:'One-step-ahead variance forecast comparison; not a tradable strategy or return/P&L estimate',
  preregisteredConfiguration:CONFIG,
  observations:rows.length,forecastCount:predictions.length,holdoutCount:test.length,
  trainLastTimestamp:predictions[start-1].timestamp,holdoutFirstTimestamp:test[0].timestamp,
  holdoutLastTimestamp:test.at(-1).timestamp,
  target:'squared log returns',baseline:'trailing 60-return mean variance',
  candidate:'EWMA fixed lambda=0.94 (no parameter selection using holdout)',
  metrics:{baselineMeanQLIKE:baseMean,candidateMeanQLIKE:candidateMean,
   meanQLIKEImprovement:gain,improvementLower5:ci.lower5,improvementUpper95:ci.upper95,
   negativeControlShiftedMeanQLIKE:misaligned,
   baselineMSE:avg(test.map(r=>(r.target-r.naive)**2)),
   candidateMSE:avg(test.map(r=>(r.target-r.ewma)**2))},
  verdict:synthetic?'SYNTHETIC_FIXTURE_NOT_MARKET_EVIDENCE':
   ci.lower5>0?'POSITIVE_FORECAST_EVIDENCE_ONLY_NOT_TRADABLE':'FORECAST_SUPERIORITY_NOT_ESTABLISHED',
  limitations:[
   'QLIKE and MSE are forecast metrics, not financial returns or execution results.',
   'Five-percent bootstrap bound is a diagnostic; no family-wise correction for repeated experiments.',
   'No raw prices, spreads, fees, funding, slippage, market impact or broker fills modeled.',
   'Dates must be sorted, close prices positive; input provenance is supplied by the operator.',
   'No claim of economic significance, investment suitability or prospective edge.'
  ]};
}
function deterministicFixture(n=280){
 // Explicitly synthetic, never to be represented as live market data.
 let price=100;
 const rows=[];
 for(let i=0;i<n;i++){
  const shock=Math.sin(i*0.12)*0.004+Math.cos(i*1.71)*0.01;
  price*=Math.exp(shock);
  rows.push({timestamp:new Date(Date.UTC(2024,0,1+i)).toISOString(),close:price});
 }
 return rows;
}
module.exports={CONFIG,parseCsv,analyze,deterministicFixture,qlike};
