'use strict';
/** v4.1: evidence-grounded human quality assessment + bounded opt-in research schedules.
 * Does not grant model tools, broker access, signed Owner authority, or guarantee delivery.
 * All claims come from durable local task records or explicitly entered human observations.
 */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {write}=require('./persistJSON');
const {eligible,MARKET_IDS}=require('./institution/operationsV3');
const uuid=()=>crypto.randomUUID();
const clean=(x,min,max,label)=>{if(typeof x!=='string'||x.trim().length<min||x.length>max||/[\0-\x08\x0b\x0c\x0e-\x1f]/.test(x))throw Error(`${label} must contain ${min}–${max} characters`);return x.trim();};
const score=(x,label)=>{if(!Number.isInteger(x)||x<1||x>5)throw Error(`${label} must be an integer from 1 to 5`);return x;};
const cap=(x,n=100)=>String(x||'').slice(0,n);
const safeTimestamp=t=>new Date(t).toISOString();
function create({directory=path.join(__dirname,'data','institutional-pulse-v41'),operations,now=Date.now,timerEnabled=true,quoteReader=null}={}){
 if(!operations)throw Error('The authoritative institutional operations service is required');
 fs.mkdirSync(directory,{recursive:true});
 const filename=path.join(directory,'pulse.json');
 let db=fs.existsSync(filename)?JSON.parse(fs.readFileSync(filename,'utf8')):{schema:1,reviews:[],schedules:[],alerts:[],forecastRecords:[],dispatchLog:[],marketWatches:[],revision:0};
 if(db.schema!==1||!Array.isArray(db.reviews)||!Array.isArray(db.schedules)||!Array.isArray(db.alerts)||!Array.isArray(db.forecastRecords)||!Array.isArray(db.dispatchLog))throw Error('Pulse archive incompatible; original data preserved');
 db.marketWatches=Array.isArray(db.marketWatches)?db.marketWatches:[];
 const nowISO=()=>new Date(now()).toISOString(),save=()=>{db.revision++;write(filename,db);};
 const clones=x=>JSON.parse(JSON.stringify(x));
 const last=(arr,max)=>clones(arr.slice(-max).reverse());
 const task=id=>operations.get(id);
 const confirmedStage=(taskId,agent,stageIndex)=>{
  const t=task(taskId),s=t.stages.find(x=>x.agent===agent&&x.index===Number(stageIndex));
  if(!s||s.status!=='complete'||!s.receipt?.gatewayAdmitted||!s.evidenceId)throw Error('Assessment requires an observed completed Hermes stage and evidence receipt');
  return {t,s};
 };
 function grade(input={}){
  if(db.reviews.length>=2000)throw Error('Review archive full; export and archive before continuing');
  const taskId=clean(input.taskId,10,100,'Task ID'),agent=clean(input.agent,2,70,'Agent');
  const stageIndex=Number(input.stage),{t,s}=confirmedStage(taskId,agent,stageIndex);
  if(db.reviews.some(r=>r.taskId===taskId&&r.stage===stageIndex))throw Error('Already reviewed; reviews are append-only. Preserve original assessment.');
  const rubric={sourceQuality:score(input.sourceQuality,'Source quality'),reasoning:score(input.reasoning,'Reasoning'),challenge:score(input.challenge,'Critical challenge'),usefulness:score(input.usefulness,'Usefulness')};
  const note=clean(input.note,30,2500,'Review rationale'),refs=clean(input.references,6,1000,'Evidence reviewed / source IDs');
  const entry={id:uuid(),at:nowISO(),taskId,agent,stage:stageIndex,market:t.market,evidenceId:s.evidenceId,receiptHash:s.receipt.sha256,rubric,mean:Object.values(rubric).reduce((a,b)=>a+b,0)/4,note,refs,reviewer:'Local Owner (self-reported)',attestation:'Human assessment; not independent source verification'};
  db.reviews.push(entry);save();return clones(entry);
 }
 function metrics(){
  const tasks=operations.list(),totals={total:tasks.length,completed:0,blocked:0,interrupted:0,running:0,other:0};
  const byAgent=new Map();
  for(const t of tasks){if(t.status==='completed')totals.completed++;else if(['blocked','interrupted','running'].includes(t.status))totals[t.status]++;else totals.other++;
   const full=task(t.id);for(const s of full.stages){const a=byAgent.get(s.agent)||{name:s.agent,assigned:0,completed:0,failed:0,reviewCount:0,humanRubricMean:null,verifiedAccuracy:null};a.assigned++;if(s.status==='complete')a.completed++;else if(['failed','interrupted'].includes(s.status))a.failed++;byAgent.set(s.agent,a);}}
  for(const a of byAgent.values()){
   const r=db.reviews.filter(x=>x.agent===a.name);a.reviewCount=r.length;a.humanRubricMean=r.length?Number((r.reduce((sum,x)=>sum+x.mean,0)/r.length).toFixed(2)):null;
   a.completionRate=a.assigned?Number((100*a.completed/a.assigned).toFixed(1)):null;
  }
  return {totals,agents:[...byAgent.values()].sort((a,b)=>b.completed-a.completed||a.name.localeCompare(b.name)),reviews:last(db.reviews,50),metricMeaning:{completionRate:'Observed stage completions / attempted assignments. It does not imply correctness.',humanRubricMean:'Arithmetic mean of explicitly entered human 1–5 ratings. No independent factual accuracy claim.',verifiedAccuracy:'Not calculated; independent source-audited ground truth is not yet available.'},reviewedStages:db.reviews.length,evidence:operations.status().evidenceCount};
 }
 const schedulePublic=s=>({id:s.id,name:s.name,question:s.question,market:s.market,crew:s.crew,intervalMinutes:s.intervalMinutes,enabled:s.enabled,armed:s.armed||false,nextDue:s.nextDue||null,lastAttempt:s.lastAttempt||null,lastResult:s.lastResult||null,lastError:s.lastError||null,createdAt:s.createdAt,dispatches:s.dispatches||0});
 function notify(kind,title,body,{taskId=null,source=null}={}){
  if(db.alerts.length>=3000)db.alerts.splice(0,Math.min(200,db.alerts.length));
  const item={id:uuid(),at:nowISO(),kind,title:cap(title,180),body:cap(body,600),taskId,source,read:false};db.alerts.push(item);save();return clones(item);
 }
 function addSchedule(input={}){
  if(input.approval!=='AUTHORISE SCHEDULED RESEARCH')throw Error('Explicit Owner consent is required to create a recurring paid-model research schedule');
  if(db.schedules.length>=12)throw Error('Maximum 12 schedules; disable or delete an older schedule first');
  const name=clean(input.name,5,80,'Schedule name'),question=clean(input.question,25,1500,'Research question');
  const market=input.market||'CROSS_ASSET';if(!MARKET_IDS.includes(market))throw Error('Unknown market');
  const crew=Array.isArray(input.crew)?input.crew:[];
  if(crew.length<1||crew.length>3||new Set(crew).size!==crew.length||crew.some(x=>!eligible.has(x)))throw Error('Choose 1–3 approved agents; Hale cannot participate');
  const interval=Number(input.intervalMinutes);if(!Number.isInteger(interval)||interval<60||interval>10080)throw Error('Schedule interval must be 60–10080 minutes');
  const s={id:uuid(),name,question,market,crew:[...crew],intervalMinutes:interval,enabled:true,armed:true,createdAt:nowISO(),nextDue:new Date(now()+interval*60000).toISOString(),lastAttempt:null,lastResult:null,lastError:null,dispatches:0};
  db.schedules.push(s);save();notify('schedule','Research schedule created',`${name}: agent work is permitted only while the app runs, Hermes is configured, and the daily limit is available.`);return schedulePublic(s);
 }
 function setArmed(id,armed){const s=db.schedules.find(x=>x.id===id);if(!s)throw Error('Schedule not found');if(typeof armed!=='boolean')throw Error('Invalid schedule state');s.armed=armed;s.enabled=armed;if(armed)s.nextDue=new Date(now()+s.intervalMinutes*60000).toISOString();save();notify('schedule',armed?'Research schedule resumed':'Research schedule paused',s.name);return schedulePublic(s);}
 function alerts(){return last(db.alerts,100);}
 function markRead(id){const a=db.alerts.find(x=>x.id===id);if(!a)throw Error('Notification not found');a.read=true;save();return {id,read:true};}
 function forecast(input={}){
  if(db.forecastRecords.length>=1000)throw Error('Forecast archive limit reached');
  const taskId=clean(input.taskId,10,100,'Task ID'),agent=clean(input.agent,2,70,'Agent'),stage=Number(input.stage);
  const {t,s}=confirmedStage(taskId,agent,stage);
  const dueAt=Date.parse(input.dueAt);if(!Number.isFinite(dueAt)||dueAt<=now()+3600000||dueAt>now()+366*86400000)throw Error('Forecast must mature between 1 hour and 366 days from now');
  if(typeof input.target!=='number'||!Number.isFinite(input.target))throw Error('Forecast target must be finite');
  const rec={id:uuid(),taskId,agent,stage,market:t.market,evidenceId:s.evidenceId,metric:clean(input.metric,3,100,'Metric'),units:clean(input.units,1,35,'Units'),target:input.target,dueAt:safeTimestamp(dueAt),createdAt:nowISO(),status:'open',realized:null,source:null,absoluteError:null,settledAt:null,origin:'Owner registered prediction associated with completed research; not automatically extracted from agent text'};
  db.forecastRecords.push(rec);save();return clones(rec);
 }
 function settle(id,input={}){const f=db.forecastRecords.find(x=>x.id===id);if(!f||f.status!=='open')throw Error('Forecast not open');if(Date.parse(f.dueAt)>now())throw Error('Forecast horizon has not elapsed');if(typeof input.realized!=='number'||!Number.isFinite(input.realized))throw Error('Observed outcome must be finite');
  f.source=clean(input.source,10,1000,'Observed-outcome source'),f.realized=input.realized;f.absoluteError=Math.abs(input.realized-f.target);f.status='settled';f.settledAt=nowISO();save();return clones(f);}
 const QUOTE_MARKETS=['btc','sp500','gold','oil','nvda'];
 function addWatch(input={}){
  if(input.approval!=='MONITOR OBSERVED MARKET PRICE')throw Error('Owner authorisation required for market watch');
  if(db.marketWatches.length>=12)throw Error('Maximum 12 price watches permitted');
  if(!QUOTE_MARKETS.includes(input.asset))throw Error('Unknown quote market');
  if(!['above','below'].includes(input.direction))throw Error('Watch must be above or below');
  const threshold=Number(input.threshold);if(!Number.isFinite(threshold)||threshold<=0)throw Error('Watch threshold must be a positive number');
  const watch={id:uuid(),asset:input.asset,direction:input.direction,threshold,enabled:true,conditionActive:false,lastCheckedAt:null,lastSourceAt:null,lastPrice:null,lastStatus:'waiting',createdAt:nowISO(),lastTriggeredAt:null};db.marketWatches.push(watch);save();return clones(watch);
 }
 function setWatch(id,enabled){const w=db.marketWatches.find(x=>x.id===id);if(!w)throw Error('Price watch not found');if(typeof enabled!=='boolean')throw Error('Invalid toggle');w.enabled=enabled;w.conditionActive=false;save();return clones(w);}
 const readQuote=quoteReader|| (async id=>require('./deskMarketFeed').quote(id));
 let quoteCheckAt=0;
 async function monitorQuotes(){
  if(!db.marketWatches.some(x=>x.enabled)||now()-quoteCheckAt<120000)return;
  quoteCheckAt=now();const watch=db.marketWatches.find(x=>x.enabled&&(!x.lastCheckedAt||now()-Date.parse(x.lastCheckedAt)>=120000));if(!watch)return;
  let value;try{value=await readQuote(watch.asset);}catch(e){value={status:'unavailable',error:String(e.message||e)};}
  watch.lastCheckedAt=nowISO();watch.lastStatus=value.status;
  const age=now()-Date.parse(value.sourceAt||'');
  if(value.status!=='observed'||!Number.isFinite(value.price)||value.price<=0||!Number.isFinite(age)||age<0||age>30*60000){watch.lastStatus='unavailable_or_stale';save();return;}
  watch.lastPrice=value.price;watch.lastSourceAt=value.sourceAt;
  const condition=watch.direction==='above'?value.price>=watch.threshold:value.price<=watch.threshold;
  if(condition&&!watch.conditionActive){watch.lastTriggeredAt=nowISO();notify('market',`${watch.asset.toUpperCase()} ${watch.direction} ${watch.threshold}`,`Observed reference ${value.price} (${value.provider||'public reference quote'}) · source ${value.sourceAt}. Not an execution price.`,{source:watch.id});}
  watch.conditionActive=condition;save();
 }
 const dayKey=ms=>new Date(ms).toISOString().slice(0,10);
 const dayUses=()=>db.dispatchLog.filter(x=>x.day===dayKey(now())&&['started','failed_after_admission','submitted'].includes(x.status)).length;
 const active=new Set();let clock=null;
 async function dispatch(s,force=false){
  if(active.size||operations.status().active>0)throw Error('Another research assignment is active; no concurrent dispatch');
  if(dayUses()>=3)throw Error('Daily limit reached (three scheduled research assignments)');
  if(!s.armed||!s.enabled)throw Error('Schedule is paused');
  if(!force&&Date.parse(s.nextDue)>now())return null;
  const readiness=operations.readiness();if(!readiness.gatewayConfigured)throw Error('Hermes gateway attach is not configured; no model request sent');
  active.add(s.id);
  let t=null;try{
   // Advance next due BEFORE initiating paid work; no auto-resubmission after crash.
   s.lastAttempt=nowISO();s.nextDue=new Date(now()+s.intervalMinutes*60000).toISOString();s.lastError=null;save();
   t=operations.createTask({title:s.name,question:s.question,market:s.market,crew:s.crew});
   db.dispatchLog.push({id:uuid(),scheduleId:s.id,day:dayKey(now()),taskId:t.id,at:nowISO(),status:'submitted'});save();
   operations.start(t.id,'START SUPERVISED RESEARCH');
   db.dispatchLog.at(-1).status='started';s.lastResult=t.id;s.dispatches++;save();
   notify('research','Scheduled research started',`${s.name} · ${s.crew.join(', ')}. View Institutional Operations for actual results.`,{taskId:t.id,source:s.id});return t;
  }catch(e){s.lastError=cap(e.message,280);save();
   if(t)notify('error','Scheduled research could not start',`${s.name}: ${s.lastError}`,{taskId:t.id,source:s.id});throw e;
  }finally{active.delete(s.id);}
 }
 function reconcile(){
  for(const entry of db.dispatchLog){if(entry.status!=='started')continue;
   let t;try{t=operations.get(entry.taskId);}catch{continue;}
   if(!['completed','blocked','interrupted','cancelled'].includes(t.status))continue;
   entry.status=t.status;save();
   const title=t.status==='completed'?'Scheduled research completed':`Research ${t.status}`;
   const text=t.status==='completed'?`${t.title}: ${t.stages.filter(x=>x.status==='complete').length} observed Hermes completions. Review evidence in Institutional Operations.`:`${t.title}: ${cap(t.error||'Review task state and receipts',250)}`;
   notify(t.status==='completed'?'research':'error',title,text,{taskId:entry.taskId,source:entry.scheduleId});
  }
 }
 async function tick(){reconcile();await monitorQuotes();const due=db.schedules.find(s=>s.armed&&s.enabled&&Date.parse(s.nextDue)<=now());if(!due)return {due:0};
  try{return {task:await dispatch(due)};}catch(e){due.lastError=cap(e.message,280);due.lastAttempt=nowISO();due.nextDue=new Date(now()+Math.max(10,due.intervalMinutes)*60000).toISOString();save();return {error:due.lastError};}
 }
 function runNow(id,approval){if(approval!=='RUN APPROVED RESEARCH NOW')throw Error('Explicit Owner confirmation required');const s=db.schedules.find(x=>x.id===id);if(!s)throw Error('Schedule not found');return dispatch(s,true);}
 function open(){const interrupted=db.schedules.filter(s=>s.armed||s.enabled);for(const s of interrupted){s.armed=false;s.enabled=false;s.lastError='Paused after restart; Owner must explicitly resume recurring API usage';}if(interrupted.length)save();
  if(timerEnabled)clock=setInterval(()=>{void tick();},30000);return {paused:interrupted.length};}
 function stop(){if(clock){clearInterval(clock);clock=null;}}
 function snapshot(){return {schema:1,version:'4.1',quality:metrics(),schedules:db.schedules.map(schedulePublic),alerts:alerts(),marketWatches:last(db.marketWatches,30),forecastRecords:last(db.forecastRecords,100),dailyDispatches:dayUses(),dailyMax:3,operationalNotes:['No artificial agent scores; reviews are explicitly human-entered.','Scheduled research only uses the existing supervised, tool-disabled Hermes research workflow.','No live trading, broker connectivity, or automatic approval.','Schedules pause automatically after an app restart; Owner must resume.','Browser notifications only appear when the local dashboard is open and permission is granted.'],trading:'OFF',ts:nowISO()};}
 return {grade,metrics,forecast,settle,addSchedule,setArmed,runNow,tick,open,stop,notify,markRead,addWatch,setWatch,monitorQuotes,snapshot,alerts,directory};
}
const localOnly=(req,res,next)=>{res.setHeader('Cache-Control','no-store');if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||!['localhost','127.0.0.1','[::1]'].includes(req.hostname)||req.headers.origin&&req.headers.origin!==`${req.protocol}://${req.headers.host}`)return res.sendStatus(403);next();};
function attach(app,{operations,service}={}){
 let failed=null;try{service||=create({operations});service.open();}catch(e){failed=cap(e.message,320);}
 app.use('/api/pulse-v41',localOnly);
 const route=fn=>async(req,res)=>{if(failed)return res.status(503).json({error:'Pulse store unavailable; data preserved',detail:failed});try{res.json(await fn(req));}catch(e){res.status(400).json({error:cap(e.message,340)});}};
 app.get('/api/pulse-v41',route(()=>service.snapshot()));
 app.post('/api/pulse-v41/review',route(req=>service.grade(req.body)));
 app.post('/api/pulse-v41/watches',route(req=>service.addWatch(req.body)));
 app.post('/api/pulse-v41/watches/:id/enabled',route(req=>service.setWatch(req.params.id,req.body?.enabled)));
 app.post('/api/pulse-v41/forecast',route(req=>service.forecast(req.body)));
 app.post('/api/pulse-v41/forecast/:id/settle',route(req=>service.settle(req.params.id,req.body)));
 app.post('/api/pulse-v41/schedules',route(req=>service.addSchedule(req.body)));
 app.post('/api/pulse-v41/schedules/:id/armed',route(req=>service.setArmed(req.params.id,req.body?.armed)));
 app.post('/api/pulse-v41/schedules/:id/run',route(req=>service.runNow(req.params.id,req.body?.approval)));
 app.post('/api/pulse-v41/alerts/:id/read',route(req=>service.markRead(req.params.id)));
 return service;
}
module.exports={create,attach};
