"use strict";
/** GD03 / Directive 022. Independent deterministic data gate and Hale incident journal.
 * Does not impersonate a model completion. This service has NO trading or production-edit authority.
 * The persisted journal is local tamper-evident SHA-256, not externally attested.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {write}=require('../persistJSON');
const sha=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const copy=value=>structuredClone(value);
const iso=ms=>new Date(ms).toISOString();
const text=(v,n=250)=>typeof v==='string'?v.trim().slice(0,n):'';
const FORMAT='gd03-integrity-hale-v022-1';
const RULES=Object.freeze({
 PERPETUAL_MARKET:{maxAgeMs:30000,providers:['Hyperliquid','Hyperliquid public API','Hyperliquid API','Hyperliquid public perpetuals']},
 SPOT_MARKET:{maxAgeMs:90000,providers:['Coinbase Exchange','Coinbase','Kraken']},
 ECONOMIC_RELEASE:{maxAgeMs:45*86400000,providers:['BLS','Federal Reserve','BEA','US Treasury']}
});
function validateObservation(row,{now=Date.now(),rules=RULES}={}){
 const errors=[],kind=text(row?.kind,45),rule=rules[kind];
 if(!rule)errors.push('UNAPPROVED_SOURCE_CLASS');
 if(!row||typeof row!=='object'||Array.isArray(row))return {status:'BLOCKED',reasons:['INVALID_OBSERVATION'],maxAgeMs:null};
 const provider=text(row.provider,90);
 if(rule&&!rule.providers.includes(provider))errors.push('UNAPPROVED_PROVIDER');
 if(!/^[A-Z]{2,8}$/.test(text(row.symbol,20)))errors.push('INVALID_SYMBOL');
 if(!/^[a-f\d]{64}$/i.test(text(row.sourceDigest,100)))errors.push('SOURCE_DIGEST_MISSING_OR_INVALID');
 const time=Date.parse(row.observedAt),retrieved=Date.parse(row.retrievedAt);
 if(!Number.isFinite(time)||!Number.isFinite(retrieved))errors.push('TIMESTAMP_INVALID');
 else{
  if(time>now+5000||retrieved>now+5000)errors.push('FUTURE_TIMESTAMP');
  if(retrieved+5000<time)errors.push('RETRIEVED_BEFORE_OBSERVATION');
  if(rule&&(now-time>rule.maxAgeMs||now-retrieved>rule.maxAgeMs))errors.push('STALE_DATA');
 }
 if(kind!=='ECONOMIC_RELEASE'&&(!Number.isFinite(row.value)||row.value<=0))errors.push('INVALID_MARKET_VALUE');
 if(kind==='ECONOMIC_RELEASE'&&!Number.isFinite(row.value))errors.push('INVALID_ECONOMIC_VALUE');
 if(row.reportedStatus&&row.reportedStatus!=='VERIFIED')errors.push('SOURCE_NOT_VERIFIED');
 return {status:errors.length?'BLOCKED':'VERIFIED',reasons:errors,maxAgeMs:rule?.maxAgeMs||null,validatedAt:iso(now)};
}
function create({directory,now=Date.now,onIssue=null,rules=RULES}={}){
 if(!directory)throw Error('V022_INTEGRITY_DIRECTORY_REQUIRED');
 const file=path.join(directory,'integrity-hale-v022.json');
 const fresh=()=>({format:FORMAT,evidence:[],incidents:[],events:[]});
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):fresh();
 const state=()=>({evidence:db.evidence,incidents:db.incidents});
 function verify(){
  if(fs.existsSync(file)&&sha(JSON.parse(fs.readFileSync(file,'utf8')))!==sha(db))throw Error('V022_HALE_DISK_CHANGED');
  if(db.format!==FORMAT||!Array.isArray(db.evidence)||!Array.isArray(db.incidents)||!Array.isArray(db.events))throw Error('V022_HALE_SCHEMA_INVALID');
  let prev='GENESIS';for(const [i,e] of db.events.entries()){
   const {hash,...body}=e;
   if(e.seq!==i+1||e.prev!==prev||hash!==sha(body))throw Error('V022_HALE_AUDIT_TAMPERED');prev=e.hash;
  }
  if(db.events.length&&db.events.at(-1).stateHash!==sha(state()))throw Error('V022_HALE_STATE_TAMPERED');
  for(const x of [...db.evidence,...db.incidents]){const {digest,...body}=x;if(digest!==sha(body))throw Error('V022_HALE_RECORD_TAMPERED');}
  return true;
 }
 verify();
 function persist(type,ref,detail={}){
  const event={seq:db.events.length+1,at:iso(now()),prev:db.events.at(-1)?.hash||'GENESIS',type,ref,detail:copy(detail),stateHash:sha(state())};
  event.hash=sha(event);db.events.push(event);fs.mkdirSync(directory,{recursive:true});write(file,db);
 }
 function seal(row){return {...row,digest:sha(row)};}
 function inspect(input,{context='RESEARCH',relatedId=null}={}){
  verify();const raw={kind:text(input?.kind,40),provider:text(input?.provider,90),symbol:text(input?.symbol,15),
   sourceDigest:text(input?.sourceDigest,100),observedAt:text(input?.observedAt,60),retrievedAt:text(input?.retrievedAt,60),
   value:input?.value,reportedStatus:text(input?.reportedStatus||'VERIFIED',30)};
  const key=sha(raw);const prior=db.evidence.find(x=>x.id===key);if(prior)return copy(prior);
  const decision=validateObservation(raw,{now:now(),rules});
  // Compare independent contemporaneous providers where two approved sources exist.
  // A conflict blocks the new observation and records a Hale investigation; it does
  // not overwrite or retrospectively rewrite earlier original evidence.
  if(decision.status==='VERIFIED'&&raw.kind!=='ECONOMIC_RELEASE'){
   const peer=db.evidence.find(x=>x.decision==='VERIFIED'&&x.kind===raw.kind&&x.symbol===raw.symbol&&
     x.provider!==raw.provider&&Math.abs(Date.parse(x.observedAt)-Date.parse(raw.observedAt))<=60000&&
     Number.isFinite(x.value)&&Math.abs(raw.value/x.value-1)>.02);
   if(peer){decision.status='BLOCKED';decision.reasons.push('MATERIAL_CROSS_SOURCE_CONFLICT');}
  }
  if(db.evidence.length>=1500)throw Error('V022_HALE_EVIDENCE_CAPACITY_REVIEW_REQUIRED');
  // A directly supplied quotation is never trusted merely because a caller says VERIFIED.
  const row=seal({id:key,source:'CAPTURED_PROVIDER_CLAIM_UNTIL_PROVEN_IN_SOURCE_LOG',...raw,
   decision:decision.status,reasons:decision.reasons,checkedAt:decision.validatedAt,context:text(context,45),relatedId:text(relatedId,128)||null});
  db.evidence.push(row);
  if(decision.status==='BLOCKED'){
   const issue=seal({id:'hale-'+key.slice(0,24),evidenceId:key,openedAt:iso(now()),status:'OPEN',
    assignedTo:'Officer Hale',assessment:'DETERMINISTIC_VALIDATION',reasons:decision.reasons,context:text(context,45),relatedId:text(relatedId,128)||null,
    action:'BLOCK_DEPENDENT_DECISIONS',referral:null});db.incidents.push(issue);
  }
  persist(decision.status==='BLOCKED'?'SOURCE_REJECTED_HALE_INCIDENT':'SOURCE_CHECK_PASSED',key,{decision:decision.status,reasons:decision.reasons});
  return copy(row);
 }
 function incident(id){verify();return copy(db.incidents.find(x=>x.id===id)||null);}
 function examine(id){verify();const old=db.incidents.find(x=>x.id===id);if(!old)throw Error('V022_HALE_INCIDENT_NOT_FOUND');
  if(old.status==='DETERMINISTICALLY_ASSESSED'||old.status==='REFERRED')return copy(old);
  const evidence=db.evidence.find(x=>x.id===old.evidenceId);if(!evidence||evidence.decision!=='BLOCKED')throw Error('V022_HALE_INVALID_OR_MISSING_SOURCE');
  const next=seal({...Object.fromEntries(Object.entries(old).filter(([k])=>k!=='digest')),
   status:'DETERMINISTICALLY_ASSESSED',assessment:'INDEPENDENT_RULE_ENGINE_NOT_LLM_HALE',assessedAt:iso(now()),
   findings:`The validated source check rejected ${evidence.kind} for ${old.reasons.join(', ')}. No model investigation or causal software attribution is implied.`});
  db.incidents[db.incidents.indexOf(old)]=next;persist('HALE_DETERMINISTIC_ASSESSMENT',id,{reasons:old.reasons});return copy(next);
 }
 function refer(id,{softwareEvidence=[]}={}){
  verify();const previous=db.incidents.find(x=>x.id===id);
  if(!previous||previous.status!=='DETERMINISTICALLY_ASSESSED')throw Error('V022_HALE_ASSESSMENT_REQUIRED');
  if(!Array.isArray(softwareEvidence)||!softwareEvidence.some(x=>/^test:[a-zA-Z0-9_.:-]{6,120}$/.test(x)))throw Error('V022_HALE_SOFTWARE_DEFECT_REPRODUCTION_REQUIRED');
  if(typeof onIssue!=='function')throw Error('V022_HALE_JARVIS_UNAVAILABLE');
  const issue=onIssue({title:'Investigate independently verified data-integrity software defect',
   description:'Hale escalation from deterministic incident '+id+'; reproduce and isolate root cause. Provider outages alone do not prove faulty code.',
   priority:92,evidence:[previous.evidenceId,...softwareEvidence],risk:'REVIEW_REQUIRED'});
  if(!issue?.id)throw Error('V022_HALE_JARVIS_ISSUE_UNCONFIRMED');
  const next=seal({...Object.fromEntries(Object.entries(previous).filter(([k])=>k!=='digest')),status:'REFERRED',referral:{jarvisIssueId:issue.id,at:iso(now()),evidence:copy(softwareEvidence)}});
  db.incidents[db.incidents.indexOf(previous)]=next;persist('HALE_ISSUE_REFERRED_TO_JARVIS',id,{jarvisIssueId:issue.id});return copy(next);
 }
 function checked(id){verify();const e=db.evidence.find(x=>x.id===id);return e?copy(e):null;}
 function gate(ids){verify();if(!Array.isArray(ids)||ids.length===0)return {status:'BLOCKED',reason:'NO_VALIDATED_EVIDENCE'};
  const missing=ids.filter(x=>!db.evidence.some(y=>y.id===x&&y.decision==='VERIFIED'&&validateObservation(y,{now:now(),rules}).status==='VERIFIED'));
  return missing.length?{status:'BLOCKED',reason:'UNVERIFIED_OR_STALE_EVIDENCE',missing}:{status:'PASS',checked:ids.length};
 }
 function status(){verify();return {name:'Officer Hale — deterministic integrity oversight',mode:'RULE_BASED_NO_UNVERIFIED_MODEL_CLAIMS',
  evidence:db.evidence.slice(-100).reverse().map(copy),incidents:db.incidents.slice(-100).reverse().map(copy),
  counters:{verified:db.evidence.filter(x=>x.decision==='VERIFIED').length,rejected:db.evidence.filter(x=>x.decision==='BLOCKED').length,open:db.incidents.filter(x=>x.status==='OPEN').length},
  liveIndependentHermesHale:'NOT_VERIFIED',financialAuthority:'NONE',revision:'GD03-D022'};}
 function referralIds(){return db.incidents.filter(i=>i.status==='REFERRED'&&i.referral?.jarvisIssueId).map(i=>i.referral.jarvisIssueId);}
 return {inspect,checked,gate,incident,examine,refer,status,verify,file,referralIds};
}
module.exports={create,validateObservation,RULES};
