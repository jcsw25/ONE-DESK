'use strict';
/** ONE DESK 8.3: append-only, timestamp-safe intellectual research index.
 * Original alpha archive remains authoritative for strategy and paper evidence.
 * This file indexes new autonomy investigations and methodological tests ONLY.
 */
const fs=require('node:fs');const path=require('node:path');const crypto=require('node:crypto');
const {write}=require('../persistJSON');
const FORMAT='one-desk-intelligence-v830-1';
const TYPES=new Set(['EPISODIC','SEMANTIC','PROCEDURAL','HYPOTHESIS','RESEARCH_EVIDENCE','PERFORMANCE_OBSERVATION']);
const STATUSES=new Set(['UNVERIFIED','HYPOTHESIS','EXPERIMENTAL','EVIDENCE_LINKED','VALIDATED_METHOD','REJECTED','SUPERSEDED']);
const digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const timestamp=t=>typeof t==='string'&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString()===t;
const safe=(s,n=3000)=>typeof s==='string'?s.trim().slice(0,n):'';
const clone=x=>structuredClone(x);
const tokens=x=>new Set(safe(x,4000).toLowerCase().match(/[a-z0-9]{3,}/g)||[]);
function relevance(query,record){const q=tokens(query),r=tokens([record.title,record.content,record.symbol,record.methodVersion].join(' '));let total=0;for(const w of q)if(r.has(w))total++;return q.size?total/q.size:0;}
function create({directory=path.join(__dirname,'..','data','alpha-v708'),now=Date.now,legacyMemory}={}){
 const file=path.join(directory,'one-desk-intelligence-v830.json');
 let state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{format:FORMAT,records:[],experiments:[],methods:[],events:[]};
 let blocked=null;
 const cleanState=()=>clone(state);
 const integrity=()=>{
  if(blocked)throw Error('V830_MEMORY_BLOCKED:'+blocked);
  if(fs.existsSync(file)){let disk;try{disk=JSON.parse(fs.readFileSync(file,'utf8'));}catch{throw Error('V830_MEMORY_ON_DISK_UNREADABLE');}
   if(digest(disk)!==digest(state))throw Error('V830_MEMORY_CONCURRENT_MODIFICATION');}
  if(state.format!==FORMAT||!['records','experiments','methods','events'].every(k=>Array.isArray(state[k])))throw Error('V830_MEMORY_SCHEMA_INVALID');
  let prev='GENESIS';for(let i=0;i<state.events.length;i++){const e=state.events[i];const {hash,...rest}=e;
   if(e.ordinal!==i+1||e.prev!==prev||e.hash!==digest(rest))throw Error('V830_MEMORY_EVENT_TAMPERED');prev=e.hash;}
  for(const key of ['records','experiments','methods'])for(const row of state[key]){const {hash,...rest}=row;if(!hash||digest(rest)!==hash)throw Error('V830_MEMORY_RECORD_TAMPERED');}
  return {status:'RECONCILED',events:state.events.length,records:state.records.length,experiments:state.experiments.length,methods:state.methods.length};
 };
 integrity();
 const commit=(name,entity,detail)=>{if(blocked)throw Error('V830_MEMORY_BLOCKED:'+blocked);const event={ordinal:state.events.length+1,at:new Date(now()).toISOString(),name,entity,detail,prev:state.events.at(-1)?.hash||'GENESIS'};event.hash=digest(event);state.events.push(event);
  fs.mkdirSync(directory,{recursive:true});try{write(file,state);}catch(e){blocked=e.message;throw Error('V830_MEMORY_WRITE_FAILED');}};
 const row=(body)=>({...body,hash:digest(body)});
 function add({id,kind='EPISODIC',title,content,sourceRefs=[],sourceHash=null,agentId=null,methodVersion='v8.3.0',observedAt=null,availableAt,classification='AGENT_INTERPRETATION',status='HYPOTHESIS',symbol=null,uncertainty='UNASSESSED',relatedOutcomes=[]}={}){
  integrity();if(!TYPES.has(kind)||!STATUSES.has(status)||!safe(title,160)||!safe(content,3000)||!timestamp(availableAt)||observedAt!==null&&!timestamp(observedAt))throw Error('V830_MEMORY_RECORD_INVALID');
  if(!Array.isArray(sourceRefs)||sourceRefs.length>30||sourceRefs.some(x=>!safe(x,140)))throw Error('V830_MEMORY_SOURCE_REFS_INVALID');
  if(['EVIDENCE_LINKED','VALIDATED_METHOD'].includes(status)&&(!sourceRefs.length||!sourceHash))throw Error('V830_MEMORY_VERIFIED_STATUS_REQUIRES_SOURCE');
  if(observedAt&&Date.parse(availableAt)<Date.parse(observedAt))throw Error('V830_MEMORY_AVAILABLE_BEFORE_OBSERVED');
  const identity=id||crypto.randomUUID();if(state.records.some(x=>x.id===identity))throw Error('V830_MEMORY_DUPLICATE_ID');
  const rec=row({id:identity,kind,title:safe(title,160),content:safe(content,3000),sourceRefs:sourceRefs.map(x=>safe(x,140)),sourceHash,agentId,methodVersion,
    observedAt,availableAt,recordedAt:new Date(now()).toISOString(),classification,status,symbol,uncertainty:safe(uncertainty,300),relatedOutcomes});
  state.records.push(rec);commit('RESEARCH_MEMORY_RECORDED',identity,{kind,status});return clone(rec);
 }
 function search({query='',asOf=new Date(now()).toISOString(),symbol=null,types=null,max=8,minRelevance=0}={}){
  integrity();if(!timestamp(asOf)||Date.parse(asOf)>now()+1000||!Number.isInteger(max)||max<1||max>25||!Number.isFinite(minRelevance)||minRelevance<0||minRelevance>1)throw Error('V830_MEMORY_QUERY_INVALID');
  const method=state.methods.filter(x=>x.status==='APPROVED'&&x.approvedAt&&Date.parse(x.approvedAt)<=Date.parse(asOf)).at(-1)||null;
  const effectiveMax=method?.change?.kind==='MEMORY_RETRIEVAL_MAX_ITEMS'?Math.min(max,method.change.value):max;
  const effectiveScore=method?.change?.kind==='MEMORY_RETRIEVAL_MIN_SCORE'?Math.max(minRelevance,method.change.value):minRelevance;
  const active=state.records.filter(x=>Date.parse(x.availableAt)<=Date.parse(asOf)&&Date.parse(x.recordedAt)<=Date.parse(asOf)&&(!symbol||x.symbol===symbol)&&(!types||types.includes(x.kind)));
  const found=active.map(x=>({item:clone(x),score:relevance(query,x)})).filter(x=>x.score>=effectiveScore).sort((a,b)=>b.score-a.score||b.item.availableAt.localeCompare(a.item.availableAt)).slice(0,effectiveMax);
  const historical=typeof legacyMemory==='function'?legacyMemory({symbol,asOf,limit:max}):[];
  return {asOf,symbol,query,methodId:method?.id||null,source:'RECORDED_TIME_SAFE_RESEARCH_INDEX',items:found.map(x=>({...x.item,lexicalRelevance:x.score})),legacySourceReferences:Array.isArray(historical)?historical.slice(0,max):[],
    caution:'Lexical relevance and source-linked memory do not demonstrate predictive value; never use later-recorded evidence for historical decisions.'};
 }
 function proposeMethod({title,description,change,baseline,origin='OWNER',sourceRefs=[]}={}){
  integrity();if(!safe(title,160)||!safe(description,1600)||!['MEMORY_RETRIEVAL_MIN_SCORE','MEMORY_RETRIEVAL_MAX_ITEMS'].includes(change?.kind))throw Error('V830_UNSUPPORTED_METHOD_PROPOSAL');
  const v=change.value;if(change.kind==='MEMORY_RETRIEVAL_MIN_SCORE'&&(!Number.isFinite(v)||v<0||v>1))throw Error('V830_METHOD_VALUE_INVALID');
  if(change.kind==='MEMORY_RETRIEVAL_MAX_ITEMS'&&(!Number.isInteger(v)||v<1||v>25))throw Error('V830_METHOD_VALUE_INVALID');
  const item=row({id:crypto.randomUUID(),title:safe(title,160),description:safe(description,1600),change:clone(change),baseline:clone(baseline||{}),origin,sourceRefs:clone(sourceRefs),createdAt:new Date(now()).toISOString(),status:'PROPOSED',experimentId:null});
  state.methods.push(item);commit('METHOD_PROPOSED',item.id,{kind:change.kind});return clone(item);
 }
 const chosen=(list,query,asOf,config)=>{
  const filtered=list.filter(x=>timestamp(x.availableAt)&&timestamp(x.recordedAt)&&Date.parse(x.availableAt)<=Date.parse(asOf)&&Date.parse(x.recordedAt)<=Date.parse(asOf));
  return filtered.map(x=>({id:x.id,score:relevance(query,x)})).filter(x=>x.score>=(config.minScore??0)).sort((a,b)=>b.score-a.score).slice(0,config.maxItems??3).map(x=>x.id);
 };
 /** Benchmark labels are independently provided; no hidden prices or alpha claims.
  * Cases must be frozen BEFORE comparison. Replaying the same holdout is explicitly marked contaminated.
  */
 function compare({methodId,cases,datasetId,createdBefore,source='USER_LABELED_RESEARCH_RETRIEVAL_CASES'}={}){
  integrity();const method=state.methods.find(x=>x.id===methodId);if(!method)throw Error('V830_METHOD_NOT_FOUND');
  if(!Array.isArray(cases)||cases.length<8||cases.length>250||!safe(datasetId,140)||!timestamp(createdBefore))throw Error('V830_HELDOUT_DATASET_REQUIRED');
  if(cases.some(x=>!safe(x.query,300)||!timestamp(x.asOf)||!Array.isArray(x.relevantIds)||!Array.isArray(x.records)))throw Error('V830_HELDOUT_CASE_INVALID');
  const datasetHash=digest({cases,datasetId,createdBefore});const prior=state.experiments.some(x=>x.datasetId===datasetId||x.datasetHash===datasetHash);
  const base={maxItems:3,minScore:0.1},proposed={...base};if(method.change.kind==='MEMORY_RETRIEVAL_MIN_SCORE')proposed.minScore=method.change.value;else proposed.maxItems=method.change.value;
  let baseHits=0,nextHits=0,baseRetrieved=0,nextRetrieved=0,totalLabels=0,leak=0;
  for(const c of cases){if(Date.parse(c.asOf)<Date.parse(createdBefore))throw Error('V830_HELDOUT_LABELS_POSTDATE_DECISION');
   const ids=new Set(c.relevantIds),original=chosen(c.records,c.query,c.asOf,base),candidate=chosen(c.records,c.query,c.asOf,proposed);
   baseHits+=original.filter(x=>ids.has(x)).length;nextHits+=candidate.filter(x=>ids.has(x)).length;
   baseRetrieved+=original.length;nextRetrieved+=candidate.length;totalLabels+=ids.size;
   for(const id of candidate){const r=c.records.find(x=>x.id===id);if(!r||Date.parse(r.availableAt)>Date.parse(c.asOf)||Date.parse(r.recordedAt)>Date.parse(c.asOf))leak++;}
  }
  const metrics=(hits,retrieved)=>({precision:retrieved?hits/retrieved:null,recall:totalLabels?hits/totalLabels:null,benefit:hits-Math.max(0,retrieved-hits),hits,retrieved});
  const b=metrics(baseHits,baseRetrieved),n=metrics(nextHits,nextRetrieved);
  const outcome={id:crypto.randomUUID(),methodId,datasetId,datasetHash,source,cases:cases.length,createdBefore,at:new Date(now()).toISOString(),baseline:b,candidate:n,
   leakageViolations:leak,holdoutReused:prior,
   verdict:prior?'CONTAMINATED_REUSED_HOLDOUT':leak?'INVALID_LEAKAGE':n.benefit>b.benefit&&n.recall!==null&&n.recall>=b.recall?'RESEARCH_RETRIEVAL_IMPROVED_ON_LABELED_CASES':'NO_DEMONSTRATED_IMPROVEMENT',
   note:'Measures evidence retrieval on supplied labeled cases, not market forecasting or trading returns. Labels and independence require separate audit.'};
  const e=row(outcome);state.experiments.push(e);commit('METHOD_RETRIEVAL_EXPERIMENT',e.id,{methodId,verdict:e.verdict,datasetHash});return clone(e);
 }
 function reviewMethod({methodId,experimentId,approval}={}){
  integrity();const method=state.methods.find(x=>x.id===methodId),e=state.experiments.find(x=>x.id===experimentId&&x.methodId===methodId);
  if(!method||!e)throw Error('V830_METHOD_EVIDENCE_REQUIRED');if(approval!=='APPROVE RESEARCH METHOD ONLY')throw Error('V830_OWNER_METHOD_APPROVAL_REQUIRED');
  if(e.verdict!=='RESEARCH_RETRIEVAL_IMPROVED_ON_LABELED_CASES')throw Error('V830_METHOD_NOT_VALIDATED');
  if(method.status==='APPROVED')return {duplicate:true,method:clone(method)};
  // Replace the historical proposal by new versioned record, preserving old hash-chain events.
  const approved=row({...Object.fromEntries(Object.entries(method).filter(([k])=>k!=='hash')),id:crypto.randomUUID(),supersedes:method.id,status:'APPROVED',experimentId,approvedAt:new Date(now()).toISOString()});
  state.methods.push(approved);/* older proposal remains immutable */
  /* appended approval record carries the reviewed method's exact parameters */
  /* replaced legacy duplicate approval candidate: */
  commit('METHOD_APPROVED',methodId,{experimentId,scope:'RESEARCH_MEMORY_RETRIEVAL_ONLY',modelWeightsUnchanged:true,financialAuthorityUnchanged:true});
  return {approved:true,method:clone(approved),scope:'RESEARCH_ONLY_NO_PRODUCTION_CODE_CHANGE'};
 }
 function status(){return {format:FORMAT,integrity:integrity(),records:state.records.length,experiments:state.experiments.length,methods:state.methods.length,
  latestRecords:state.records.slice(-15).reverse().map(clone),recentExperiments:state.experiments.slice(-10).reverse().map(clone),methodProposals:state.methods.slice(-20).reverse().map(clone),modelWeightsModified:false,financialAuthority:false};}
 return {add,search,proposeMethod,compare,reviewMethod,status,integrity,file};
}
module.exports={create,relevance,digest,TYPES,STATUSES};
