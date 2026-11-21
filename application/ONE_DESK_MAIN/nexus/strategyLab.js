'use strict';
// Luna Desk Studio — deterministic, research-only Strategy Laboratory baseline.
// User-supplied time series only. Not a strategy optimizer, broker, live feed or profit forecast.
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const {write}=require('./persistJSON');
const DEFAULT_DIR=path.join(__dirname,'data','strategy-lab');
const PARAMETERS=Object.freeze({shortWindow:10,longWindow:40,trainShare:.7,feeBps:10,periodsPerYear:252});
const sha=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
const round=(v,d=7)=>v===null||!Number.isFinite(v)?null:Number(v.toFixed(d));
function validate(rows,params={}){
 if(!Array.isArray(rows)||rows.length<120||rows.length>1500)throw Error('Supply 120–1,500 chronological date/close observations');
 if(params&&typeof params!=='object')throw Error('Invalid parameter object');
 const p={...PARAMETERS};
 if(params.feeBps!==undefined){if(!Number.isFinite(params.feeBps)||params.feeBps<0||params.feeBps>100)throw Error('Transaction cost must be 0–100 basis points');p.feeBps=params.feeBps;}
 if(params.shortWindow!==undefined){if(!Number.isInteger(params.shortWindow)||params.shortWindow<3||params.shortWindow>40)throw Error('Short window must be 3–40 observations');p.shortWindow=params.shortWindow;}
 if(params.longWindow!==undefined){if(!Number.isInteger(params.longWindow)||params.longWindow<20||params.longWindow>100)throw Error('Long window must be 20–100 observations');p.longWindow=params.longWindow;}
 if(p.longWindow<=p.shortWindow+4)throw Error('Long window must exceed short window by at least five observations');
 const result=[];let previous=-Infinity;
 for(const [index,item] of rows.entries()){
   if(!item||typeof item!=='object'||typeof item.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(item.date))throw Error('Row '+(index+1)+': date must be YYYY-MM-DD');
   const date=Date.parse(item.date+'T00:00:00Z');
   if(!Number.isFinite(date)||new Date(date).toISOString().slice(0,10)!==item.date||date<=previous)throw Error('Dates must be real, strictly increasing and non-duplicated');
   if(typeof item.close!=='number'||!Number.isFinite(item.close)||item.close<=0||item.close>1e12)throw Error('Row '+(index+1)+': close must be a positive finite number');
   if(index>0&&date-previous>7*86400000)throw Error('Data gap exceeds 7 days; supply a continuous daily series with documented missing dates');
   previous=date;result.push({date:item.date,close:Number(item.close.toPrecision(12))});
 }
 if(Math.floor(result.length*.7)<p.longWindow+5)throw Error('Insufficient pre-test observations for the selected long moving average');
 return {rows:result,parameters:p};
}
function summarize(returns,positions){
 if(!returns.length)return {bars:0,cumulativeReturn:null,cagr:null,volatility:null,sharpe:null,maxDrawdown:null,trades:0};
 let capital=1,peak=1,maxDrawdown=0,turnover=0;const mean=returns.reduce((a,b)=>a+b,0)/returns.length;
 let sumsq=0;
 for(let i=0;i<returns.length;i++){
   const r=returns[i];capital*=1+r;
   if(!Number.isFinite(capital)||capital<=0)throw Error('Strategy capital became invalid');
   peak=Math.max(peak,capital);maxDrawdown=Math.min(maxDrawdown,capital/peak-1);
   sumsq+=(r-mean)**2;
   turnover+=Math.abs(positions[i]-(i?positions[i-1]:0));
 }
 const sigma=Math.sqrt(sumsq/returns.length);return {bars:returns.length,cumulativeReturn:round(capital-1),cagr:round(Math.pow(capital,252/returns.length)-1),volatility:round(sigma*Math.sqrt(252)),sharpe:sigma>0?round(mean/sigma*Math.sqrt(252)):null,maxDrawdown:round(maxDrawdown),trades:turnover};
}
function experiment(input){
 const {rows,parameters:p}=validate(input.rows,input.parameters);
 const split=Math.floor(rows.length*p.trainShare),fee=p.feeBps/10000;
 const prices=rows.map(r=>r.close);
 const prefix=[0];for(const price of prices)prefix.push(prefix.at(-1)+price);
 const avg=(end,window)=>(prefix[end]-prefix[end-window])/window;
 const daily=[];let oldPosition=0,oldInverse=0;
 for(let t=p.longWindow;t<rows.length;t++){
   // Decision at t uses observations ending at t-1, never the return of t or future data.
   const maShort=avg(t,p.shortWindow),maLong=avg(t,p.longWindow);
   const position=maShort>maLong?1:0,inverse=1-position;
   const priceReturn=prices[t]/prices[t-1]-1;
   const main=position*priceReturn-Math.abs(position-oldPosition)*fee;
   const counter=inverse*priceReturn-Math.abs(inverse-oldInverse)*fee;
   daily.push({date:rows[t].date,close:prices[t],position,priceReturn,netReturn:main,benchmarkReturn:priceReturn,counterReturn:counter,inverse,transactionCostBps:p.feeBps,segment:t<split?'train':'test'});
   oldPosition=position;oldInverse=inverse;
 }
 function extract(segment,key,pos){const part=daily.filter(r=>r.segment===segment);return summarize(part.map(r=>r[key]),part.map(r=>r[pos]));}
 function hold(segment){const part=daily.filter(r=>r.segment===segment);return summarize(part.map(r=>r.benchmarkReturn),part.map(()=>1));}
 const stats={train:{strategy:extract('train','netReturn','position'),buyAndHold:hold('train'),negativeControl:extract('train','counterReturn','inverse')},test:{strategy:extract('test','netReturn','position'),buyAndHold:hold('test'),negativeControl:extract('test','counterReturn','inverse')}};
 // A reproducible fingerprint over the actual validated input and fixed methodology.
 const fingerprint=sha({version:'LD-LAB-v1',rows,parameters:p,synthetic:input.synthetic===true});
 return {id:fingerprint.slice(0,18),fingerprint,engine:'LD-LAB-v1',model:'Fixed 10/40-style long-or-flat moving-average baseline, no fitting',dataType:input.synthetic===true?'SYNTHETIC DEMO':'USER PROVIDED / UNVERIFIED PROVENANCE',synthetic:input.synthetic===true,parameters:p,firstDate:rows[0].date,lastDate:rows.at(-1).date,observations:rows.length,splitDate:rows[split].date,method:'For each bar t, compare trailing moving averages through t-1 only; multiply position by bar t return; charge stated cost on position changes. Chronological 70/30 holdout with fixed parameters. Inverse position is a negative control, buy and hold is the baseline. No slippage or borrow modeling. No claim of investment edge.',result:stats,trace:daily.map(r=>({date:r.date,close:r.close,position:r.position,strategy:round(r.netReturn,9),benchmark:round(r.benchmarkReturn,9),negativeControl:round(r.counterReturn,9),segment:r.segment})),dataset:rows,disclaimer:'Research-only deterministic experiment. Historical/synthetic performance does not establish prospective profitability. Equal-spaced bars assumed; no broker access or live trading.'};
}
function syntheticSample(){
 // The demo uses 340 consecutive WEEKDAY bars to align the 252-period annualization convention.
 const rows=[];let price=100,day=Date.UTC(2023,0,2);
 for(let i=0;i<340;i++){
  while([0,6].includes(new Date(day).getUTCDay()))day+=86400000;
  const drift=.00015+Math.sin(i*.14)*.0025+Math.cos(i*.047)*.0018;
  price*=1+drift;
  rows.push({date:new Date(day).toISOString().slice(0,10),close:round(price,8)});
  day+=86400000;
 }
 return rows;
}
function create({directory=DEFAULT_DIR,clock=()=>new Date().toISOString()}={}){
 fs.mkdirSync(directory,{recursive:true});const file=path.join(directory,'runs.json');
 let records=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{schema:1,runs:[]};
 if(records.schema!==1||!Array.isArray(records.runs))throw Error('Strategy Lab archive corrupted; original preserved');
 function history(){return records.runs.slice().reverse().map(({id,fingerprint,createdAt,firstDate,lastDate,observations,dataType,result})=>({id,fingerprint,createdAt,firstDate,lastDate,observations,dataType,test:result.test}));}
 function run(payload){if(!payload||typeof payload!=='object')throw Error('Missing research dataset');const result=experiment(payload);const existing=records.runs.find(r=>r.fingerprint===result.fingerprint);if(existing)return existing;
  if(records.runs.length>=30)throw Error('Research archive contains 30 runs; export/backup before further experiments');
  const artifact={...result,createdAt:clock()};records.runs.push(artifact);write(file,records);return artifact;
 }
 function get(id){const item=records.runs.find(r=>r.id===id);if(!item)throw Error('Experiment not found');return item;}
 return {run,history,get,directory};
}
function attach(app,{lab=create()}={}){
 app.use('/api/strategy-lab',(req,res,next)=>{res.setHeader('Cache-Control','no-store');if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||!['localhost','127.0.0.1','[::1]'].includes(req.hostname)||req.headers.origin&&req.headers.origin!==`${req.protocol}://${req.headers.host}`)return res.sendStatus(403);next();});
 app.get('/api/strategy-lab',(req,res)=>res.json({engine:'LD-LAB-v1',trading:'OFF',history:lab.history(),parameters:PARAMETERS,maxRuns:30}));
 app.get('/api/strategy-lab/:id',(req,res)=>{try{res.json(lab.get(req.params.id));}catch(e){res.status(404).json({error:e.message});}});
 app.post('/api/strategy-lab/run',(req,res)=>{try{const payload=req.body||{};if(payload.synthetic===true){if(payload.rows!==undefined)throw Error('Synthetic mode cannot accept external rows');payload.rows=syntheticSample();}res.json(lab.run(payload));}catch(e){res.status(400).json({error:String(e.message).slice(0,320)});}});
 return lab;
}
module.exports={validate,experiment,syntheticSample,create,attach,PARAMETERS};
