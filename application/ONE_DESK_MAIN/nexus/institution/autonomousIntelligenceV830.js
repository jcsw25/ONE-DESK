'use strict';
/** ONE DESK v8.3 — bounded autonomous research, NOT autonomous trading.
 * Actual Hermes completions (or explicitly injected test adapters), no simulated agents.
 * Durable dispatch intent BEFORE every potentially paid request. Unknown outcomes
 * never replay after restart; financial/paper services are read-only here.
 */
const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');
const {write}=require('../persistJSON');const {roster,getAgent}=require('./contextBuilder');const deskProfiles=require('../quantDeskProfiles').profiles;
const memoryModule=require('./intelligenceMemoryV830');
const FORMAT='one-desk-autonomy-v830-1';
const digest=memoryModule.digest;const clone=x=>structuredClone(x);const iso=n=>new Date(n).toISOString();
const safe=(x,n=1000)=>typeof x==='string'?x.replace(/[\x00-\x1f]/g,' ').trim().slice(0,n):'';
const AGENTS=new Set([...roster.filter(x=>x.chatAvailable).map(x=>x.name),'Meridian','Circuit']);
const KINDS=new Set(['TOOL','AGENT','CHALLENGE','EXPERIMENT','SYNTHESIS']);
const TOOLS=new Set(['PERPETUAL_QUOTE','PERPETUAL_CANDLES','RESEARCH_MEMORY','ALPHA_OVERVIEW','WORKFLOW_CONTEXT','ALPHA_EXPERIMENT']);
const SYMBOLS=new Set(['BTC','ETH','SOL','DOGE']);
function specialistRole(name){const profile=roster.find(x=>x.name===name);if(profile){const detail=getAgent(name);return {role:profile.role,expertise:profile.expertise,method:detail.analytic_method,deliverable:detail.expected_deliverable};}const desk=deskProfiles.find(x=>x.name===name);return desk?{role:desk.deskTitle,expertise:desk.shortTitle,method:desk.methods?.join('; '),deliverable:desk.deliverables?.join('; ')}:null;}
function jsonFromModel(text){const raw=String(text||'').trim();let parsed;
 try{parsed=JSON.parse(raw);}catch{const match=raw.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);if(!match)throw Error('V830_MODEL_JSON_REQUIRED');try{parsed=JSON.parse(match[1]);}catch{throw Error('V830_MODEL_JSON_INVALID');}}
 if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('V830_MODEL_OBJECT_REQUIRED');return parsed;
}
function validateStep(s,index,allowedAgents){if(!s||!KINDS.has(s.kind)||!safe(s.question,600))throw Error('V830_PLAN_STEP_INVALID');
 if(!Array.isArray(s.dependsOn)||s.dependsOn.some(k=>!Number.isInteger(k)||k<0||k>=index))throw Error('V830_PLAN_DEPENDENCY_INVALID');
 if(s.kind==='TOOL'||s.kind==='EXPERIMENT'){if(!TOOLS.has(s.tool)||s.kind==='EXPERIMENT'&&s.tool!=='ALPHA_EXPERIMENT'||s.kind==='TOOL'&&s.tool==='ALPHA_EXPERIMENT')throw Error('V830_TOOL_NOT_APPROVED');}
 else if(!allowedAgents.includes(s.agent)||!AGENTS.has(s.agent))throw Error('V830_AGENT_NOT_PERMITTED');
 return {id:'step-'+(index+1),kind:s.kind,agent:s.agent||null,tool:s.tool||null,question:safe(s.question,600),dependsOn:s.dependsOn,arguments:s.arguments&&typeof s.arguments==='object'&&!Array.isArray(s.arguments)?clone(s.arguments):{},status:'PENDING',result:null,receipt:null,attemptId:null};
}
function validatePlan(plan,mandate){if(!Array.isArray(plan.steps)||plan.steps.length<4||plan.steps.length>12)throw Error('V830_PLAN_LENGTH_INVALID');
 const steps=plan.steps.map((s,i)=>validateStep(s,i,mandate.allowedAgents));
 if(!steps.some(x=>x.kind==='TOOL')||!steps.some(x=>x.kind==='AGENT')||!steps.some(x=>x.kind==='CHALLENGE')||steps.at(-1).kind!=='SYNTHESIS')throw Error('V830_PLAN_RESEARCH_CHALLENGE_SYNTHESIS_REQUIRED');
 const primary=steps.find(x=>x.kind==='AGENT');if(!steps.some(x=>x.kind==='CHALLENGE'&&x.agent!==primary.agent))throw Error('V830_INDEPENDENT_CHALLENGER_REQUIRED');
 if(steps.some((s,i)=>i!==steps.length-1&&s.kind==='SYNTHESIS'))throw Error('V830_SYNTHESIS_MUST_BE_LAST');
 return steps;
}
function create({directory=path.join(__dirname,'..','data','alpha-v708'),now=Date.now,memory,
 model,market,alpha,connect,workflow,autoTimer=true,intervalMs=60000}={}){
 const file=path.join(directory,'one-desk-autonomy-v830.json');memory=memory||memoryModule.create({directory,now,legacyMemory:connect?.memoryFor});
 const startState=()=>({format:FORMAT,mandate:null,jobs:[],proposals:[],observations:[],events:[],lastTick:null});
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):startState();
 let stopped=false,busy=false,broken=null,modelInflight=new Set(),lastError=null;
 const subscribers=new Set();
 const validate=()=>{
  if(broken)throw Error('V830_AUTONOMY_STORAGE_BLOCKED:'+broken);
  if(fs.existsSync(file)){let disk;try{disk=JSON.parse(fs.readFileSync(file,'utf8'));}catch{throw Error('V830_AUTONOMY_UNREADABLE');}
   if(digest(disk)!==digest(db))throw Error('V830_AUTONOMY_CONCURRENT_CHANGE');}
  if(db.format!==FORMAT||!Array.isArray(db.jobs)||!Array.isArray(db.events)||!Array.isArray(db.observations)||!Array.isArray(db.proposals))throw Error('V830_AUTONOMY_SCHEMA_INVALID');
  let prev='GENESIS';for(const [i,e] of db.events.entries()){
   const {hash,...rest}=e;if(e.hash!==digest(rest)||e.prev!==prev||e.ordinal!==i+1)throw Error('V830_AUTONOMY_EVENT_TAMPERED');prev=e.hash;}
  if(db.events.length&&db.events.at(-1).stateHash!==digest({jobs:db.jobs,mandate:db.mandate,observations:db.observations,proposals:db.proposals,lastTick:db.lastTick}))throw Error('V830_AUTONOMY_STATE_TAMPERED');
  return true;
 };
 validate();
 // Default OFF on every boot; current in-flight attempts remain uncertain.
 if(db.mandate)db.mandate={...db.mandate,enabled:false,pausedBecause:'APPLICATION_RESTART_REQUIRES_FRESH_OWNER_CONSENT'};
 for(const j of db.jobs){if(j.status==='RUNNING'||j.status==='PLANNING'){
  j.status='NEEDS_REVIEW';j.error='Restart interrupted a possibly paid Hermes attempt or tool operation; inspect archived receipts before any retry';j.updatedAt=iso(now());
  const step=j.steps.find(x=>x.status==='RUNNING');if(step)step.status='NEEDS_REVIEW';}}
 if(fs.existsSync(file)){
  const e={ordinal:db.events.length+1,prev:db.events.at(-1)?.hash||'GENESIS',at:iso(now()),type:'STARTUP_AUTONOMY_PAUSED',id:null,details:{reason:'No paid model dispatch on restart'},stateHash:digest({jobs:db.jobs,mandate:db.mandate,observations:db.observations,proposals:db.proposals,lastTick:db.lastTick})};e.hash=digest(e);db.events.push(e);write(file,db);
 }
 const record=(type,id,details={})=>{
  if(broken)throw Error('V830_AUTONOMY_STORAGE_BLOCKED:'+broken);const event={ordinal:db.events.length+1,prev:db.events.at(-1)?.hash||'GENESIS',at:iso(now()),type,id,details:clone(details),stateHash:digest({jobs:db.jobs,mandate:db.mandate,observations:db.observations,proposals:db.proposals,lastTick:db.lastTick})};event.hash=digest(event);db.events.push(event);
  fs.mkdirSync(directory,{recursive:true});try{write(file,db);}catch(e){broken=e.message;throw Error('V830_AUTONOMY_PERSISTENCE_FAILED');}
  // Post-persistence subscribers may observe actual evidence but cannot interrupt source journal operations.
  for(const fn of subscribers)try{fn({event:clone(event),job:db.jobs.find(x=>x.id===id)?clone(db.jobs.find(x=>x.id===id)):null,observations:clone(db.observations)});}catch{/* independent subscriber remains fail-closed within its own journal */}
 };
 const current=()=>db.mandate&&db.mandate.enabled&&Date.parse(db.mandate.expiresAt)>now()&&db.mandate.callsUsed<db.mandate.maxCalls;
 function configure({enabled,approval,expiresAt,maxCalls,allowedAgents,symbols,planner='Rachel',autoResearch=false,pollMinutes=15}={}){
  validate();if(typeof enabled!=='boolean')throw Error('V830_MANDATE_ENABLED_BOOLEAN_REQUIRED');
  if(!enabled){if(db.mandate)db.mandate.enabled=false;record('AUTONOMY_PAUSED',null,{approvedBy:'OWNER'});return status();}
  if(approval!=='AUTHORISE ONE DESK RESEARCH AUTONOMY')throw Error('V830_EXPLICIT_OWNER_MANDATE_REQUIRED');
  if(!Array.isArray(allowedAgents)||allowedAgents.length<3||allowedAgents.length>16||allowedAgents.some(x=>!AGENTS.has(x))||!allowedAgents.includes(planner))throw Error('V830_INVALID_SPECIALIST_SCOPE');
  if(!Array.isArray(symbols)||!symbols.length||symbols.some(x=>!SYMBOLS.has(x)))throw Error('V830_INVALID_INSTRUMENT_SCOPE');
  if(!Number.isInteger(maxCalls)||maxCalls<1||maxCalls>100||!Number.isInteger(pollMinutes)||pollMinutes<5||pollMinutes>1440||typeof autoResearch!=='boolean')throw Error('V830_INVALID_BUDGET');
  if(!memoryModule||!Number.isFinite(Date.parse(expiresAt))||Date.parse(expiresAt)<=now()||Date.parse(expiresAt)>now()+30*864e5)throw Error('V830_MANDATE_EXPIRATION_INVALID');
  // Re-authorisation can never erase a prior call count for an unexpired mandate.
  const continuation=db.mandate&&Date.parse(db.mandate.expiresAt)>now();
  const previous=continuation?db.mandate.callsUsed:0;if(maxCalls<previous)throw Error('V830_BUDGET_BELOW_SPENT');
  db.mandate={enabled:true,expiresAt,maxCalls,callsUsed:previous,allowedAgents:[...new Set(allowedAgents)],symbols:[...new Set(symbols)],planner,autoResearch,pollMinutes,
   activatedAt:iso(now()),pausedBecause:null,financialAuthority:false,unrestrictedHermesTools:false,modelWeightsTraining:false};
  record('OWNER_APPROVED_BOUNDED_RESEARCH',null,{expiresAt,maxCalls,previouslyUsed:previous,allowedAgents,symbols,autoResearch});return status();
 }
 function propose({title,question,symbol='BTC',origin='OWNER',evidenceRefs=[],sourceDigest=null,linkedWorkflowId=null}={}){
  validate();if(!SYMBOLS.has(symbol)||!safe(title,120)||safe(question,1200).length<15||db.jobs.length>=300)throw Error('V830_INVALID_RESEARCH_PROPOSAL');
  if(linkedWorkflowId){if(!workflow?.get||!workflow.get(linkedWorkflowId))throw Error('V830_LINKED_WORKFLOW_NOT_FOUND');}
  const job={id:crypto.randomUUID(),linkedWorkflowId,title:safe(title,120),question:safe(question,1200),symbol,origin,evidenceRefs:clone(evidenceRefs),sourceDigest,
   createdAt:iso(now()),updatedAt:iso(now()),status:'PROPOSED',plan:[],steps:[],modelCalls:[],error:null,finalConclusion:null,learningRefs:[],executedToolCalls:0};
  db.jobs.push(job);record('RESEARCH_PROPOSED',job.id,{origin,symbol,sourceDigest});return clone(job);
 }
 function authorise(id,{approval}={}){
  validate();const j=db.jobs.find(x=>x.id===id);if(!j)throw Error('V830_JOB_UNKNOWN');if(j.status==='QUEUED')return clone(j);
  if(j.status!=='PROPOSED'||approval!=='APPROVE AUTONOMOUS INVESTIGATION'||!current()||!db.mandate.symbols.includes(j.symbol))throw Error('V830_JOB_APPROVAL_OR_MANDATE_REQUIRED');
  j.status='QUEUED';j.updatedAt=iso(now());record('RESEARCH_QUEUED',id,{mode:'NO_AUTOMATIC_FINANCIAL_ACTIONS'});return clone(j);
 }
 function pauseJob(id){validate();const j=db.jobs.find(x=>x.id===id);if(!j)throw Error('V830_JOB_UNKNOWN');if(modelInflight.has(id))throw Error('V830_CANNOT_PAUSE_IN_FLIGHT_MODEL_CALL');
  if(['COMPLETED','CANCELLED','NEEDS_REVIEW'].includes(j.status))return clone(j);j.status='PAUSED';j.updatedAt=iso(now());record('JOB_PAUSED',id);return clone(j);}
 function cancel(id){validate();const j=db.jobs.find(x=>x.id===id);if(!j)throw Error('V830_JOB_UNKNOWN');if(modelInflight.has(id))throw Error('V830_IN_FLIGHT_REQUEST_MAY_HAVE_COST_USE_PAUSE_AFTER_COMPLETION');
  j.status='CANCELLED';j.updatedAt=iso(now());record('JOB_CANCELLED',id);return clone(j);}
 function resume(id,{approval}={}){validate();const j=db.jobs.find(x=>x.id===id);if(!j||j.status!=='PAUSED'||approval!=='RESUME AUTONOMOUS RESEARCH'||!current())throw Error('V830_RESUME_REQUIRES_NEW_OWNER_PERMISSION');
  j.status='QUEUED';record('JOB_RESUMED',id);return clone(j);}
 const find=id=>{const j=db.jobs.find(x=>x.id===id);if(!j)throw Error('V830_JOB_UNKNOWN');return j;};
 function evidenceFor(job){return job.steps.filter(s=>s.status==='COMPLETED').map(s=>({step:s.id,kind:s.kind,agent:s.agent,tool:s.tool,question:s.question,
  result:s.result,receipt:s.receipt}));}
 function readTool(job,step){const args=step.arguments||{},tool=step.tool;
  if(tool==='RESEARCH_MEMORY')return Promise.resolve(memory.search({query:step.question,asOf:iso(now()),symbol:job.symbol,max:8}));
  if(tool==='ALPHA_OVERVIEW'){if(!alpha?.overview)throw Error('V830_ALPHA_SERVICE_UNAVAILABLE');return Promise.resolve(alpha.overview());}
  if(tool==='WORKFLOW_CONTEXT'){if(!connect?.context||!safe(args.workflowId,160))throw Error('V830_WORKFLOW_CONTEXT_NOT_PROVIDED');return Promise.resolve(connect.context(args.workflowId));}
  if(tool==='PERPETUAL_QUOTE'){if(!market?.quote)throw Error('V830_MARKET_PROVIDER_UNAVAILABLE');return market.quote(job.symbol,{force:true});}
  if(tool==='PERPETUAL_CANDLES'){if(!market?.candles)throw Error('V830_MARKET_PROVIDER_UNAVAILABLE');return market.candles(job.symbol,['1m','5m','15m','1h','4h','1d'].includes(args.interval)?args.interval:'1h');}
  if(tool==='ALPHA_EXPERIMENT'){if(!alpha?.report||!safe(args.strategyId)||!safe(args.datasetId))throw Error('V830_EXPERIMENT_REQUIRES_EXISTING_STRATEGY_AND_DATASET');
   return Promise.resolve(alpha.report({strategyId:args.strategyId,datasetId:args.datasetId,feeBps:10,slippageBps:5,approval:'RUN OFFLINE ALPHA RESEARCH'}));}
  throw Error('V830_TOOL_NOT_ALLOWLISTED');
 }
 async function dispatch(job,step,prompt,actor){
  if(!current()||!db.mandate.allowedAgents.includes(actor))throw Error('V830_MODEL_MANDATE_NOT_ACTIVE');
  if(modelInflight.has(job.id))throw Error('V830_JOB_ALREADY_DISPATCHING');
  const attemptId=crypto.randomUUID();const intent={id:attemptId,agent:actor,kind:step?.kind||'PLAN',at:iso(now()),status:'DISPATCH_INTENT',potentiallyBilled:true};
  job.modelCalls.push(intent);db.mandate.callsUsed++;job.status=step?'RUNNING':'PLANNING';job.updatedAt=iso(now());if(step){step.status='RUNNING';step.attemptId=attemptId;}
  record('MODEL_DISPATCH_INTENT_RECORDED',job.id,{attemptId,agent:actor,used:db.mandate.callsUsed,max:db.mandate.maxCalls});modelInflight.add(job.id);
  try{
   const response=await model(actor,prompt,{jobId:job.id,attemptId,kind:intent.kind,signal:null});
   if(!response||!safe(response.content,35000)||!safe(response.receiptId,200))throw Error('V830_HERMES_COMPLETION_RECEIPT_REQUIRED');
   const reply=jsonFromModel(response.content);intent.status='COMPLETED';intent.receiptId=response.receiptId;intent.responseHash=digest(response.content);intent.modelEvidence=response.modelEvidence||null;
   record('MODEL_COMPLETED',job.id,{attemptId,receiptId:intent.receiptId,responseHash:intent.responseHash,modelEvidence:!!intent.modelEvidence});
   return {reply,receipt:{attemptId,agent:actor,receiptId:intent.receiptId,responseHash:intent.responseHash,modelEvidence:!!intent.modelEvidence}};
  }catch(e){intent.status='NEEDS_REVIEW';intent.error=safe(e.message,300);job.status='NEEDS_REVIEW';job.error='Potentially billed model request outcome needs review: '+safe(e.message,260);
   if(step)step.status='NEEDS_REVIEW';record('MODEL_OUTCOME_UNKNOWN',job.id,{attemptId,error:intent.error,noAutomaticRetry:true});throw Error('V830_MODEL_OUTCOME_REQUIRES_REVIEW:'+intent.error);
  }finally{modelInflight.delete(job.id);}
 }
 function planningPrompt(job){return [
  'ONE DESK RESEARCH PLANNER. This is an authorised research-only investigation. No trading, broker, code execution, permissions or model self-modification.',
  `Research question: ${job.question}. Instrument: ${job.symbol}. Research case: ${job.id}.`,
  'Construct a DYNAMIC evidence-based investigation plan reflecting THIS question. Choose a small effective team, not a fixed cast. Return JSON only: {"steps":[{"kind":"TOOL|AGENT|CHALLENGE|EXPERIMENT|SYNTHESIS","tool":"...","agent":"...","question":"...","dependsOn":[0],"arguments":{}}]}',
  `Allowed read-only tools: ${[...TOOLS].join(', ')}. ALPHA_EXPERIMENT requires existing exact strategyId and datasetId; do not guess identifiers.`,
  `Allowed agents: ${db.mandate.allowedAgents.join(', ')}. At least one TOOL, one AGENT, an independent CHALLENGE from another agent, and one final SYNTHESIS.`,
  'Steps must be chronologically ordered. dependsOn uses zero-based earlier step indices. Between 4 and 12 steps. Only request useful evidence. Research-only; missing data must be stated.'
 ].join('\n').slice(0,5900);}
 function specialistPrompt(job,step){const r=specialistRole(step.agent);const data=evidenceFor(job).filter(x=>step.dependsOn.includes(Number(x.step.replace('step-',''))-1));const fallback=evidenceFor(job).filter(x=>x.kind==='TOOL').slice(-3);
  return [
   `ONE DESK AUTHORISED RESEARCH TASK. Agent ${step.agent}. Contribution: ${step.kind}. Expertise: ${r?.expertise||'UNVERIFIED'}. Method: ${r?.method||'Independent source evaluation'}. Deliverable: ${r?.deliverable||'Evidence-linked conclusion'}. No financial actions, no shell/browser instructions, no fabricated sources.`,
   `Goal ${job.id}: ${job.question}. Instrument ${job.symbol}. Specific task: ${step.question}.`,
   `Prior completed dependencies (do not treat model opinions as facts): ${JSON.stringify(data.length?data:fallback).slice(0,21000)}.`,
   `Return JSON only: {"finding":"...", "sourceRefs":["existing step IDs or provider evidence IDs"], "uncertainties":["..."], "hypothesis":"optional falsifiable hypothesis", "structuredHypothesis":null, "suggestedTool":{"tool":"PERPETUAL_CANDLES|PERPETUAL_QUOTE|RESEARCH_MEMORY|ALPHA_OVERVIEW","question":"..."} | null, "suggestedDelegate":{"agent":"allowed specialist name","question":"specific additional peer task"} | null, "methodImprovement":{"kind":"MEMORY_RETRIEVAL_MIN_SCORE|MEMORY_RETRIEVAL_MAX_ITEMS","value":0.2,"rationale":"..."} | null}.`,
   step.kind==='SYNTHESIS'?'Only if independently supported by completed tool evidence, set structuredHypothesis to {"direction":"LONG|SHORT|FLAT","horizonDays":7,"probability":null,"mechanism":"...","invalidation":"...","testMethod":"...","supportingEvidence":["completed TOOL step id"],"contradictions":["..."],"costAssumptions":"...","uncertainty":"..."}. Otherwise use null. This is an unqualified research forecast, NOT a trade instruction.':'For non-synthesis steps, keep structuredHypothesis null.',
   'Questions and challenges must be specific. When no evidence exists, report missing input. Disagreement is not evidence of predictive independence.'
  ].join('\n').slice(0,32000);}
 function validateAgentResult(result,job){if(!safe(result.finding,4000)||!Array.isArray(result.sourceRefs)||result.sourceRefs.length>25||!Array.isArray(result.uncertainties))throw Error('V830_AGENT_RESULT_SCHEMA_INVALID');
  const allowed=new Set(evidenceFor(job).flatMap(e=>[e.step,...(e.result?.sourceRefs||[]),e.result?.sourceDigest]).filter(Boolean));
  if(result.sourceRefs.some(ref=>typeof ref!=='string'||!allowed.has(ref)))throw Error('V830_AGENT_CITED_NONEXISTENT_EVIDENCE');
  return {finding:safe(result.finding,4000),sourceRefs:result.sourceRefs,uncertainties:result.uncertainties.map(x=>safe(x,250)).slice(0,15),hypothesis:safe(result.hypothesis,900)||null,
   suggestedTool:result.suggestedTool||null,suggestedDelegate:result.suggestedDelegate||null,methodImprovement:result.methodImprovement||null,
   structuredHypothesis:result.structuredHypothesis&&typeof result.structuredHypothesis==='object'&&!Array.isArray(result.structuredHypothesis)&&JSON.stringify(result.structuredHypothesis).length<=5000?clone(result.structuredHypothesis):null};
 }
 function toolResult(result){const json=JSON.stringify(result);if(json.length>30000){return {status:'EVIDENCE_TRUNCATED_FOR_MODEL',sourceDigest:digest(result),data:json.slice(0,20000),warning:'Truncated source data; no claim of complete coverage'};}
  return {status:'TOOL_COMPLETED',sourceDigest:digest(result),data:clone(result),sourceRefs:[digest(result).slice(0,24)]};}
 function insertDelegate(job,fromIndex,proposal){if(!proposal||typeof proposal!=='object'||!db.mandate.allowedAgents.includes(proposal.agent)||!AGENTS.has(proposal.agent)||!safe(proposal.question,600)||job.steps.length>=18)return null;
  const origin=job.steps[fromIndex];if(proposal.agent===origin.agent)return null;const final=job.steps.at(-1);if(final.kind!=='SYNTHESIS'||final.status!=='PENDING')return null;
  const step=validateStep({kind:'CHALLENGE',agent:proposal.agent,question:proposal.question,dependsOn:[fromIndex]},job.steps.length-1,db.mandate.allowedAgents);
  step.id='step-'+job.steps.length;job.steps.splice(job.steps.length-1,0,step);final.id='step-'+job.steps.length;final.dependsOn=[...new Set([...final.dependsOn,job.steps.length-2])];return step;
 }
 function insertFollowup(job,fromIndex,proposal){if(!proposal||!TOOLS.has(proposal.tool)||proposal.tool==='ALPHA_EXPERIMENT'||!safe(proposal.question,600)||job.steps.length>=18)return null;
  const final=job.steps.at(-1);if(final.kind!=='SYNTHESIS'||final.status!=='PENDING')return null;
  // Added before synthesis, update its dependency to include the new factual tool result.
  const step=validateStep({kind:'TOOL',tool:proposal.tool,question:proposal.question,dependsOn:[fromIndex]},job.steps.length-1,db.mandate.allowedAgents);
  step.id='step-'+(job.steps.length);job.steps.splice(job.steps.length-1,0,step);
  final.id='step-'+(job.steps.length);final.dependsOn=[...new Set([...final.dependsOn,job.steps.length-2])];return step;
 }
 async function advance(id){validate();const job=find(id);
  if(!current()||job.status==='PROPOSED'||['PAUSED','CANCELLED','NEEDS_REVIEW','COMPLETED'].includes(job.status))throw Error('V830_JOB_NOT_ELIGIBLE_OR_MANDATE_EXPIRED');
  if(busy)throw Error('V830_ENGINE_BUSY');busy=true;
  try{
   if(job.status==='QUEUED'&&!job.steps.length){
    const {reply,receipt}=await dispatch(job,null,planningPrompt(job),db.mandate.planner);
    try{job.steps=validatePlan(reply,db.mandate);job.plan=[{receipt,at:iso(now()),proposal:reply.steps}];job.status='RUNNING';job.updatedAt=iso(now());record('DYNAMIC_PLAN_ACCEPTED',id,{steps:job.steps.map(s=>({kind:s.kind,agent:s.agent,tool:s.tool,dependsOn:s.dependsOn})),receipt:receipt.receiptId});}
    catch(e){job.status='NEEDS_REVIEW';job.error=e.message;record('PLAN_INVALID_NEEDS_REVIEW',id,{error:e.message});}return clone(job);
   }
   const stepIndex=job.steps.findIndex(s=>s.status==='PENDING'&&s.dependsOn.every(k=>job.steps[k]?.status==='COMPLETED'));
   if(stepIndex<0){if(job.steps.every(s=>s.status==='COMPLETED')){job.status='COMPLETED';job.updatedAt=iso(now());
     const last=job.steps.at(-1),refs=job.steps.filter(s=>s.result?.sourceDigest).map(s=>s.result.sourceDigest);
     const rec=memory.add({kind:'EPISODIC',title:job.title,content:last.result?.finding||'Investigation completed without a supported synthesis',sourceRefs:[job.id,...refs],sourceHash:digest(job.steps),agentId:last.agent,
      observedAt:job.createdAt,availableAt:iso(now()),classification:'AGENT_INTERPRETATION',status:'EVIDENCE_LINKED',symbol:job.symbol,uncertainty:'Research interpretation is not verified trading alpha'});
     job.finalConclusion=last.result?.finding||null;job.learningRefs.push(rec.id);record('INVESTIGATION_COMPLETED',id,{memoryId:rec.id});return clone(job);}
    throw Error('V830_JOB_DEPENDENCY_DEADLOCK');}
   const step=job.steps[stepIndex];job.status='RUNNING';job.updatedAt=iso(now());
   if(step.kind==='TOOL'||step.kind==='EXPERIMENT'){
    step.status='RUNNING';record('LOCAL_TOOL_DISPATCH',id,{stepId:step.id,tool:step.tool});
    try{const result=await readTool(job,step);step.result=toolResult(result);step.status='COMPLETED';job.executedToolCalls++;record('LOCAL_TOOL_COMPLETED',id,{stepId:step.id,tool:step.tool,sourceDigest:step.result.sourceDigest});}
    catch(e){step.status='BLOCKED';step.error=safe(e.message,300);job.status='BLOCKED';job.error=step.error;record('LOCAL_TOOL_BLOCKED',id,{stepId:step.id,error:step.error});}return clone(job);
   }
   const {reply,receipt}=await dispatch(job,step,specialistPrompt(job,step),step.agent);
   try{step.result=validateAgentResult(reply,job);step.receipt=receipt;step.status='COMPLETED';
    // Adaptive response to missing evidence: insert a bounded read-only tool step,
    // genuinely suggested by completed agent analysis rather than hard-coded conversation.
    const added=insertFollowup(job,stepIndex,step.result.suggestedTool);
    const delegated=insertDelegate(job,stepIndex,step.result.suggestedDelegate);
    if(step.result.methodImprovement?.kind&&step.result.methodImprovement?.rationale){try{const method=memory.proposeMethod({title:'Agent-suggested research retrieval adjustment',description:safe(step.result.methodImprovement.rationale,600),change:{kind:step.result.methodImprovement.kind,value:step.result.methodImprovement.value},origin:step.agent,sourceRefs:[job.id,receipt.receiptId]});job.learningRefs.push(method.id);}catch{/* malformed suggestion is ignored, never promoted */}}
    if(step.result.hypothesis){try{const h=memory.add({kind:'HYPOTHESIS',title:'Research hypothesis from '+step.agent,content:step.result.hypothesis,sourceRefs:[job.id,receipt.receiptId],sourceHash:receipt.responseHash,
      agentId:step.agent,observedAt:job.createdAt,availableAt:iso(now()),classification:'FORECAST_OR_HYPOTHESIS',status:'HYPOTHESIS',symbol:job.symbol,
      uncertainty:'Unvalidated; requires independent prospective or OOS test.'});job.learningRefs.push(h.id);}catch(e){job.error='Learning archive blocked: '+safe(e.message);job.status='NEEDS_REVIEW';record('HYPOTHESIS_ARCHIVE_FAILED',id,{error:safe(e.message)});return clone(job);}}
    record('AGENT_CONTRIBUTION_COMPLETED',id,{stepId:step.id,receipt:receipt.receiptId,adaptiveToolAdded:added?.tool||null,adaptivePeerAdded:delegated?.agent||null,uncertaintyCount:step.result.uncertainties.length});
   }catch(e){step.status='NEEDS_REVIEW';job.status='NEEDS_REVIEW';job.error='Completed model output cannot be trusted as structured research: '+e.message;record('MODEL_OUTPUT_INVALID',id,{stepId:step.id,receipt:receipt.receiptId,error:e.message});}
   return clone(job);
  }finally{busy=false;}
 }
 async function scan(){validate();if(!current()||!db.mandate.autoResearch)return {status:'PAUSED',newProposals:0};
  let created=0;
  for(const symbol of db.mandate.symbols){
   let q;try{q=await market.quote(symbol,{force:true});}catch(e){lastError='Source '+symbol+': '+safe(e.message,200);record('PUBLIC_PROVIDER_FETCH_FAILED',null,{symbol,reason:lastError});continue;}
   if(!q||q.marketType!=='PERPETUAL'||!q.sourceDigest||!Number.isFinite(q.markPx)||Date.parse(q.retrievedAt)>now()+1000||now()-Date.parse(q.retrievedAt)>30000){lastError='Invalid or stale provider observation '+symbol;record('PUBLIC_PROVIDER_OBSERVATION_REJECTED',null,{symbol,provider:q?.provider||'UNAVAILABLE',marketType:q?.marketType||null,markPx:q?.markPx??null,observedAt:q?.at||null,retrievedAt:q?.retrievedAt||null,sourceDigest:q?.sourceDigest||null,reason:lastError});continue;}
   const previous=db.observations.find(x=>x.symbol===symbol);const change=previous?Math.abs(q.markPx/previous.price-1):0;
   db.observations=db.observations.filter(x=>x.symbol!==symbol);db.observations.push({symbol,price:q.markPx,at:q.retrievedAt,observedAt:q.at||q.retrievedAt,retrievedAt:q.retrievedAt,provider:q.provider||'UNVERIFIED',sourceDigest:q.sourceDigest});
   record('OBSERVED_PUBLIC_DERIVATIVES_REFERENCE',null,{symbol,sourceDigest:q.sourceDigest});
   if(previous&&change>=0.02&&!db.jobs.some(x=>x.status!=='COMPLETED'&&x.symbol===symbol&&x.origin==='EVENT_DETECTOR')){
    const job=propose({title:symbol+' observed price dislocation',question:`Investigate verified ${symbol} perpetual reference price change ${(100*(q.markPx/previous.price-1)).toFixed(2)}% between ${previous.at} and ${q.retrievedAt}. Identify evidence gaps, alternative explanations and falsifiable hypotheses; do not issue orders.`,symbol,origin:'EVENT_DETECTOR',evidenceRefs:[previous.sourceDigest,q.sourceDigest],sourceDigest:q.sourceDigest});
    if(current()&&db.mandate.autoResearch){job.status='QUEUED';const stored=find(job.id);stored.status='QUEUED';record('STANDING_MANDATE_ACCEPTED_EVENT_RESEARCH',job.id,{change});}created++;
   }
  }record('PUBLIC_EVENT_SCAN_COMPLETED',null,{newProposals:created});return {status:'COMPLETED',newProposals:created};
 }
 async function tick(){if(stopped||busy)return {status:'BUSY_OR_STOPPED'};validate();if(!current())return {status:'PAUSED_OR_EXPIRED'};
  // No unapproved cost on startup. At most one model call per tick.
  const active=db.jobs.find(x=>['QUEUED','RUNNING'].includes(x.status));if(active)return advance(active.id);
  if(!db.mandate.autoResearch)return {status:'NO_ELIGIBLE_RESEARCH'};
  const last=Date.parse(db.lastTick?.at||0);if(now()-last<db.mandate.pollMinutes*60000)return {status:'SCAN_NOT_DUE'};
  db.lastTick={at:iso(now()),status:'STARTED'};record('EVENT_SCAN_DUE',null);const result=await scan();db.lastTick={at:iso(now()),status:result.status};record('EVENT_SCAN_FINISHED',null,result);return result;
 }
 async function reflect(id,{evidenceId,agent='Axiom'}={}){
  validate();const job=find(id);if(job.status!=='COMPLETED'||!current()||!db.mandate.allowedAgents.includes(agent)||!alpha?.institutionalEvidence)throw Error('V830_REFLECTION_REQUIRES_COMPLETED_RESEARCH_AND_MANDATE');
  if(!safe(evidenceId,140))throw Error('V830_REFLECTION_SOURCE_REQUIRED');
  const entries=alpha.institutionalEvidence({asOf:iso(now()),limit:250})||[];const outcome=entries.find(x=>x.id===evidenceId);
  if(!job.linkedWorkflowId||!outcome||outcome.workflowId!==job.linkedWorkflowId||outcome.symbol!==job.symbol||!outcome.sourceDigest||!Number.isFinite(Date.parse(outcome.availableAt))||Date.parse(outcome.availableAt)<=Date.parse(job.createdAt))throw Error('V830_REFLECTION_REQUIRES_LATER_RECONCILED_OUTCOME');
  job.reflections=job.reflections||[];if(job.reflections.some(x=>x.evidenceId===evidenceId))throw Error('V830_REFLECTION_ALREADY_REQUESTED');
  const intent={evidenceId,at:iso(now()),status:'INTENT_RECORDED'};job.reflections.push(intent);record('POST_OUTCOME_REFLECTION_INTENT',id,{evidenceId,agent});
  const prompt=[`ONE DESK INDEPENDENT RESEARCH REFLECTION. Specialist ${agent}. You are not a trader. Do not infer that a negative P&L proves faulty reasoning or a positive P&L proves good research.`,
   `Original research task: ${job.question}`,`Actual recorded (model-origin) research conclusion: ${job.finalConclusion}`,
   `Subsequently recorded ORIGINAL hypothetical paper outcome: ${JSON.stringify(outcome).slice(0,6000)}.`,
   `Return JSON only: {"observation":"what is directly supported by this outcome","proposedCause":"falsifiable possible explanation, not established fact", "hypothesis":"specific testable methodological improvement","limitations":["..."],"methodImprovement":{"kind":"MEMORY_RETRIEVAL_MIN_SCORE","value":0.3,"rationale":"..."}|null}.`,
   'Distinguish the originally available evidence from later information. State uncertainty, execution-model and sample-size limits. No paper account action.'
  ].join('\n');
  try{
   const {reply,receipt}=await dispatch(job,null,prompt,agent);
   if(!safe(reply.observation,1600)||!safe(reply.hypothesis,1400)||!Array.isArray(reply.limitations))throw Error('V830_REFLECTION_OUTPUT_INVALID');
   const entry=memory.add({kind:'HYPOTHESIS',title:'Post-outcome research reflection',content:safe(reply.hypothesis,1400),sourceRefs:[job.id,evidenceId,receipt.receiptId],sourceHash:digest({evidenceId,receipt}),
    agentId:agent,observedAt:outcome.closedAt||outcome.availableAt,availableAt:iso(now()),classification:'AGENT_INTERPRETATION',status:'HYPOTHESIS',symbol:job.symbol,
    uncertainty:safe(reply.limitations.join('; '),300)});
   intent.status='RECORDED';intent.memoryId=entry.id;intent.receipt=receipt;intent.observation=safe(reply.observation,1600);intent.proposedCause=safe(reply.proposedCause,1600);
   job.status='COMPLETED';job.error=null;job.learningRefs.push(entry.id);record('REFLECTION_RECORDED_NO_AUTO_PROMOTION',id,{evidenceId,receiptId:receipt.receiptId,memoryId:entry.id});return clone(intent);
  }catch(e){job.status='NEEDS_REVIEW';intent.status='NEEDS_REVIEW';intent.error=safe(e.message);record('REFLECTION_UNCERTAIN_NEEDS_REVIEW',id,{evidenceId,error:intent.error,noAutomaticRetry:true});throw e;}
 }
 function status(){validate();return {product:'ONE DESK',release:'8.3.0',status:current()?'AUTHORISED_AND_ACTIVE':'PAUSED_OR_EXPIRED',
  mandate:db.mandate?clone(db.mandate):null,jobs:db.jobs.slice(-100).reverse().map(j=>({id:j.id,title:j.title,symbol:j.symbol,origin:j.origin,status:j.status,error:j.error,
   completedSteps:j.steps.filter(s=>s.status==='COMPLETED').length,totalSteps:j.steps.length,modelCalls:j.modelCalls.length,updatedAt:j.updatedAt,finalConclusion:j.finalConclusion})),
  pending:db.jobs.filter(j=>['PROPOSED','QUEUED','NEEDS_REVIEW','BLOCKED'].includes(j.status)).length,
  modelCallsUsed:db.mandate?.callsUsed||0,remainingCalls:Math.max(0,(db.mandate?.maxCalls||0)-(db.mandate?.callsUsed||0)),
  lastTick:db.lastTick,lastError,source:'DURABLE_RESEARCH_ONLY_MODEL_AND_TOOL_RECORDS',financialAuthority:'NONE',realBroker:'DISABLED',modelWeightsChanged:false,
  warning:'Autonomy executes only while the authorized local server is active. All spending is bounded. Completed messages do not prove empirical learning.'};}
 function detail(id){validate();return clone(find(id));}
 function events(id){validate();return db.events.filter(x=>!id||x.id===id).map(clone);}
 function stop(){stopped=true;clearInterval(timer);}
 const timer=autoTimer?setInterval(()=>void tick().catch(e=>{lastError=safe(e.message,200);}),intervalMs):null;timer?.unref?.();
 return {configure,propose,authorise,advance,reflect,tick,scan,status,detail,events,pauseJob,cancel,resume,stop,integrity:validate,memory,file,
  subscribe(listener){if(typeof listener!=='function')throw Error('V830_LISTENER_REQUIRED');subscribers.add(listener);return ()=>subscribers.delete(listener);},
  readObservations(){validate();return clone(db.observations);}};
}
/** Default real gateway adapter: this calls the existing Hermes Messenger, never a mock. */
function hermesAdapter({directory}={}){return async(name,prompt,ctx)=>{
 const events=[];let completion=null,receipt=null,started=false;
 await require('../hermesMessaging').converse(name,prompt,[],evt=>{if(evt.type==='start')started=true;
  if(evt.type==='model_receipt')receipt=evt.receipt;
  if(evt.type==='done')completion=evt.message;
  if(evt.type==='error')events.push(evt.error);
 },{initiator:'scheduled',safeResearchOnly:true,trustedInstitutionalResearch:true,
  storageDirectory:path.join(directory,'sessions',encodeURIComponent(name)),liveEvidence:{required:false,status:'not_requested',items:[]}});
 if(!started||completion?.status!=='complete'||!completion?.id||!safe(completion.content))throw Error('V830_HERMES_AUTHENTIC_COMPLETION_MISSING');
 return {content:completion.content,receiptId:completion.id,modelEvidence:receipt||completion.modelEvidence||null};
 };}
