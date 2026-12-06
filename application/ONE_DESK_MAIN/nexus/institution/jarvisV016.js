'use strict';
/** OD-DIRECTIVE-016 â€” JARVIS development director.
 * Genuine, durable project observations and a messenger/control plane over the
 * EXISTING Genesis Git/Hermes engineering tools. No model authority is inferred.
 * Browser-close independence requires the local Node process to remain running;
 * optional Windows Task Scheduler launcher is supplied separately.
 */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {write}=require('../persistJSON');
const {localOnly}=require('../hermesGatewayProbe');
const tools=require('./genesisToolsV900');
const FORMAT='one-desk-jarvis-016-1';
const clean=(x,n=1000)=>String(x??'').replace(/[\u0000-\u001f]/g,' ').trim().slice(0,n);
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const copy=x=>structuredClone(x);
const SIX_HOURS=6*3600000, DAY=24*3600000, WEEK=7*DAY;
const SOURCE_FILES=[
 'OD_GENESIS_015_IMPLEMENTATION_AND_ACCEPTANCE.md',
 'OD_GENESIS_015_ARCHITECTURE.md',
 'OD_GENESIS_015_SOURCE_AUDIT.md',
 'OD_EVOLUTION_014_SOURCE_AUDIT.md',
 'V840_IMPLEMENTATION_AND_ACCEPTANCE.md',
 'V820_ARCHITECTURE.md',
 'V800_IMPLEMENTATION_AND_ACCEPTANCE.md',
 'docs/LD_MASTER_001_FRAMEWORK_v1_2_REFERENCE.md',
 'V701_DIRECTIVES_ACCEPTANCE_AUDIT.md'
];
const DEFAULT_TESTS=['nexus/tests/genesisV900.test.js','nexus/tests/oneDeskUnifiedV840.test.js'];
function sydneyParts(date){const p=new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',weekday:'short',hourCycle:'h23'}).formatToParts(date);return Object.fromEntries(p.filter(v=>v.type!=='literal').map(v=>[v.type,v.value]));}
function create({root=path.resolve(__dirname,'../..'),directory,genesis,now=Date.now,autoTimer=false,intervalMs=1800000,tests=DEFAULT_TESTS,strategy=null,localConversation=require("./jarvisConversationGD10").create()}={}){
 if(!genesis||typeof genesis.status!=='function'||typeof genesis.observe!=='function')throw Error('JARVIS_GENESIS_REQUIRED');
 root=path.resolve(root);directory=directory||path.join(root,'nexus','data','jarvis-v016');
 const file=path.join(directory,'jarvis.json');
 fs.mkdirSync(directory,{recursive:true});
 const fresh=()=>({format:FORMAT,createdAt:new Date(now()).toISOString(),enabled:true,audit:null,issues:[],messages:[],events:[],releases:[],cycles:{health:null,planning:null,architecture:null,weekly:null},lastError:null});
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):fresh();
 if(db.format!==FORMAT||!Array.isArray(db.events)||!Array.isArray(db.issues)||!Array.isArray(db.messages)||!Array.isArray(db.releases))throw Error('JARVIS_PERSISTENCE_FORMAT_INVALID');
 let busy=false,stopped=false,timer=null;
 const stamp=()=>new Date(now()).toISOString();
 function store(event,detail={}){
  const prev=db.events.at(-1)?.hash||'JARVIS';
  const e={id:crypto.randomUUID(),at:stamp(),event,detail:copy(detail),prev};e.hash=hash(JSON.stringify(e));
  db.events.push(e);if(db.events.length>1500)db.events=db.events.slice(-1300);
  write(file,db);return e;
 }
 if(!fs.existsSync(file))store('JARVIS_INITIALISED',{paidModels:false,automaticProductionDeployment:false});
 else store('JARVIS_PROCESS_RESTARTED',{incompleteTasksDoNotAutoResumePaidCalls:true});
 const issueById=id=>db.issues.find(i=>i.id===id);
 function addIssue({title,description,evidence=[],priority=50,allowedPaths=[],source='JARVIS_AUDIT',risk='REVIEW_REQUIRED'}={}){
  title=clean(title,180);description=clean(description,1600);
  if(!title||!description||!Array.isArray(evidence)||!Array.isArray(allowedPaths))throw Error('JARVIS_ISSUE_INVALID');
  if(allowedPaths.length>10||allowedPaths.some(p=>typeof p!=='string'||!/^nexus\/(?:public|institution)\/[a-zA-Z0-9_.-]+\.(?:js|css|html)$/.test(p)))throw Error('JARVIS_CODE_SCOPE_INVALID');
  const fingerprint=hash([title,source].join('|')).slice(0,14);
  const previous=db.issues.find(i=>i.fingerprint===fingerprint&&i.status!=='REJECTED');if(previous)return copy(previous);
  const issue={id:'JD-'+crypto.randomBytes(4).toString('hex').toUpperCase(),fingerprint,title,description,priority:Math.max(0,Math.min(100,Number(priority)||50)),evidence:evidence.slice(0,12).map(x=>clean(x,200)),allowedPaths:copy(allowedPaths),source,risk,status:'PROPOSED',createdAt:stamp(),updatedAt:stamp(),genesisTaskId:null};
  db.issues.push(issue);store('ISSUE_RECORDED',{id:issue.id,source,title,evidence:issue.evidence});return copy(issue);
 }
 function historicalAudit(){
  const sources=SOURCE_FILES.map(rel=>{const full=path.join(root,rel);if(!fs.existsSync(full))return {path:rel,accessible:false};const buf=fs.readFileSync(full);return {path:rel,accessible:true,sha256:hash(buf),bytes:buf.length};});
  // Referenced directive numbers are not interchangeable with the complete original directives.
  const files=[];for(const dir of ['','.','docs']){const p=path.join(root,dir);if(!fs.existsSync(p))continue;for(const name of fs.readdirSync(p)){if(/directiv/i.test(name)&&/\.(md|txt)$/i.test(name)){const rel=path.relative(root,path.join(p,name)).replaceAll('\\','/');if(!files.includes(rel))files.push(rel);}}}
  const exact=[];for(let n=1;n<=15;n++){const re=new RegExp('(?:directive|od)[_-]?(?:0*'+n+')(?:[^0-9]|$)','i');const matches=files.filter(x=>re.test(path.basename(x)));exact.push({id:String(n).padStart(3,'0'),sourceFiles:matches,completeOriginalVerified:false,status:matches.length?'POSSIBLE_SOURCE_REVIEW_REQUIRED':'FULL_ORIGINAL_NOT_LOCATED'});}
  const versions=[4,5,6,7,8,9].map(n=>({major:n,evidence:fs.readdirSync(root).filter(f=>new RegExp('^(?:V|OD_).*'+n+'[0-9.]','i').test(f)).slice(0,18)}));
  db.audit={at:stamp(),sources,directives:exact,versions,repositoryHead:null,summary:'SOURCE INVENTORY ONLY. Historical release reports are evidence, NOT proof the complete original directives were recovered.'};
  try{db.audit.repositoryHead=tools.git(root,['rev-parse','HEAD']).stdout.trim();}catch{db.audit.repositoryHead=null;}
  store('HISTORICAL_SOURCE_INVENTORY',{found:sources.filter(s=>s.accessible).length,missingExactDirectives:exact.filter(x=>!x.completeOriginalVerified).map(x=>x.id),repository:!!db.audit.repositoryHead});
  return copy(db.audit);
 }
 function seedEvidenceBacklog(){
  const e=['OD_GENESIS_015_IMPLEMENTATION_AND_ACCEPTANCE.md','OD_GENESIS_015_ARCHITECTURE.md'];
  addIssue({title:'Verify a genuine OS-isolated engineering test runner',description:'v9 Git worktrees isolate source changes, not execution privileges. Unattended execution of model-modified JavaScript must remain blocked until an independently validated OS sandbox exists.',priority:98,evidence:e,risk:'SECURITY_GATE'});
  addIssue({title:'Complete authentic Windows/Hermes engineering acceptance',description:'v9 model-directed engineering passed controlled fixture tests, but an actual Hermes tool cycle and Windows process recovery have not been verified.',priority:94,evidence:e,risk:'EXTERNAL_ENVIRONMENT'});
  addIssue({title:'Measure autonomous code improvement on unseen application defects',description:'The version 9 acceptance record states that unfamiliar real-world repair, held-out learning and a broad autonomous release candidate are unverified.',priority:88,evidence:['OD_GENESIS_015_IMPLEMENTATION_AND_ACCEPTANCE.md'],risk:'EVALUATION'});
  addIssue({title:'Recover complete directive 001â€“015 originals',description:'The project contains historical references and implementation reports but does not establish that all fifteen standalone original directives are available in full.',priority:80,evidence:['OD_GENESIS_015_SOURCE_AUDIT.md'],risk:'HISTORY_GAP'});
  addIssue({title:'Build a verified staging-to-release integration gate',description:'Genesis produces independently tested candidate Git commits but v9 does not merge or deploy them. Add compatibility checks, owner-reviewed staging, signed package verification, release notes and rollback without automatic publication.',priority:86,evidence:['OD_GENESIS_015_ARCHITECTURE.md'],risk:'RELEASE_INTEGRATION'});
 }
 function scan({runTrustedTests=false}={}){
  if(busy)throw Error('JARVIS_SCAN_BUSY');busy=true;
  try{
   const g=genesis.status();const checks=[];
   checks.push({id:'genesis',status:g.base?'SOURCE_CONNECTED':'UNVERIFIED',detail:g.base?'Genesis source checkpoint available':'Genesis cannot verify a Git HEAD'});
   checks.push({id:'model',status:g.enabled?'BOUNDED_MANDATE_ACTIVE':'OWNER_MANDATE_REQUIRED',detail:'Any paid engineering dispatch uses Genesis standing mandate'});
   checks.push({id:'sandbox',status:g.osSandbox?'VERIFIED':'BLOCKED',detail:g.osSandbox?'OS isolation reported':'Git worktree alone is not OS isolation; test approval remains required'});
   let observation=null;
   if(runTrustedTests&&g.base){try{observation=genesis.observe({tests});checks.push({id:'regression',status:observation.result.exitCode===0?'PASS':'FAIL',detail:observation.result.outputHash});
    if(observation.result.exitCode!==0)addIssue({title:'Registered trusted regression tests failed',description:'Real, registered local test execution returned a failing exit code. Investigate actual failure before proposing any source changes.',priority:95,evidence:[observation.id,observation.result.outputHash],risk:'REGRESSION'});
   }catch(e){checks.push({id:'regression',status:'UNAVAILABLE',detail:clean(e.message,200)});}}
   db.cycles.health=stamp();store('HEALTH_CHECK_COMPLETED',{checks,observationId:observation?.id||null});
   return {at:db.cycles.health,checks,observation};
  }finally{busy=false;}
 }
 function plan(){
  const g=genesis.status();let queued=0;const eligible=db.issues.filter(x=>x.status==='APPROVED'&&!x.genesisTaskId&&x.allowedPaths.length&&x.risk==='LOW');
  if(g.enabled){for(const issue of eligible.slice(0,1)){
   try{const task=genesis.propose({objective:issue.title,problem:issue.description,evidenceRefs:issue.evidence,allowedPaths:issue.allowedPaths,tests,priority:issue.priority,origin:'OWNER'});
    genesis.approve(task.id,{approval:'APPROVE GENESIS DEVELOPMENT TASK'});issue.genesisTaskId=task.id;issue.status='DELEGATED';issue.updatedAt=stamp();queued++;
   }catch(e){db.lastError=clean(e.message,200);store('DELEGATION_FAILED',{issueId:issue.id,error:db.lastError});}
  }}
  db.cycles.planning=stamp();store('DEVELOPMENT_PLAN_REVIEWED',{eligible:eligible.length,queued,mandateActive:g.enabled});return {eligible:eligible.length,queued,mandateActive:g.enabled};
 }
 function releasePreview({scheduled=false}={}){
  const s=genesis.status(),ready=s.tasks.filter(t=>t.state==='REVIEW_READY'&&t.review?.candidateCommit&&!t.review.productionApplied);
  const captured=new Set(db.releases.flatMap(r=>r.tasks.map(t=>t.id)));
  const pending=ready.filter(t=>!captured.has(t.id));
  const view={id:'JR-'+stamp().slice(0,10),createdAt:stamp(),timezone:'Australia/Sydney',scheduled,stage:'REVIEW_CANDIDATE_ONLY',tasks:pending.map(t=>({id:t.id,objective:t.objective,commit:t.review.candidateCommit,testHash:t.review.independentTestHash,changedFiles:t.review.changedFiles})),approved:false,packaged:false,published:false};
  if(pending.length){db.releases.push(view);store('RELEASE_CANDIDATE_REGISTERED',{id:view.id,count:view.tasks.length,scheduled});}
  else store('RELEASE_CHECK_NO_VERIFIED_CHANGES',{scheduled});
  return copy(view);
 }
 function setIssue(id,decision){const i=issueById(id);if(!i)throw Error('JARVIS_ISSUE_NOT_FOUND');if(i.status!=='PROPOSED')throw Error('JARVIS_ISSUE_NOT_PENDING');
  if(!['APPROVED','REJECTED'].includes(decision))throw Error('JARVIS_BAD_DECISION');
  i.status=decision;i.updatedAt=stamp();store('OWNER_ISSUE_DECISION',{id,decision});return copy(i);
 }
 function toggle(enabled){db.enabled=!!enabled;store(enabled?'JARVIS_ROUTINE_RESUMED':'JARVIS_ROUTINE_PAUSED',{affectsGenesisMandate:false});return status();}
 function status(){const g=genesis.status();return {format:FORMAT,enabled:db.enabled,workerRunning:!stopped,workerMode:autoTimer?'IN_PROCESS_INTERVAL':'MANUAL_IN_PROCESS',lastError:db.lastError,cycles:copy(db.cycles),audit:db.audit?{at:db.audit.at,knownSources:db.audit.sources.filter(x=>x.accessible).length,completeDirectives:db.audit.directives.filter(x=>x.completeOriginalVerified).length,missingExactDirectives:db.audit.directives.filter(x=>!x.completeOriginalVerified).map(x=>x.id)}:null,
  issues:copy(db.issues.slice(-60)),messages:copy(db.messages.slice(-70)),releases:copy(db.releases.slice(-8)),strategic:strategy?strategy.status():null,genesis:{mandateActive:g.enabled,osSandbox:g.osSandbox,taskCount:g.tasks.length,reviewReady:g.tasks.filter(x=>x.state==='REVIEW_READY').length},
  limits:['No unapproved paid model calls','No automatic production deployment','No automated execution of model-edited JavaScript without separate consent','The local server must remain running to execute cycles']};}
 function recommendations(){const items=db.issues.filter(x=>x.status==='PROPOSED').sort((a,b)=>b.priority-a.priority).slice(0,3);
  return items.length?items.map((i,n)=>(n+1)+'. '+i.title+' â€” '+i.description+' (source: '+i.source+', ticket '+i.id+')').join('\n'):'No open proposals are recorded. Use Run trusted tests to collect a fresh observation.';}
 function send(text){text=clean(text,1600);if(!text)throw Error('JARVIS_EMPTY_MESSAGE');const lower=text.toLowerCase();
  const user={id:crypto.randomUUID(),role:'OWNER',text,at:stamp()};db.messages.push(user);store('OWNER_MESSAGE_RECEIVED',{id:user.id,hash:hash(text)});
  let answer;
  try{
   const issueDecision=lower.match(/\b(approve|reject)\s+(?:issue\s+)?(jd-[a-f0-9]{8})\b/i);
   if(issueDecision){const d=issueDecision[1]==='approve'?'APPROVED':'REJECTED';const item=setIssue(issueDecision[2].toUpperCase(),d);answer=`${item.id} ${d.toLowerCase()}. ${d==='APPROVED'?'It is eligible for delegation when a suitable bounded Genesis mandate and exact source paths are available.':'No work will be delegated for this issue.'}`;}
   else if(/\b(pause|stop autonomous|stop background)\b/.test(lower)){toggle(false);answer='My routine observation and planning scheduler is paused. The separate Genesis authorization is unchanged; its own controls must be used to pause paid development.';}
   else if(/\b(resume|restart monitoring)\b/.test(lower)){toggle(true);answer='Read-only monitoring and backlog planning resumed. Paid model calls and executable code changes remain subject to Genesis permissions.';}
   else if(/\b(prepare|release|package)\b/.test(lower)&&/\brelease\b/.test(lower)){const r=releasePreview();answer=r.tasks.length?`Release ${r.id} prepared as a review-only manifest with ${r.tasks.length} verified Genesis candidate(s). No production merge, ZIP, or publication occurred.`:'No new verified Genesis candidates are ready to package. I have not created an empty release.';}
   else if(/\b(audit|history|directive 00|directives)\b/.test(lower)){const a=historicalAudit();answer=`Source inventory complete: ${a.sources.filter(s=>s.accessible).length} reference documents accessible; ${a.directives.filter(x=>x.completeOriginalVerified).length}/15 original directives verified in full. Historical reports are not substitutes for missing originals. Git checkpoint: ${a.repositoryHead||'UNAVAILABLE'}.`;}
   else if(/\b(scan|check|health|test)\b/.test(lower)){const r=scan({runTrustedTests:/\b(test|regression)\b/.test(lower)});answer=`Observed ${r.checks.length} real system checks. ${r.checks.map(c=>c.id+': '+c.status).join(' Â· ')}. No model dispatch or trading activity.`;}
   else if(/\b(status|progress|happening|doing|completed|this week)\b/.test(lower)){const s=status();answer=`Jarvis worker: ${s.workerRunning?'running in local process':'stopped'}; routine scheduler ${s.enabled?'enabled':'paused'}. Genesis mandate ${s.genesis.mandateActive?'active':'inactive'}. Issues: ${s.issues.length}; verified candidates: ${s.genesis.reviewReady}. Last planning: ${s.cycles.planning||'not run'}. Windows/Hermes acceptance is still unverified.`;}
   else if(/improv|recommend|weakness|priorit|roadmap|next/.test(lower)){answer=recommendations();}
   else if(/\b(work on|start implementing|develop|fix|investigate|build)\b/.test(lower)){
    const i=addIssue({title:text.slice(0,160),description:'Owner-requested development objective. Inspect original code and record evidence before editing; do not claim work completed based only on this conversation.',priority:75,source:'OWNER_MESSENGER',evidence:[`messenger:${user.id}`],risk:'REVIEW_REQUIRED'});
    answer=`Created tracked request ${i.id}. No source was modified by this message. I will inspect and prioritize it; exact file scope and a bounded engineering mandate are required before Genesis can execute changes.`;
   }
   else {answer='What part of ONE DESK would you like to improve? My current recommendations from the local monitor are:\n'+recommendations();}

  }catch(error){answer='The request was not completed: '+clean(error.message,180);db.lastError=clean(error.message,180);}
  const response={id:crypto.randomUUID(),role:'JARVIS',text:answer,at:stamp(),verifiedAgentExecution:false};db.messages.push(response);
  if(db.messages.length>300)db.messages=db.messages.slice(-280);
  store('JARVIS_MESSAGE_RECORDED',{ownerId:user.id,responseId:response.id});return {message:copy(response),status:status()};
 }
 const currentLocal=new Set();
 async function localChat({text,model,requestId}={},worldObservation=null){
  text=clean(text,1600);if(!text)throw Error('Enter a question for JARVIS.');
  if(typeof requestId!=='string'||!/^[a-f0-9-]{36}$/i.test(requestId))throw Error('Missing chat request ID.');
  const existing=db.messages.find(m=>m.requestId===requestId&&m.role==='JARVIS');
  if(existing){if(existing.questionHash!==hash(text)||existing.actualModel!==model)throw Error('Request ID conflict.');return {message:copy(existing),status:status()};}
  if(currentLocal.size)throw Error('A local JARVIS reply is in progress. Wait for it to finish.');
  currentLocal.add(requestId);
  try{
   const snapshot=status();
   const context={observedAt:stamp(),...(worldObservation?{livingWorld:worldObservation}:{}),workerRunning:snapshot.workerRunning,monitoringEnabled:snapshot.enabled,lastHealth:snapshot.cycles.health||null,verifiedCandidates:snapshot.genesis.reviewReady,
    openIssues:snapshot.issues.filter(i=>i.status==='PROPOSED').sort((a,b)=>b.priority-a.priority).slice(0,5).map(({id,title,description,source})=>({id,title,description:description.slice(0,400),source}))};
   const answer=await localConversation.chat({model,history:snapshot.messages,text,context});
   const user={id:crypto.randomUUID(),role:'OWNER',text,at:stamp(),requestId};
   const response={id:crypto.randomUUID(),role:'JARVIS',text:answer.text,at:stamp(),requestId,questionHash:hash(text),verifiedAgentExecution:true,provider:'Local Ollama',actualModel:answer.model,usage:answer.usage,...(worldObservation?{worldObservation:{actor:worldObservation.actor,at:worldObservation.timestamp,state:worldObservation.worldStateHash}}:{})};
   db.messages.push(user,response);if(db.messages.length>300)db.messages=db.messages.slice(-280);
   store('LOCAL_CHAT_RECORDED',{requestId,model,questionHash:response.questionHash,responseId:response.id});
   return {message:copy(response),status:status()};
  }finally{currentLocal.delete(requestId);}
 }
 async function ask(text){
  text=clean(text,1600);if(!text)throw Error('JARVIS_EMPTY_MESSAGE');
  if(!strategy)throw Error('JARVIS_STRATEGIC_ENGINE_NOT_CONNECTED');
  const answer=await strategy.chat(text); // model mandate/billing enforced by strategic service
  const user={id:crypto.randomUUID(),role:'OWNER',text,at:stamp()};
  const response={id:crypto.randomUUID(),role:'JARVIS',text:answer.text,at:stamp(),verifiedAgentExecution:true,modelReceipt:answer.receiptId,actualModel:answer.actualModel};
  db.messages.push(user,response);if(db.messages.length>300)db.messages=db.messages.slice(-280);
  store('AUTHENTIC_MODEL_CHAT_RECORDED',{questionHash:hash(text),receiptId:answer.receiptId,responseId:response.id});
  return {message:copy(response),status:status()};
 }
 function cycle(){if(!db.enabled||stopped)return {state:'PAUSED'};
  const t=now(),due=(field,ms)=>!db.cycles[field]||Date.parse(db.cycles[field])+ms<=t;
  const done=[];
  try{
   if(due('health',1800000)){scan({runTrustedTests:false});done.push('health');}
   if(due('planning',SIX_HOURS)){scan({runTrustedTests:true});plan();done.push('planning');}
   if(due('architecture',DAY)){historicalAudit();seedEvidenceBacklog();db.cycles.architecture=stamp();store('DAILY_ARCHITECTURE_REVIEW',{sourceBased:true});done.push('architecture');}
   const sy=sydneyParts(new Date(t)),key=`${sy.year}-${sy.month}-${sy.day}`;
   if(sy.weekday==='Fri'&&Number(sy.hour)>=17&&db.cycles.weekly!==key){releasePreview({scheduled:true});db.cycles.weekly=key;store('WEEKLY_RELEASE_CHECKED',{localDate:key,atSydney:'Friday 17:00 or next available tick'});done.push('weekly');}
  }catch(e){db.lastError=clean(e.message,220);store('AUTONOMOUS_CYCLE_FAILED',{error:db.lastError});return {state:'FAILED',error:db.lastError,done};}
  return {state:'COMPLETE',done};
 }
 // First boot: local evidence inventory only; no paid requests or executable model code.
 if(!db.audit){historicalAudit();seedEvidenceBacklog();}
 if(autoTimer){timer=setInterval(()=>{try{cycle();}catch(e){db.lastError=clean(e.message,220);store('TIMER_FAILURE',{error:db.lastError});}},Math.max(30000,intervalMs));timer.unref?.();}
 function stop(){stopped=true;if(timer)clearInterval(timer);}
 return {status,send,ask,localChat,listLocalModels:localConversation.list,scan,cycle,plan,releasePreview,historicalAudit,addIssue,setIssue,toggle,stop,file};
}
function attach(app,{service}={}){
 if(!service)throw Error('JARVIS_SERVICE_REQUIRED');app.use('/api/jarvis',localOnly);
 const respond=fn=>async(req,res)=>{try{res.set('Cache-Control','no-store');res.json(await fn(req));}catch(error){res.status(409).json({error:clean(error.message,220)});}};
 app.get('/api/jarvis/status',respond(()=>service.status()));
 app.post('/api/jarvis/message',respond(req=>service.send(req.body?.text)));
 app.get('/api/jarvis/local-models',respond(async()=>({models:await service.listLocalModels()})));
 app.post('/api/jarvis/local-chat',respond(req=>service.localChat(req.body)));
 app.post('/api/jarvis/ask',respond(req=>service.ask(req.body?.text)));
 app.post('/api/jarvis/scan',respond(req=>service.scan({runTrustedTests:req.body?.runTrustedTests===true})));
 app.post('/api/jarvis/audit',respond(()=>service.historicalAudit()));
 app.post('/api/jarvis/plan',respond(()=>service.plan()));
 app.post('/api/jarvis/cycle',respond(()=>service.cycle()));
 app.post('/api/jarvis/issue/:id/approve',respond(req=>service.setIssue(req.params.id,'APPROVED')));
 app.post('/api/jarvis/issue/:id/reject',respond(req=>service.setIssue(req.params.id,'REJECTED')));
 app.post('/api/jarvis/release/prepare',respond(()=>service.releasePreview()));
 app.post('/api/jarvis/pause',respond(()=>service.toggle(false)));
 app.post('/api/jarvis/resume',respond(()=>service.toggle(true)));
 return service;
}
module.exports={create,attach,sydneyParts,FORMAT};
