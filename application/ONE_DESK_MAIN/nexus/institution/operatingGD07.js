'use strict';
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs'),path=require('node:path');
const {createHash,randomBytes,randomUUID}=require('node:crypto');
const {document:registry}=require('./contextBuilder');
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const eligible=new Set(registry.agents.filter(a=>a.allow_shared_research_context&&a.allow_standard_hermes_profile&&a.agent_id!=='chairman').map(a=>a.agent_id));
const actions=['propose','queue','assign','start','block','resume','submit','review','requestDecision','decide','complete','cancel','reopen'];
const delegated={lead:['start','block','resume','submit'],reviewer:['review'],read:[]};
function check(ok,message){if(!ok)throw Error(message);}
function str(x,name){check(typeof x==='string'&&x.trim().length&&x.length<=4000,'Required: '+name);return x.trim();}
function iso(x,name){check(typeof x==='string'&&Number.isFinite(Date.parse(x)),'Invalid '+name);return new Date(x).toISOString();}
function ident(x){check(eligible.has(x),'Ineligible institutional identity');return x;}
function submission(body,actor){
 const s={author:actor};
 for(const k of ['findings','assumptions','opposing','falsifier','confidence','limitations','nextAction'])s[k]=str(body[k],k);
 check(Array.isArray(body.evidence)&&body.evidence.length<=24,'Add evidence or a failed retrieval record');
 s.evidence=body.evidence.map(e=>{
  const url=new URL(str(e.url,'public source URL'));check(url.protocol==='https:'&&!url.username&&!url.password,'Public HTTPS reference required');
  check(['primary','secondary','discovery','other'].includes(e.type)&&['observed','unavailable','conflicting'].includes(e.status),'Invalid source classification');
  const retrievedAt=e.status==='unavailable'?null:iso(e.retrievedAt,'observation time');
  if(retrievedAt)check(Date.parse(retrievedAt)<=Date.now()+60000,'Future observation');
  const maxAgeHours=Number(e.maxAgeHours);check(Number.isFinite(maxAgeHours)&&maxAgeHours>0&&maxAgeHours<=87600,'Specify evidence freshness in hours');
  return {id:'E-'+hash([url.href,retrievedAt,e.passage]).slice(0,20),url:url.href,publisher:str(e.publisher,'publisher'),published:e.published?iso(e.published,'publication date'):null,eventDate:e.eventDate?iso(e.eventDate,'event date'):null,retrievedAt,passage:str(e.passage,'passage or failure'),claim:str(e.claim,'linked claim'),type:e.type,status:e.status,maxAgeHours,verification:'Contributor reported; independently checked only in review'};
 });
 s.quantitative=body.quantitative===true;s.reproduction=s.quantitative?str(body.reproduction,'dataset version, code, parameters and validation output'):null;
 return s;
}
const coverage=(s,now)=>!s?'missing':s.evidence.some(e=>e.status!=='observed'||e.type==='discovery'||now-Date.parse(e.retrievedAt)>e.maxAgeHours*3600000)?'unverified':'observed';
function create({file,clock=Date.now}){
 fs.mkdirSync(path.dirname(file),{recursive:true});const db=new DatabaseSync(file);
 db.exec('PRAGMA busy_timeout=4000; CREATE TABLE IF NOT EXISTS operating_events(seq INTEGER PRIMARY KEY,id TEXT,v INTEGER,actor TEXT,action TEXT,at TEXT,payload TEXT,prev TEXT,digest TEXT,request TEXT UNIQUE,input TEXT,UNIQUE(id,v)); CREATE TABLE IF NOT EXISTS operating_keys(digest TEXT PRIMARY KEY,id TEXT,seat TEXT,scope TEXT,version INTEGER)');
 const all=()=>db.prepare('SELECT * FROM operating_events ORDER BY seq').all();
 function load(){
  let prev='GENESIS';const map=new Map();
  for(const e of all()){
   check(e.prev===prev&&e.digest===hash([prev,e.id,e.v,e.actor,e.action,e.at,e.payload,e.request,e.input]),'Operating audit integrity failure');prev=e.digest;
   map.set(e.id,JSON.parse(e.payload));
  }return map;
 }
 function auth(token){
  const key=db.prepare('SELECT * FROM operating_keys WHERE digest=?').get(hash(token||''));
  const grant=key&&load().get(key.id);check(grant?.state==='effective'&&grant.version===key.version&&eligible.has(key.seat),'Permission denied');
  return {name:key.seat,scope:key.scope,task:grant.task,grant:key.id};
 }
 function allowed(a,op,id){
  if(a.name==='Owner'&&!a.grant)return true;
  return delegated[a.scope]?.includes(op)&&a.task===id;
 }
 function apply(a,input,observation=null){
  const {action,id,version,request}=input;str(id,'record ID');str(request,'request ID');check(id.length<=128&&request.length<=128,'ID too long');
  db.exec('BEGIN IMMEDIATE');
  try{
   check(id!=='policy'||action==='policy','Reserved record ID');
   const m=load(),before=m.get(id),owner=a.name==='Owner'&&!a.grant;
   if(a.grant){const grant=m.get(a.grant);check(grant?.state==='effective'&&grant.seat===a.name&&grant.scope===a.scope&&grant.task===a.task,'Permission denied');}
   check(owner||allowed(a,action,id),'Permission denied');
   const signature=hash([a.name,a.grant||null,input]);
   const prior=db.prepare('SELECT input,payload FROM operating_events WHERE request=?').get(request);
   if(prior){check(prior.input===signature,'Request ID conflict');db.exec('COMMIT');return {record:JSON.parse(prior.payload),replayed:true};}
   check((before?.version||0)===version,'Stale record version');
   const now=clock(),at=new Date(now).toISOString(),b=input.body||{};
   const r=before?structuredClone(before):{id,created:at};
   let token;
   const state=(...valid)=>check(valid.includes(r.state),'Invalid transition from '+r.state);
   if(action==='policy'){
    check(owner&&(!before||before.kind==='policy')&&id==='policy'&&Number.isInteger(b.limit)&&b.limit>0&&b.limit<=30,'Invalid policy');
    Object.assign(r,{kind:'policy',limit:b.limit,active:b.active===true,overdueHours:Number(b.overdueHours??0)});
    check(Number.isFinite(r.overdueHours)&&r.overdueHours>=0&&r.overdueHours<=720,'Invalid escalation threshold');
   }else if(action==='grant'){
    check(owner&&!before&&Object.hasOwn(delegated,b.scope),'Invalid delegation');
    const seat=ident(b.seat);check(b.scope==='read'?seat==='dimon':m.get(b.task)?.kind==='task','Task-scoped delegation required');
    Object.assign(r,{kind:'grant',state:'proposed',seat,scope:b.scope,task:b.scope==='read'?'dashboard':b.task});
   }else if(action==='authorize'||action==='revoke'){
    check(owner&&r.kind==='grant','Owner grant required');state(action==='authorize'?'proposed':'effective');
    r.state=action==='authorize'?'effective':'revoked';r.approver=a.name;r.approvedAt=at;r.policyVersion=m.get('policy')?.version||null;
    if(action==='authorize'){token=randomBytes(32).toString('hex');db.prepare('INSERT INTO operating_keys VALUES(?,?,?,?,?)').run(hash(token),id,r.seat,r.scope,version+1);}
    else db.prepare('DELETE FROM operating_keys WHERE id=?').run(id);
   }else if(action==='priority'){
    check(owner&&!before,'Owner proposal required');Object.assign(r,{kind:'priority',state:'proposed',title:str(b.title,'priority title')});
   }else if(action==='activate'||action==='retire'){
    check(owner&&r.kind==='priority','Priority required');state(action==='activate'?'proposed':'active');
    if(action==='activate'){const p=m.get('policy');check(p?.active,'Owner must activate the WIP policy');
     if([...m.values()].filter(x=>x.kind==='priority'&&x.state==='active').length>=p.limit)r.exception={reason:str(b.exception,'Owner exception rationale'),approver:a.name,policyVersion:p.version,at};
    }else check(![...m.values()].some(x=>x.kind==='task'&&x.priority===id&&!['completed','cancelled'].includes(x.state)),'Resolve active tasks first');
    r.state=action==='activate'?'active':'retired';
   }else{
    check(actions.includes(action)||action==='capture','Unknown action');
    if(action==='propose'){
     check(!before&&m.get(b.priority)?.kind==='priority','Select an existing priority');
     Object.assign(r,{kind:'task',state:'proposed',title:str(b.title,'title'),question:str(b.question,'question'),decisionQuestion:str(b.decisionQuestion,'decision informed'),priority:b.priority,lead:ident(b.lead),reviewer:b.reviewer?ident(b.reviewer):null,contributors:(b.contributors||[]).map(ident),deliverable:str(b.deliverable,'deliverable'),criteria:str(b.criteria,'acceptance criteria'),due:b.due?iso(b.due,'due date'):null,dependencies:b.dependencies||[],blocker:null,reopened:0});
     check(Array.isArray(r.dependencies)&&r.dependencies.every(d=>m.get(d)?.kind==='task'),'Unknown dependency');
    }else{
     check(r.kind==='task','Task required');
     if(action==='capture'){
      state('in progress','changes requested','ready for review','reviewed','awaiting decision');
      check(owner&&observation,'Authorised source service required');r.sources={...(r.sources||{}),[b.source]:observation};
      if(r.submission){r.review=null;r.decision=null;r.state='changes requested';}
     }
     if(action==='assign'){check(owner,'Owner required');state('proposed','queued','in progress','blocked','changes requested');r.lead=ident(b.lead);r.reviewer=b.reviewer?ident(b.reviewer):null;}
     if(action==='queue'){state('proposed');check(m.get(r.priority)?.state==='active','Priority inactive');r.state='queued';}
     if(action==='start'){state('queued');check(owner||r.lead===a.name,'Assigned lead required');r.state='in progress';}
     if(action==='block'){state('in progress','changes requested');check(owner||r.lead===a.name,'Assigned lead required');r.blocker=str(b.reason,'blocker');r.state='blocked';}
     if(action==='resume'){state('blocked');check(owner||r.lead===a.name,'Assigned lead required');r.blocker=null;r.state='in progress';}
     if(action==='submit'){state('in progress','changes requested','ready for review','reviewed','awaiting decision');check(a.name===r.lead&&a.scope==='lead','Authenticated assigned lead required');r.submission={...submission(b,a.name),version:version+1,question:r.question};for(const [key,source] of Object.entries(r.sources||{})){
      if(!b.sourceKeys?.includes(key))continue;
      r.submission.evidence.push({...source,id:key,claim:str(b.sourceClaim,'source-linked claim'),type:'primary',maxAgeHours:24});
     }
     check(r.submission.evidence.length>0,'At least one source observation is required');
     if(r.sources&&Object.values(r.sources).some(x=>x.status==='unavailable'))r.submission.limitations+=' Required source retrieval failed.';
     r.submitted=at;r.review=null;r.decision=null;r.state='ready for review';}
     if(action==='review'){state('ready for review');check(a.name===r.reviewer&&a.scope==='reviewer'&&a.name!==r.submission.author&&!r.contributors.includes(a.name),'Independent assigned reviewer required');
      check(b.submissionVersion===r.submission.version,'Review is stale');check(['accepted','changes requested','rejected'].includes(b.outcome),'Invalid review outcome');
      const findings={};for(const key of ['support','assumptions','contrary','falsification','reproducibility','limitations','objections'])findings[key]=str(b[key],key);
      if(b.outcome==='accepted')check(coverage(r.submission,now)==='observed'&&Object.entries(r.sources||{}).every(([key,x])=>x.status==='observed'&&r.submission.evidence.some(e=>e.id===key)),'Evidence unverified or stale');
      r.review={outcome:b.outcome,reviewer:a.name,submissionVersion:b.submissionVersion,at,...findings};r.state=b.outcome==='accepted'?'reviewed':'changes requested';
     }
     if(action==='requestDecision'){state('reviewed');r.state='awaiting decision';r.awaitingSince=at;}
     if(action==='decide'){state('awaiting decision');check(owner&&['accept','reject','defer'].includes(b.outcome),'Owner decision required');r.decision={id:randomUUID(),task:id,submissionVersion:r.submission.version,question:r.decisionQuestion,options:str(b.options,'options'),support:str(b.support,'supporting evidence'),contrary:str(b.contrary,'contrary evidence'),recommendation:str(b.recommendation,'recommendation'),rationale:str(b.reason,'rationale'),dissent:str(b.dissent,'dissent'),trigger:str(b.trigger,'revisit trigger'),outcome:b.outcome,actor:a.name,approval:'Owner',at};}
     if(action==='complete'){state('awaiting decision');check(owner&&r.review?.outcome==='accepted'&&r.review.submissionVersion===r.submission.version&&r.decision?.submissionVersion===r.submission.version&&['accept','reject'].includes(r.decision.outcome),'Current review and final Owner disposition required');check(!r.blocker&&coverage(r.submission,now)==='observed'&&r.dependencies.every(d=>m.get(d)?.state==='completed'),'Unresolved dependency or evidence gap');r.disposition=str(b.reason,'objection disposition');r.completed=at;r.state='completed';}
     if(action==='cancel'){check(owner&&!['completed','cancelled'].includes(r.state),'Cannot cancel');r.blocker=str(b.reason,'cancellation reason');r.state='cancelled';}
     if(action==='reopen'){state('completed','cancelled');check(owner,'Owner required');r.reopenReason=str(b.reason,'reopening trigger');r.reopened++;r.review=null;r.decision=null;r.completed=null;r.blocker=null;r.state='in progress';}
    }
    check(!r.reviewer||r.lead!==r.reviewer&&!r.contributors.includes(r.reviewer),'Self-review prohibited');
   }
   r.version=version+1;r.updated=at;
   const prev=db.prepare('SELECT digest FROM operating_events ORDER BY seq DESC LIMIT 1').get()?.digest||'GENESIS',payload=JSON.stringify(r);
   db.prepare('INSERT INTO operating_events(id,v,actor,action,at,payload,prev,digest,request,input) VALUES(?,?,?,?,?,?,?,?,?,?)').run(id,r.version,a.name,action,at,payload,prev,hash([prev,id,r.version,a.name,action,at,payload,request,signature]),request,signature);
   db.exec('COMMIT');return {record:r,token};
  }catch(e){db.exec('ROLLBACK');throw e;}
 }
 function view(a,since=0){
  const m=load(),owner=a.name==='Owner'&&!a.grant;
  if(!owner){const g=m.get(a.grant);check(g?.state==='effective'&&g.seat===a.name&&g.task===a.task&&g.scope===a.scope,'Permission denied');}
  const wide=owner||a.scope==='read'&&a.name==='dimon',now=clock(),records=[...m.values()].filter(r=>owner||(r.kind!=='grant'&&(wide||r.id===a.task||r.id===m.get(a.task)?.priority)));
  const tasks=records.filter(r=>r.kind==='task'),policy=records.find(r=>r.kind==='policy'),priorities=records.filter(r=>r.kind==='priority'&&r.state==='active');
  const alerts=[];for(const t of tasks){
   t.coverage=coverage(t.submission,now);t.overdue=!!t.due&&Date.parse(t.due)+(policy?.overdueHours||0)*3600000<now&&!['completed','cancelled'].includes(t.state);
   t.reviewAgeHours=t.state==='ready for review'?(now-Date.parse(t.submitted))/3600000:null;t.decisionAgeHours=t.state==='awaiting decision'&&!t.decision?(now-Date.parse(t.awaitingSince))/3600000:null;
   if(['completed','cancelled'].includes(t.state))continue;
   if(Object.values(t.sources||{}).some(s=>s.status==='unavailable'))alerts.push({id:t.id,reason:'required source unavailable'});
   if(t.dependencies.some(id=>m.get(id)?.state!=='completed'))alerts.push({id:t.id,reason:'unresolved dependency'});
   for(const [flag,reason] of [[!t.lead,'missing lead'],[!t.reviewer,'missing reviewer'],[t.overdue,'overdue'],[!!t.blocker,'blocked'],[t.submission&&t.coverage!=='observed','evidence conflict, unavailable or stale'],[t.decisionAgeHours!==null||t.decision?.outcome==='defer','Owner decision pending']])if(flag)alerts.push({id:t.id,reason});
  }
  const ids=new Set(records.map(x=>x.id)),events=all().filter(x=>ids.has(x.id)).map(({seq,id,v,actor,action,at})=>({seq,id,version:v,actor,action,at}));
  return {access:owner?'owner':a.scope,status:records.length?'retrieved':'no records',refreshed:new Date(now).toISOString(),asOf:events.at(-1)?.at||null,checkpoint:events.at(-1)?.seq||0,changes:events.filter(e=>e.seq>since),records,alerts,
   metrics:{activePriorities:priorities.length,limit:policy?.limit||3,policy:policy?.active?'active':'not configured',conflict:!!policy?.active&&priorities.length>policy.limit,tasks:tasks.length,blocked:tasks.filter(t=>t.state==='blocked').length,overdue:tasks.filter(t=>t.overdue).length,reopened:tasks.filter(t=>t.reopened).length,missingLead:tasks.filter(t=>!t.lead).length,awaitingReview:tasks.filter(t=>t.reviewAgeHours!==null).length,evidenceGaps:tasks.filter(t=>t.coverage!=='observed').length}};
 }
 function history(actor,id){check(view(actor).records.some(r=>r.id===id),'Permission denied');return all().filter(e=>e.id===id).map(e=>({action:e.action,actor:e.actor,at:e.at,record:JSON.parse(e.payload)}));}
 return {apply,auth,view,history,close:()=>db.close()};
}
function attach(app,guard){
 let service;const store=()=>service||=create({file:path.join(__dirname,'../data/gd06/research.sqlite')});
 for(const owner of [true,false]){
  const route=owner?'/api/governance/gd07/operations':'/api/gd07/assigned';
  app.use(route,require('../hermesGatewayProbe').localOnly);
  async function serve(req,res,write){
   res.set('Cache-Control','no-store');
   try{check(guard.verify()?.healthy,'Governance integrity unavailable');const s=store();
    const actor=owner?{name:'Owner'}:s.auth((req.headers.authorization||'').replace(/^Bearer /,''));
    if(write && req.body?.action==='capture'){
     check(owner,'Permission denied');const {SOURCES,retrieve}=require('./primarySourcesV54');
     const key=req.body.body?.source;check(Object.hasOwn(SOURCES,key),'Unsupported source');
     const task=s.view(actor).records.find(x=>x.id===req.body.id);check(task?.kind==='task'&&task.version===req.body.version,'Stale task or unknown task');
     let obs;try{const p=await retrieve(key);obs={publisher:p.source.provider,url:p.source.url,retrievedAt:p.source.retrievedAt,passage:JSON.stringify(p.result).slice(0,4000),digest:p.resultSha256,status:'observed',published:null,eventDate:null,verification:'Provider-domain observation'};}
     catch(err){obs={publisher:SOURCES[key].provider,url:SOURCES[key].url,retrievedAt:null,attemptedAt:new Date().toISOString(),passage:err.message,status:'unavailable',published:null,eventDate:null,verification:'UNVERIFIED'};}
     return res.json(s.apply(actor,req.body,obs));
    }
    if(!write&&req.query.history)return res.json(s.history(actor,req.query.history));
    res.json(write?s.apply(actor,req.body):s.view(actor,Number(req.query.since)||0));
   }catch(e){res.status(/Permission denied|authenticated|Independent assigned/i.test(e.message)?403:409).json({error:e.message});}
  }
  app.get(route,(q,r)=>serve(q,r,false));app.post(route,(q,r)=>serve(q,r,true));
 }
}
module.exports={create,attach};