function attach(app,{service}={}){
 if(!service)throw Error('V830_AUTONOMY_SERVICE_REQUIRED');const {localOnly}=require('../hermesGatewayProbe');app.use('/api/v830',localOnly);
 const handle=fn=>async(req,res)=>{try{res.setHeader('Cache-Control','no-store');res.json(await fn(req));}catch(e){res.status(409).json({error:safe(e.message,300)});}};
 app.get('/api/v830/status',handle(()=>service.status()));
 app.get('/api/v830/jobs/:id',handle(req=>service.detail(req.params.id)));
 app.get('/api/v830/jobs/:id/events',handle(req=>service.events(req.params.id)));
 app.post('/api/v830/mandate',handle(req=>service.configure(req.body||{})));
 app.post('/api/v830/propose',handle(req=>service.propose(req.body||{})));
 app.post('/api/v830/jobs/:id/authorise',handle(req=>service.authorise(req.params.id,req.body||{})));
 app.post('/api/v830/jobs/:id/advance',handle(req=>service.advance(req.params.id)));
 app.post('/api/v830/jobs/:id/reflect',handle(req=>service.reflect(req.params.id,req.body||{})));
 app.post('/api/v830/jobs/:id/pause',handle(req=>service.pauseJob(req.params.id)));
 app.post('/api/v830/jobs/:id/cancel',handle(req=>service.cancel(req.params.id)));
 app.post('/api/v830/jobs/:id/resume',handle(req=>service.resume(req.params.id,req.body||{})));
 app.post('/api/v830/tick',handle(()=>service.tick()));
 app.get('/api/v830/memory',handle(req=>service.memory.search({query:req.query.query||'',symbol:req.query.symbol||null,asOf:req.query.asOf||undefined})));
 app.get('/api/v830/learning',handle(()=>service.memory.status()));
 app.post('/api/v830/methods',handle(req=>service.memory.proposeMethod(req.body||{})));
 app.post('/api/v830/methods/experiment',handle(req=>service.memory.compare(req.body||{})));
 app.post('/api/v830/methods/review',handle(req=>service.memory.reviewMethod(req.body||{})));
 return service;
}
module.exports={create,attach,hermesAdapter,validatePlan,jsonFromModel,AGENTS,TOOLS,FORMAT};
