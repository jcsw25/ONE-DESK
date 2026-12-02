'use strict';
/** GD04 read-through research cases. Reuses V830/Hermes execution and receipts.
 * No duplicate model scheduler, fabricated peer messages, committee authorisation,
 * paper orders, credential store or market-data source. All source jobs remain authoritative.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {write}=require('../persistJSON');
const {roster}=require('./contextBuilder');
const {AGENTS}=require('./autonomousIntelligenceV830');
const FORMAT='one-desk-gd04-research-room-v1';
const digest=o=>crypto.createHash('sha256').update(JSON.stringify(o)).digest('hex');
const clone=o=>structuredClone(o);
const safe=(x,n=1500)=>typeof x==='string'?x.trim().replace(/[\x00-\x08\x0b-\x1f]/g,' ').slice(0,n):'';
const names=new Set([...roster.map(x=>x.name),'Meridian','Circuit']);
function validateObjective(row){
 const title=safe(row?.title,120),objective=safe(row?.objective,2000);
 if(title.length<4||objective.length<15)throw Error('GD04_TITLE_OR_OBJECTIVE_INVALID');
 if(row?.priority!=null&&!['LOW','NORMAL','HIGH'].includes(row.priority))throw Error('GD04_PRIORITY_INVALID');
 return {title,objective,priority:row?.priority||'NORMAL'};
}
function create({directory,autonomy,market=null,meetingService=null,oversight=null,now=Date.now}={}) {
 if(!directory||!autonomy||!autonomy.detail||!autonomy.propose)throw Error('GD04_SOURCE_DEPENDENCIES_REQUIRED');
 const file=path.join(directory,'research-room-v024.json');
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{format:FORMAT,cases:[],events:[]};
 function verify(){
  if(fs.existsSync(file)&&digest(JSON.parse(fs.readFileSync(file,'utf8')))!==digest(db))throw Error('GD04_JOURNAL_EXTERNAL_MODIFICATION');
  if(db.format!==FORMAT||!Array.isArray(db.cases)||!Array.isArray(db.events))throw Error('GD04_JOURNAL_FORMAT');
  let prev='GENESIS';for(const [i,e] of db.events.entries()){
   const {hash,...body}=e;if(e.seq!==i+1||e.prev!==prev||e.hash!==digest(body))throw Error('GD04_EVENT_CHAIN_TAMPERED');prev=e.hash;
  }
  if(db.events.length&&db.events.at(-1).stateHash!==digest(db.cases))throw Error('GD04_CASE_STATE_TAMPERED');
  const ids=new Set();for(const c of db.cases){if(ids.has(c.id)||!/^GD04-RC-[a-z0-9-]{36}$/.test(c.id))throw Error('GD04_DUPLICATE_OR_INVALID_CASE');ids.add(c.id);}
  return true;
 }
 verify();
 function persist(type,id,details={}){
  const evt={seq:db.events.length+1,prev:db.events.at(-1)?.hash||'GENESIS',type,id,at:new Date(now()).toISOString(),details:clone(details),stateHash:digest(db.cases)};
  evt.hash=digest(evt);db.events.push(evt);fs.mkdirSync(directory,{recursive:true});write(file,db);
 }
 const byId=id=>db.cases.find(x=>x.id===id)||null;
 const findSource=id=>{try{return autonomy.detail(id);}catch{return null;}};
 function sourceSummary(job){
  if(!job)return {status:'NO_SOURCE_JOB',agents:[],messages:[],evidence:[],tasks:[],report:null,activeAgent:null,collaboration:'NOT_EVIDENCED'};
  const events=autonomy.events(job.id)||[];
  const steps=Array.isArray(job.steps)?job.steps:[];
  // Authenticated source receipts must be anchored in BOTH the immutable V830
  // completed-call record and its persisted completion event. A step's model
  // prose or receipt-shaped object alone is never enough to count as work.
  const callReceipts=new Set((job.modelCalls||[]).filter(c=>c.status==='COMPLETED'&&c.receiptId).map(c=>c.receiptId));
  const completedEvents=new Set(events.filter(e=>e.type==='MODEL_COMPLETED'&&e.details?.receiptId).map(e=>e.details.receiptId));
  const verifiedReceipt=r=>Boolean(r?.receiptId&&callReceipts.has(r.receiptId)&&completedEvents.has(r.receiptId));
  const completedTools=new Set(events.filter(e=>e.type==='LOCAL_TOOL_COMPLETED'&&e.details?.sourceDigest)
    .map(e=>String(e.details.stepId)+':'+String(e.details.sourceDigest)));
  const tasks=steps.map(s=>({stepId:s.id,kind:s.kind,agent:s.agent,tool:s.tool,question:s.question,status:s.status,
    receiptId:verifiedReceipt(s.receipt)?s.receipt.receiptId:null,sourceDigest:s.result?.sourceDigest||null,error:s.error||null}));
  const evidence=steps.filter(s=>s.kind==='TOOL'&&s.status==='COMPLETED'&&s.result?.sourceDigest&&completedTools.has(s.id+':'+s.result.sourceDigest)).map(s=>({
    stepId:s.id,kind:'SOURCE_TOOL_RESULT',tool:s.tool,digest:s.result.sourceDigest,sourceRefs:s.result.sourceRefs||[],
    data:s.result.data?JSON.stringify(s.result.data).slice(0,3000):null,verifiedAsFinanceQuote:false}));
  const messages=steps.filter(s=>s.status==='COMPLETED'&&verifiedReceipt(s.receipt)&&typeof s.result?.finding==='string').map(s=>({
    id:job.id+':'+s.id,kind:s.kind,from:s.agent,to:s.kind==='CHALLENGE'?'RESEARCH_CASE_PEERS':'RESEARCH_CASE',
    text:s.result.finding,claimType:'AGENT_INTERPRETATION_NOT_VERIFIED_FACT',question:s.question,
    sourceRefs:Array.isArray(s.result.sourceRefs)?s.result.sourceRefs:[],uncertainties:s.result.uncertainties||[],
    receiptId:s.receipt.receiptId,receiptHash:s.receipt.responseHash||null,at:events.findLast(e=>e.type==='MODEL_COMPLETED'&&e.details?.receiptId===s.receipt.receiptId)?.at||null,
    isSubstantive:s.kind==='CHALLENGE'&&s.result.finding.length>=35&&s.result.sourceRefs.length>0}));
  const engaged=new Set(steps.filter(s=>s.agent&&names.has(s.agent)).map(s=>s.agent));
  const recent=events.filter(e=>e.type==='MODEL_DISPATCH_INTENT_RECORDED'||e.type==='LOCAL_TOOL_DISPATCH').at(-1);
  let activeAgent=null;
  const running=steps.find(s=>s.status==='RUNNING'&&s.agent&&job.modelCalls?.some(c=>c.status==='DISPATCH_INTENT'&&c.id===s.attemptId));
  // A persisted RUNNING state is not enough: only recent source dispatch intent is displayed,
  // with the UI independently checking live Hermes reachability before showing green.
  if(running&&recent&&now()-Date.parse(recent.at)<=20000&&recent.details?.agent===running.agent&&job.status==='RUNNING')activeAgent=running.agent;
  const agents=[...engaged].map(name=>{const assigned=steps.filter(s=>s.agent===name);const pending=assigned.find(s=>s.status==='RUNNING'||s.status==='PENDING');
   const failure=assigned.some(s=>['BLOCKED','NEEDS_REVIEW'].includes(s.status));
   const status=failure?'RED':name===activeAgent?'ORANGE_PENDING_GATEWAY':pending?'ORANGE':assigned.some(s=>s.status==='COMPLETED')?'COMPLETED':'GRAY';
   return {name,status,assignment:pending?.question||assigned.at(-1)?.question||null,assignedBy:'V830_AUTHORISED_PLANNER',
    completed:assigned.filter(s=>s.status==='COMPLETED').length,
    latestReceipt:assigned.findLast(s=>verifiedReceipt(s.receipt))?.receipt?.receiptId||null};});
  const synth=messages.findLast(m=>m.kind==='SYNTHESIS');
  const substantial=messages.some(m=>m.kind==='CHALLENGE'&&m.isSubstantive);
  return {jobId:job.id,status:job.status,agents,messages,evidence,tasks,report:synth?{
   conclusion:synth.text,receiptId:synth.receiptId,limitations:synth.uncertainties,
   committeeEligible:false,decision:'NO_TRADE_UNLESS_INDEPENDENT_QUALIFICATION_AND_OWNER_AUTHORITY'}:null,
   activeAgent,collaboration:substantial?'EVIDENCED_AGENT_CHALLENGE':'NOT_EVIDENCED',
   realModelReceipts:messages.length,sourceJobCreatedAt:job.createdAt,sourceJobUpdatedAt:job.updatedAt,
   sourceFailure:job.error||null,sourceEvents:events.slice(-30).map(e=>({type:e.type,at:e.at,sourceEvent:e.ordinal}))};
 }
 function build(c){
  const source=c.jobId?findSource(c.jobId):null;const live=sourceSummary(source);
  return {...clone(c),status:source?.status||c.status,source:live,
   progress:{completed:live.tasks.filter(x=>x.status==='COMPLETED').length,total:live.tasks.length},
   deskRoster:roster.filter(x=>x.chatAvailable).map(r=>({...r,
    status:live.agents.find(x=>x.name===r.name)?.status||'GRAY',
    activity:live.agents.find(x=>x.name===r.name)||null}))};
 }
 function submit(input,{origin='OWNER',verifiedMeetingId=null}={}){
  verify();if(!['OWNER','MEETING'].includes(origin))throw Error('GD04_ORIGIN_INVALID');
  if(origin==='MEETING'){
   if(!verifiedMeetingId)throw Error('GD04_MEETING_RECORD_REQUIRED');
   if(!meetingService?.get||!meetingService.get(verifiedMeetingId))throw Error('GD04_ORIGINAL_MEETING_NOT_VERIFIED');
  }
  const p=validateObjective(input),key=digest([origin,verifiedMeetingId||null,p.title.toLowerCase(),p.objective.toLowerCase()]);
  const old=db.cases.find(x=>x.dedupe===key);if(old)return build(old);
  if(db.cases.length>=400)throw Error('GD04_CASE_CAPACITY_REVIEW_REQUIRED');
  const id='GD04-RC-'+crypto.randomUUID(),createdAt=new Date(now()).toISOString();
  const symbol=safe(input?.symbol,20).toUpperCase();
  const requestedAssignee=safe(input?.requestedAssignee,100);
  if(requestedAssignee&&(!AGENTS.has(requestedAssignee)||requestedAssignee==='Hale'))throw Error('GD04_ASSIGNEE_NOT_ELIGIBLE');
  const item={id,dedupe:key,origin,verifiedMeetingId,title:p.title,objective:p.objective,priority:p.priority,
   symbol:symbol||null,requestedAssignee:requestedAssignee||null,status:'INTAKE_REGISTERED',createdAt,updatedAt:createdAt,jobId:null,
   stage:'RESEARCH_INTAKE',blockedBecause:symbol&&!['BTC','ETH','SOL','DOGE'].includes(symbol)?'V830_ASSET_NOT_SUPPORTED':null};
  db.cases.push(item);persist('RESEARCH_INTAKE_ACCEPTED',id,{origin,title:p.title,tradeAuthorised:false});return build(item);
 }
 function connectToExisting(c,job){if(!job)throw Error('GD04_SOURCE_JOB_MISSING');
  if(c.jobId&&c.jobId!==job.id)throw Error('GD04_SOURCE_LINK_CONFLICT');
  if(c.jobId===job.id)return;
  c.jobId=job.id;c.updatedAt=new Date(now()).toISOString();c.stage='V830_RESEARCH';c.status=job.status;
  persist('EXISTING_V830_SOURCE_LINKED',c.id,{jobId:job.id,origin:job.origin,modelDispatchNotImplied:true});
 }
 function sync(){verify();const rows=autonomy.status().jobs||[];let linked=0;
  for(const item of rows){const job=findSource(item.id);if(!job)continue;
   let c=db.cases.find(x=>x.jobId===job.id);
   if(!c){
    const ref=String(job.sourceDigest||'').startsWith('GD04_CASE:')?String(job.sourceDigest).slice(10):null;
    if(ref)c=byId(ref);
    if(!c){const source=job.origin==='EVENT_DETECTOR'?'AUTONOMOUS_V830':'LEGACY_V830';
      const id='GD04-RC-'+crypto.randomUUID(),createdAt=job.createdAt||new Date(now()).toISOString();
      c={id,dedupe:'source:'+job.id,origin:source,verifiedMeetingId:null,title:safe(job.title,120)||job.symbol+' investigation',objective:safe(job.question,2000),
       priority:'NORMAL',symbol:job.symbol,status:job.status,createdAt,updatedAt:new Date(now()).toISOString(),jobId:null,stage:'V830_RESEARCH',blockedBecause:null};
      db.cases.push(c);persist('AUTHENTIC_EXISTING_JOB_DISCOVERED',id,{jobId:job.id,origin:source});
    }
    connectToExisting(c,job);linked++;
   }
  }
  return {linked,total:db.cases.length};
 }
 function proposeExistingCase(id){
  verify();const c=byId(id);if(!c)throw Error('GD04_CASE_NOT_FOUND');
  if(c.jobId)return build(c);
  if(!['BTC','ETH','SOL','DOGE'].includes(c.symbol))throw Error('GD04_BROAD_TOPIC_AWAITS_VERIFIED_DATA_AND_V830_TOOL_SCOPE');
  // Recovery-safe idempotency: a V830 job may be written before our case link.
  const prior=(autonomy.status().jobs||[]).map(j=>findSource(j.id)).find(j=>j?.sourceDigest==='GD04_CASE:'+id);
  const job=prior||autonomy.propose({title:c.title,question:c.objective,symbol:c.symbol,origin:'OWNER',sourceDigest:'GD04_CASE:'+id});
  connectToExisting(c,job);return build(c);
 }
 function committeePacket(id){const c=detail(id),e=c.source.evidence,m=c.source.messages,report=c.source.report;
  const jobId=c.jobId||null;
  const notices=oversight?.status?.().incidents?.filter(x=>x.relatedId===jobId).map(x=>({id:x.id,status:x.status,reasons:x.reasons}))||[];
  return {type:'GD04_RESEARCH_REPORT_READ_ONLY',caseId:c.id,sourceJobId:jobId,objective:c.objective,
   findings:m.filter(x=>x.kind==='AGENT'),challenges:m.filter(x=>x.kind==='CHALLENGE'),
   synthesis:report,evidence:e,oversightIncidents:notices,
   sourceIntegrity:e.length?'TOOL_RECEIPTS_RECORDED_NOT_INDEPENDENTLY_VERIFIED':'NO_SOURCE_TOOL_RECEIPTS',
   eligibleForCommitteeDecision:Boolean(report)&&e.length>0&&notices.length===0,
   existingInvestmentCommitteeCaseCreated:false,tradeAuthorised:false,decision:'NO_TRADE',
   handoff:'REVIEW_PACKET_ONLY; ORIGINAL COMMITTEE AND OWNER GATES UNCHANGED'};
 }
  function list(){sync();return db.cases.slice().reverse().map(c=>{const b=build(c);return {id:b.id,title:b.title,objective:b.objective,origin:b.origin,priority:b.priority,symbol:b.symbol,
  status:b.status,stage:b.stage,updatedAt:b.updatedAt,jobId:b.jobId,progress:b.progress,collaboration:b.source.collaboration,
  verifiedModelMessages:b.source.messages.length};});}
 function detail(id){sync();const c=byId(id);if(!c)throw Error('GD04_CASE_NOT_FOUND');return build(c);}
 function status(){const cases=list(),linked=cases.filter(c=>c.jobId),complete=linked.filter(c=>c.status==='COMPLETED');
  const collaborated=linked.filter(c=>c.collaboration==='EVIDENCED_AGENT_CHALLENGE');
  return {release:'JARVIS GD04 / DIRECTIVE 024',status:'DEVELOPMENT_CANDIDATE_PARTIAL',cases:cases.length,linkedV830Jobs:linked.length,
   completedLinkedJobs:complete.length,substantiveChallengeCases:collaborated.length,autonomousCases:cases.filter(c=>c.origin==='AUTONOMOUS_V830').length,
   autonomyCompletionRate:null,forecastCalibration:null,collaborativeVsIndependentDelta:null,
   accuracy:'NOT_EVALUATED',committeeIntegration:'READ_ONLY_REPORT_NOT_AUTHORISED_HANDOFF',
   market:market?.status?.()||{status:'UNCONFIGURED'},financialAuthority:'NONE',realTrading:'OFF',
   limitation:'General thematic execution requires new approved data/tools. Existing V830 paid mandates remain authoritative.'};}
 return {submit,proposeExistingCase,sync,list,detail,status,committeePacket,verify,file};
}
function attach(app,{service,catalog}={}){
 if(!service||!catalog)throw Error('GD04_SERVICES_REQUIRED');const {localOnly}=require('../hermesGatewayProbe');app.use('/api/v024',localOnly);
 const wrap=(f)=>async(req,res)=>{try{res.setHeader('Cache-Control','no-store');res.json(await f(req));}catch(e){res.status(409).json({status:'BLOCKED',error:safe(e.message,220)});}};
 app.get('/api/v024/status',wrap(()=>service.status()));
 app.get('/api/v024/cases',wrap(()=>({cases:service.list()})));
 app.get('/api/v024/cases/:id',wrap(req=>service.detail(req.params.id)));
 app.post('/api/v024/cases',wrap(req=>service.submit(req.body||{},{origin:'OWNER'})));
 app.post('/api/v024/meeting-referrals',wrap(req=>service.submit(req.body||{},{origin:'MEETING',verifiedMeetingId:req.body?.meetingId})));
 app.get('/api/v024/cases/:id/committee-packet',wrap(req=>service.committeePacket(req.params.id)));
 app.post('/api/v024/cases/:id/v830-proposal',wrap(req=>service.proposeExistingCase(req.params.id)));
 app.get('/api/v024/catalog/status',wrap(()=>catalog.status()));
 app.get('/api/v024/catalog/search',wrap(req=>catalog.search(req.query.q,{assetClass:req.query.assetClass||null})));
 return service;
}
module.exports={create,attach,validateObjective,FORMAT};
