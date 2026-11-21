'use strict';
/** Directive 019 — backup-anchored autonomous strategic -> Genesis development.
 * All code writes are confined to Genesis detached Git worktrees. No production merge.
 * Separate explicit owner mandates govern paid model calls and engineering.
 * Generated-code execution remains separately gated without an OS sandbox.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {write}=require('../persistJSON');
const {localOnly}=require('../hermesGatewayProbe');
const candidateStagingV020=require('./candidateStagingV020');
const FORMAT='one-desk-jarvis-autoloop-019-1';
const digest=x=>crypto.createHash('sha256').update(x).digest('hex');
const clone=x=>structuredClone(x);
const safe=(s,n=280)=>String(s||'').replace(/[\u0000-\u001f]/g,' ').slice(0,n);
const STABLE_BACKUP='ONE_DESK_DIRECTIVE_018_IMMUTABLE_BASELINE.zip';
const BACKUP_MANIFEST='BASELINE_V018_BACKUP_SHA256.json';
function create({root=path.resolve(__dirname,'../..'),directory,strategy,genesis,sandbox=null,now=Date.now,autoTimer=false,intervalMs=60000}={}){
 if(!strategy||typeof strategy.tick!=='function'||!genesis||typeof genesis.tick!=='function')throw Error('J019_STRATEGY_AND_GENESIS_REQUIRED');
 root=path.resolve(root);directory=directory||path.join(root,'nexus','data','jarvis-autoloop-v019');
 fs.mkdirSync(directory,{recursive:true});const file=path.join(directory,'loop.json');
 const blank=()=>({format:FORMAT,enabled:false,mandate:null,cyclesStarted:0,lastNewCycleAt:null,actions:0,events:[],lastTick:null,lastResult:null,lastError:null});
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):blank();
 const gd02Migration=!Array.isArray(db.stageFailures);
 db.stageFailures=db.stageFailures||[];
 const staging=sandbox?candidateStagingV020.create({root,sandbox}):null;
 if(db.format!==FORMAT||!Array.isArray(db.events))throw Error('J019_STATE_INVALID');
 let busy=false,stopped=false,timer=null;
 const stamp=()=>new Date(now()).toISOString();
 function save(event,detail={}){
  const last=db.events.at(-1)?.hash||'J019';
  const e={number:db.events.length+1,previous:last,at:stamp(),type:event,detail:clone(detail)};
  e.hash=digest(JSON.stringify(e));db.events.push(e);write(file,db);
 }
 function validate(){
  let prev='J019';for(const [i,e] of db.events.entries()){
   const {hash,...rest}=e;if(e.number!==i+1||e.previous!==prev||digest(JSON.stringify(rest))!==hash)throw Error('J019_EVENT_CHAIN_INVALID');prev=hash;
  }
  if(fs.existsSync(file)&&digest(fs.readFileSync(file))!==digest(JSON.stringify(db,null,2)+'\n')){
   // PersistJSON writes four-space JSON, so use structural equivalence rather than byte layout.
   const disk=JSON.parse(fs.readFileSync(file,'utf8'));
   if(digest(JSON.stringify(disk))!==digest(JSON.stringify(db)))throw Error('J019_CONCURRENT_STATE_MUTATION');
  }
  return true;
 }
 function backup(){
  const infoFile=path.join(root,BACKUP_MANIFEST),archive=path.join(path.dirname(root),STABLE_BACKUP);
  if(!fs.existsSync(infoFile)||!fs.existsSync(archive))return {verified:false,reason:'Directive 018 backup ZIP or SHA-256 manifest is missing',archive:STABLE_BACKUP};
  const m=JSON.parse(fs.readFileSync(infoFile,'utf8'));
  if(m.file!==STABLE_BACKUP||!/^([a-f0-9]{64})$/.test(m.sha256))throw Error('J019_BACKUP_MANIFEST_INVALID');
  const actual=digest(fs.readFileSync(archive));
  return {verified:actual===m.sha256,archive:STABLE_BACKUP,expectedSha256:m.sha256,actualSha256:actual,bytes:fs.statSync(archive).size,reason:actual!==m.sha256?'Directive 018 backup SHA-256 mismatch':null};
 }
 const active=()=>!!(db.enabled&&db.mandate&&Date.parse(db.mandate.expiresAt)>now());
 function status(){validate();const s=strategy.status(),g=genesis.status(),b=backup();
  const tasks=g.tasks.filter(t=>t.origin==='JARVIS_STRATEGY').slice(0,12);
  const pending=tasks.filter(t=>['TEST_APPROVAL_REQUIRED','VERIFY_PENDING','NEEDS_REVIEW','REVIEW_READY'].includes(t.state));
  return {format:FORMAT,enabled:active(),configured:db.enabled,workerRunning:!stopped,workerBusy:busy,mandate:clone(db.mandate),backup:b,strategicMandateActive:s.mandateActive,lowRiskCodingMandate:s.engineeringMandate?.enabled===true,genesisMandateActive:g.enabled,
   createdCycles:db.cyclesStarted,stepsExecuted:db.actions,lastTick:db.lastTick,lastResult:clone(db.lastResult),lastError:db.lastError,developmentTasks:tasks.map(t=>({id:t.id,objective:t.objective,state:t.state,changedFiles:t.changedFiles,review:t.review})),
   pendingOwnerReview:pending.map(t=>({id:t.id,state:t.state,changedFiles:t.changedFiles})),
   gd02:{sandbox:sandbox?sandbox.readiness():{ready:false,reason:'No isolated worker configured'},stageFailures:clone(db.stageFailures),stagedTasks:staging?tasks.filter(t=>t.state==='REVIEW_READY').map(t=>{try{return staging.status(t.id)}catch{return null}}).filter(Boolean):[]},
   safety:'Generated-JS tests require approved execution or independently preflighted pinned Docker isolation. No production editing or automatic merges.',
   onRestart:'Paid activity and autonomous loop pause until fresh owner authorisation.'};}
 function arm({enabled=false,approval,expiresAt,maxNewCycles=3}={}){
  validate();if(!enabled){db.enabled=false;save('OWNER_PAUSED_AUTONOMOUS_LOOP');return status();}
  if(approval!=='AUTHORISE JARVIS BACKED UP AUTONOMOUS DEVELOPMENT'||!Number.isInteger(maxNewCycles)||maxNewCycles<1||maxNewCycles>20||!(Date.parse(expiresAt)>now())||Date.parse(expiresAt)>now()+7*86400000)throw Error('J019_EXPLICIT_BOUNDED_LOOP_APPROVAL_REQUIRED');
  const b=backup();if(!b.verified)throw Error('J019_VERIFIED_DIRECTIVE_018_BACKUP_REQUIRED: '+b.reason);
  const s=strategy.status(),g=genesis.status();
  if(!s.mandateActive)throw Error('J019_ACTIVE_STRATEGIC_MODEL_MANDATE_REQUIRED');
  if(!s.engineeringMandate?.enabled)throw Error('J019_ACTIVE_LOW_RISK_CODING_MANDATE_REQUIRED');
  if(!g.enabled)throw Error('J019_ACTIVE_GENESIS_ENGINEERING_MANDATE_REQUIRED');
  if(db.mandate&&Date.parse(db.mandate.expiresAt)>now()&&maxNewCycles<db.cyclesStarted)throw Error('J019_BUDGET_BELOW_USED');
  const old=db.mandate&&Date.parse(db.mandate.expiresAt)>now()?db.cyclesStarted:0;
  db.cyclesStarted=old;db.mandate={expiresAt,maxNewCycles,authorisedAt:stamp(),onlyIsolatedWorktrees:true,noProductionMerge:true,noUnapprovedTestExecution:true};
  db.enabled=true;db.lastError=null;save('OWNER_ARMED_BOUNDED_AUTONOMOUS_DEVELOPMENT',{expiresAt,maxNewCycles,backupSha256:b.expectedSha256,existingCycles:old});return status();
 }
 /** One explicit owner approval activates three independently capped mandates.
  * No blanket/unlimited spending permission is created; all caps expire in 24h.
  */
 function armAll({approval,hours=24,strategicCalls=12,genesisModelCalls=12,genesisSteps=60,codingTasks=2,newCycles=2,allowBackend=false,backendApproval=null}={}){
  validate();
  if(approval!=='AUTHORISE COMPLETE BACKED UP JARVIS AUTO LOOP'||!Number.isInteger(hours)||hours<1||hours>24||
   !Number.isInteger(strategicCalls)||strategicCalls<3||strategicCalls>24||
   !Number.isInteger(genesisModelCalls)||genesisModelCalls<1||genesisModelCalls>30||
   !Number.isInteger(genesisSteps)||genesisSteps<10||genesisSteps>120||
   !Number.isInteger(codingTasks)||codingTasks<1||codingTasks>3||
   !Number.isInteger(newCycles)||newCycles<1||newCycles>3||
   (allowBackend&&backendApproval!=='AUTHORISE ISOLATED BACKEND CODE WRITING'))throw Error('J019_EXPLICIT_BOUNDED_COMPLETE_MANDATE_REQUIRED');
  if(!backup().verified)throw Error('J019_VERIFIED_DIRECTIVE_018_BACKUP_REQUIRED');
  const expiresAt=new Date(now()+hours*3600000).toISOString();
  try{
   // These are the pre-existing security boundaries and budget journals,
   // not a new privileged shortcut around them.
   strategy.mandate({enabled:true,approval:'AUTHORISE JARVIS STRATEGIC MODEL CALLS',expiresAt,maxCalls:strategicCalls,autoStrategic:true});
   strategy.engineeringMandate({enabled:true,approval:allowBackend?'AUTHORISE JARVIS ISOLATED BACKEND CODE WRITING':'AUTHORISE JARVIS LOW RISK CODING',expiresAt,maxTasks:codingTasks,allowBackend:!!allowBackend});
   genesis.mandate({enabled:true,approval:'AUTHORISE GENESIS ISOLATED ENGINEERING',expiresAt,maxSteps:genesisSteps,maxModelCalls:genesisModelCalls,autoObserve:false,allowedPrefixes:allowBackend?['nexus/public/','nexus/institution/']:['nexus/public/']});
   const result=arm({enabled:true,approval:'AUTHORISE JARVIS BACKED UP AUTONOMOUS DEVELOPMENT',expiresAt,maxNewCycles:newCycles});
   save('FULL_BOUNDED_AUTONOMOUS_MANDATES_CONFIGURED',{expiresAt,strategicCalls,genesisModelCalls,genesisSteps,codingTasks,newCycles,maximumCombinedModelCalls:strategicCalls+genesisModelCalls,allowBackend:!!allowBackend});
   return result;
  }catch(e){
   db.enabled=false;
   try{strategy.mandate({enabled:false});}catch{}
   try{strategy.engineeringMandate({enabled:false});}catch{}
   try{genesis.mandate({enabled:false});}catch{}
   save('MANDATE_CONFIGURATION_FAILED_AND_PAUSED',{reason:safe(e.message)});throw e;
  }
 }
 function pauseAll(){db.enabled=false;try{strategy.mandate({enabled:false});}catch{}try{strategy.engineeringMandate({enabled:false});}catch{}try{genesis.mandate({enabled:false});}catch{}save('OWNER_PAUSED_ALL_AUTONOMOUS_MODEL_AND_CODING_MANDATES');return status();}
 async function tick(){
  validate();if(stopped||busy)return {status:'STOPPED_OR_BUSY'};
  if(!active())return {status:'LOOP_PAUSED_EXPIRED_OR_CYCLE_CAP'};
  const s=strategy.status(),g=genesis.status();
  if(!s.mandateActive||!s.engineeringMandate?.enabled||!g.enabled){
   db.enabled=false;db.lastError='An independent owner mandate expired or was paused.';save('PAUSED_MISSING_MANDATE');return {status:'PAUSED_MISSING_MANDATE'};
  }
  busy=true;try{
   const before=s.cycles?.length||0;
   // The strategy service holds the source-backed model prompt pipeline. Each call
   // advances one genuine model response or queues a reviewed LOW-risk task.
   const continuing=(s.cycles||[]).some(c=>['RESEARCHING','MASTER_PROMPT_DRAFTED','INDEPENDENT_REVIEW','AWAITING_APPROVAL'].includes(c.phase));
   let strategic=db.cyclesStarted>=db.mandate.maxNewCycles&&!continuing?{status:'NEW_CYCLE_BUDGET_EXHAUSTED'}:await strategy.tick();
   if(strategic?.status==='NEW_CYCLE'){db.cyclesStarted++;db.lastNewCycleAt=stamp();}
   // The existing strategy service defaults to one new research cycle daily.
   // With a *separate finite auto-loop mandate*, allow another genuinely new
   // architectural question after 15 minutes, if there is no active discovery,
   // the review backlog is bounded, and the owner cycle cap is not exhausted.
   if(strategic?.status==='NO_NEW_STRATEGIC_CYCLE_DUE'&&db.cyclesStarted<db.mandate.maxNewCycles&&
      (!db.lastNewCycleAt||Date.parse(db.lastNewCycleAt)+15*60000<=now())){
    const reviewBacklog=(s.cycles||[]).filter(c=>['AWAITING_APPROVAL','NEEDS_REVIEW','MODEL_DISPATCH_UNKNOWN'].includes(c.phase)).length;
    if(reviewBacklog<2){
     const created=strategy.initCycle({objective:'Independently identify another strategically valuable, nonduplicative, source-evidenced architectural improvement. Compare existing recommendations and avoid repeating unresolved work.'});
     db.cyclesStarted++;db.lastNewCycleAt=stamp();strategic={status:'NEW_CYCLE',cycle:created};
    }
   }
   // Existing Genesis owns all file modifications and their audit trail.
   // It writes only to a detached worktree based on the backed-up code release.
   let engineering={status:'NO_CODING_JOB_DUE'};
   if(genesis.status().enabled)engineering=await genesis.tick();
   // GD02 adds NO scheduler or privileged shortcut. The pre-existing J019 tick
   // advances one independently sandbox-verified candidate stage per invocation.
   if(sandbox?.readiness().ready&&genesis.status().enabled){
    const tasks=genesis.status().tasks.filter(t=>t.origin==='JARVIS_STRATEGY'&&!db.stageFailures.includes(t.id));
    const pending=tasks.find(t=>t.state==='VERIFY_PENDING');
    const completed=tasks.find(t=>t.state==='REVIEW_READY'&&!staging.status(t.id));
    if(pending){
     const verified=genesis.verify(pending.id,{approval:'VERIFY ISOLATED RELEASE CANDIDATE'});
     engineering={status:verified.state==='REVIEW_READY'?'SANDBOX_VERIFIED':'VERIFICATION_REQUIRES_REVIEW',task:{id:pending.id}};
     save('GD02_INDEPENDENT_VERIFICATION',{taskId:pending.id,state:verified.state,review:verified.review});
    }else if(completed){
     try{const staged=staging.stage(genesis.detail(completed.id));
      engineering={status:staged.status,task:{id:completed.id}};
      save('GD02_STAGING_CANDIDATE',{taskId:completed.id,status:staged.status,recordDigest:staged.record?.digest||null,productionApplied:false});
     }catch(e){db.stageFailures.push(completed.id);
      save('GD02_STAGING_BLOCKED_NEEDS_REVIEW',{taskId:completed.id,reason:safe(e.message)});
      engineering={status:'STAGING_BLOCKED_NEEDS_REVIEW',task:{id:completed.id}};}
    }
   }
   db.actions++;db.lastTick=stamp();db.lastError=null;
   db.lastResult={strategicStatus:safe(strategic?.status),cycleId:strategorieId(strategic),engineeringStatus:safe(engineering?.status),engineeringTaskId:engineering?.task?.id||null,at:stamp()};
   save('AUTONOMOUS_CYCLE_STEP',{...db.lastResult,baselineBackupVerified:true,newCycleCounter:db.cyclesStarted});
   // A candidate is NEVER merged or verified by this loop. Verification of
   // AI-modified JS remains a separate manual permission until OS isolation.
   return clone(db.lastResult);
  }catch(e){db.lastError=safe(e.message);db.lastTick=stamp();save('AUTONOMOUS_CYCLE_BLOCKED',{error:db.lastError});return {status:'BLOCKED',error:db.lastError};}
  finally{busy=false;}
 }
 function strategorieId(s){return s?.cycleId||s?.cycle?.id||null;}
 // Legacy v019 journal migration is recorded; do not silently change persisted shape.
 if(gd02Migration&&fs.existsSync(file))save('GD02_STAGE_REGISTRY_INITIALISED');
 // PAID MANDATES MUST NOT SURVIVE A RESTART, even if the OS relaunches Jarvis.
 if(db.enabled){db.enabled=false;save('RESTART_PAUSED_REQUIRES_OWNER_REARM');}
 else if(!fs.existsSync(file))save('INITIALISED_PAUSED');
 if(autoTimer){timer=setInterval(()=>{void tick();},Math.max(30000,intervalMs));timer.unref?.();}
 function stop(){stopped=true;if(timer)clearInterval(timer);}
 return {arm,armAll,pauseAll,tick,status,backup,validate,stop,file};
}
function attach(app,{service}={}){
 if(!service)throw Error('J019_SERVICE_REQUIRED');app.use('/api/jarvis-autoloop',localOnly);
 const run=fn=>async(req,res)=>{try{res.set('Cache-Control','no-store');res.json(await fn(req));}catch(e){res.status(409).json({error:safe(e.message)})}};
 app.get('/api/jarvis-autoloop/status',run(()=>service.status()));
 app.post('/api/jarvis-autoloop/arm',run(req=>service.arm(req.body||{})));
 app.post('/api/jarvis-autoloop/arm-all',run(req=>{const result=service.armAll(req.body||{});setImmediate(()=>{void service.tick();});return result;}));
 app.post('/api/jarvis-autoloop/pause-all',run(()=>service.pauseAll()));
 app.post('/api/jarvis-autoloop/tick',run(()=>service.tick()));
 return service;
}
module.exports={create,attach,FORMAT,STABLE_BACKUP,BACKUP_MANIFEST};
