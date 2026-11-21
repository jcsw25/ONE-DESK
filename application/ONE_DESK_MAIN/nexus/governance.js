'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {DatabaseSync}=require('node:sqlite');
const roster=require('./boardProfiles');
const names=roster.map(p=>p.name);
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
function redact(value){
 if(Array.isArray(value))return value.map(redact);
 if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,/password|secret|authorization|api.?key|access.?token|owner.?token/i.test(k)?'[REDACTED]':redact(v)]));
 if(typeof value==='string')return value.replace(/Bearer\s+[\w.\-]+/gi,'Bearer [REDACTED]').replace(/\bsk-[\w-]{12,}/g,'[REDACTED]').replace(/([?&](?:api_key|token|key)=)[^&\s]+/gi,'$1[REDACTED]');
 return value;
}
function create({directory,ownerDirectory=path.join(directory,'owner'),now=Date.now}={}){
 fs.mkdirSync(directory,{recursive:true});fs.mkdirSync(ownerDirectory,{recursive:true});
 const secretFile=path.join(ownerDirectory,'credentials.json'),checkpointFile=path.join(ownerDirectory,'checkpoint.json');
 const dbFile=path.join(directory,'ledger.sqlite');
 if(!fs.existsSync(secretFile)){
  if(fs.existsSync(dbFile))throw Error('Signing credentials missing; refusing to replace them');
  fs.writeFileSync(secretFile,JSON.stringify({signingKey:crypto.randomBytes(32).toString('hex'),ownerToken:crypto.randomBytes(32).toString('hex')}),{flag:'wx',mode:0o600});
 }
 const credentials=JSON.parse(fs.readFileSync(secretFile,'utf8'));
 const db=new DatabaseSync(dbFile);db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS events(seq INTEGER PRIMARY KEY, id TEXT UNIQUE NOT NULL, kind TEXT NOT NULL, scope TEXT NOT NULL, actor TEXT NOT NULL, body TEXT NOT NULL, previous TEXT NOT NULL, digest TEXT NOT NULL, signature TEXT NOT NULL);');
 const listeners=new Set();let healthy=true,head=null;
 const sign=digest=>crypto.createHmac('sha256',credentials.signingKey).update(digest).digest('hex');
 function verify(){
  let previous='GENESIS',last=null;
  for(const row of db.prepare('SELECT * FROM events ORDER BY seq').iterate()){
   const digest=hash(JSON.stringify([row.seq,row.id,row.kind,row.scope,row.actor,row.body,row.previous]));
   if(row.previous!==previous||digest!==row.digest||sign(digest)!==row.signature){healthy=false;throw Error('Ledger integrity failure at sequence '+row.seq);}
   previous=digest;last=row;
  }
  if(fs.existsSync(checkpointFile)){
   const checkpoint=JSON.parse(fs.readFileSync(checkpointFile,'utf8'));
   const row=db.prepare('SELECT digest FROM events WHERE seq=?').get(checkpoint.seq);
   if(!row||row.digest!==checkpoint.digest||sign(checkpoint.digest)!==checkpoint.signature){healthy=false;throw Error('Ledger checkpoint mismatch or truncation');}
  }
  healthy=true;head=last;return {healthy:true,entries:last?.seq||0,head:last?.digest||null};
 }
 try{verify();}catch(error){db.close();throw error;}
 function append(kind,actor,scope,data,{id='ev-'+crypto.randomUUID()}={}){
  if(!healthy)throw Error('Ledger unavailable after integrity failure');
  const existing=db.prepare('SELECT * FROM events WHERE id=?').get(id);if(existing)return decode(existing);
  const body=JSON.stringify({at:now(),...redact(data)}),seq=(head?.seq||0)+1,previous=head?.digest||'GENESIS';
  const digest=hash(JSON.stringify([seq,id,kind,scope,actor,body,previous])),signature=sign(digest);
  db.prepare('INSERT INTO events VALUES(?,?,?,?,?,?,?,?,?)').run(seq,id,kind,scope,actor,body,previous,digest,signature);
  head={seq,id,kind,scope,actor,body,previous,digest,signature};
  require('./persistJSON').write(checkpointFile,{seq,digest,signature});
  const record=decode(head);for(const listener of listeners)try{listener(record);}catch{}return record;
 }
 function decode(row){return row?{...JSON.parse(row.body),id:row.id,seq:row.seq,kind:row.kind,scope:row.scope,actor:row.actor}:null;}
 function allowed(record,agent,scope){
  if(!record||!names.includes(agent))return false;
  if(record.scope.startsWith('private:'))return scope===record.scope&&record.scope==='private:'+agent;
  return record.scope==='shared'&&(record.recipients?.includes(agent)||record.actor===agent||record.kind==='roster'||record.kind==='task'||record.kind==='evidence');
 }
 function read(id,agent,scope){const record=decode(db.prepare('SELECT * FROM events WHERE id=?').get(id));return allowed(record,agent,scope)?record:null;}
 function permission(agent,operation){
  if(!names.includes(agent))throw Error('Unknown agent');
  const row=db.prepare("SELECT * FROM events WHERE kind='permission' AND actor=? ORDER BY seq DESC LIMIT 1").get(agent);
  const policy=row?JSON.parse(row.body):{tier:0,detained:false};
  // Fail closed if a crash occurred between a signed Warden ruling and the associated
  // permission update. Owner overrides written after the ruling remain authoritative.
  for(const record of db.prepare("SELECT body FROM events WHERE kind='conduct_ruling' AND seq>? ORDER BY seq").iterate(row?.seq||0)){
   const ruling=JSON.parse(record.body);
   if(ruling.agent===agent && ruling.finding==='sustained' && ruling.sentence?.tier>policy.tier){
    policy.tier=ruling.sentence.tier;policy.detained=ruling.sentence.tier>=3;
    policy.reason='Pending permission sync after signed ruling';
   }
  }
  const restricted=policy.detained||policy.tier>=3;
  const denied=operation==='trade'||policy.tier===4||
   (restricted&&operation!=='warden_response')||
   (policy.tier===2&&['assign','publish','message'].includes(operation));
  if(denied){append('permission_denied',agent,'owner',{operation,policy});throw Error('Permission denied: '+operation+' for '+agent);}
  return policy;
 }
 function message({id,sender,to='Board',text,scope='shared',at,validation,legacy=false}){
  const recipients=scope.startsWith('private:')?['Human',scope.slice(8)]:[...names,'Human'];
  return append('message',sender,scope,{to,text,recipients,sourceAt:at,validation:validation||{status:legacy?'legacy_unverified':'unverified'},legacy},{id:id?'msg-'+id:undefined});
 }
 function evidence(agent,scope,tool,result){return append('evidence',agent,scope,{tool,result,recipients:scope==='shared'?names:[agent],verification:'Source retrieval only; semantic support not established'});}
 async function tool(agent,scope,name,argument,execute){
  permission(agent,['message_log_lookup','roster_lookup','task_lookup','evidence_lookup'].includes(name)?'lookup':'tool');
  const call=append('tool_call',agent,scope,{tool:name,argument,recipients:scope==='shared'?names:[agent]});
  try{
   const result=await execute(),record=evidence(agent,scope,name,result);
   append('tool_result',agent,scope,{callId:call.id,evidenceId:record.id,status:result?.blocked||result?.unavailable?'unavailable':'returned',recipients:scope==='shared'?names:[agent]});
   return result&&typeof result==='object'&&!Array.isArray(result)?{...result,evidence_id:record.id}:{result,evidence_id:record.id};
  }catch(error){append('tool_result',agent,scope,{callId:call.id,status:'unavailable',error:error.message,recipients:scope==='shared'?names:[agent]});throw error;}
 }
 function lookup(agent,scope,toolName,argument=''){
  permission(agent,'lookup');
  if(toolName==='roster_lookup')return {records:roster.filter(p=>!argument||p.name.toLowerCase().includes(String(argument).toLowerCase())).map(p=>({name:p.name,role:p.role,evidence_id:append('roster','System','shared',{name:p.name,role:p.role},{id:'roster-'+hash(p.name+'|'+p.role)}).id}))};
  if(toolName==='evidence_lookup')return {record:read(String(argument),agent,scope),answer_status:read(String(argument),agent,scope)?'answered':'no_record'};
  const kind=toolName==='message_log_lookup'?'message':toolName==='task_lookup'?'task':null;if(!kind)throw Error('Unknown lookup tool');
  const query=String(argument).slice(0,220).toLowerCase(),words=query.match(/[a-z0-9-]{3,}/g)||[];
  const records=[],seenTasks=new Set();
  for(const row of db.prepare('SELECT * FROM events WHERE kind=? ORDER BY seq DESC LIMIT 5000').iterate(kind)){
   const item=decode(row);if(!allowed(item,agent,scope))continue;
   if(kind==='task'){if(seenTasks.has(item.task?.id))continue;seenTasks.add(item.task?.id);}
   if(!words.length||words.some(w=>JSON.stringify(item).toLowerCase().includes(w))){
    if(kind==='message')records.push({...item,text:String(item.text||'').slice(0,1600),truncated:String(item.text||'').length>1600});
    else{const t=item.task||{};records.push({...item,task:{id:t.id,owner:t.owner,status:t.status,objective:String(t.objective||t.question||'').slice(0,600),blocker:String(t.blocker||t.blockedReason||'').slice(0,400),nextAction:String(t.nextAction||'').slice(0,400)},truncated:true});}
   }
   if(records.length>=12)break;
  }
  return {answer_status:records.length?'answered':'no_record',records,limitation:'Scoped keyword lookup; at most 12 results from the most recent 5000 records. No match does not prove an event never happened.'};
 }
 function validate(agent,scope,output){
  const statuses=['answered','no_record','unavailable','unknown'],errors=[],missing=[],nonexistent=[],claims=[];
  if(!statuses.includes(output?.answer_status))errors.push('answer_status must be answered, no_record, unavailable or unknown');
  if(!Array.isArray(output?.claims)||output.claims.length>20)errors.push('claims must be an array of at most 20 claims');
  for(const claim of Array.isArray(output?.claims)?output.claims:[]){
   if(typeof claim.text!=='string'||!claim.text.trim()||!['fact','interaction','status','opinion'].includes(claim.type)||!Number.isFinite(claim.confidence)||claim.confidence<0||claim.confidence>100){errors.push('Invalid claim text, type or confidence');continue;}
   let status='opinion';
   if(claim.type!=='opinion'){
    if(!claim.evidence_id){missing.push(claim.text);status='UNVERIFIED';}
    else {const source=read(claim.evidence_id,agent,scope);if(!source){nonexistent.push(claim.evidence_id);status='REJECTED';}else if(claim.type==='interaction'&&source.kind!=='message'){errors.push('Interaction claims require a message ID');status='UNVERIFIED';}else status='SOURCE_PRESENT_REVIEW_REQUIRED';}
   }
   claims.push({...claim,verification:status});
  }
  if(output?.answer_status==='answered'&&!claims.length&&String(output.text||output.explanation||'').trim())errors.push('An answered response needs claims; use opinion for interpretation');
  return {status:nonexistent.length?'rejected':errors.length||missing.length?'UNVERIFIED':claims.some(c=>c.verification==='SOURCE_PRESENT_REVIEW_REQUIRED')?'source_review_required':output.answer_status,errors,missing,nonexistent,claims,eligibleAsDecisionEvidence:false};
 }
 function authenticate(token){return typeof token==='string'&&token.length===credentials.ownerToken.length&&crypto.timingSafeEqual(Buffer.from(token),Buffer.from(credentials.ownerToken));}
 function setPermission(token,agent,policy){if(!authenticate(token))throw Error('Owner authentication required');if(!names.includes(agent)||!Number.isInteger(policy.tier)||policy.tier<0||policy.tier>4||typeof policy.detained!=='boolean')throw Error('Invalid permission policy');return append('permission',agent,'owner',{tier:policy.tier,detained:policy.detained,reason:String(policy.reason||'Owner override').slice(0,700)});}
 // Owner-only access to evidence and conduct events. Nothing here is exposed to agent lookup tools.
 function ownerRecord(token,id){if(!authenticate(token))throw Error('Owner authentication required');return decode(db.prepare('SELECT * FROM events WHERE id=?').get(String(id)));}
 function ownerConductEvents(token){if(!authenticate(token))throw Error('Owner authentication required');return db.prepare("SELECT * FROM events WHERE kind LIKE 'conduct_%' ORDER BY seq ASC").all().map(decode);}
 function ownerReferrals(token){if(!authenticate(token))throw Error('Owner authentication required');return db.prepare("SELECT * FROM events WHERE kind='case_referral' ORDER BY seq ASC").all().map(decode);}
 function ownerActivity(token,{kind='message',actor=null,limit=20000}={}){
  if(!authenticate(token))throw Error('Owner authentication required');
  if(!['message','task','claim_validation','model_output'].includes(kind))throw Error('Unsupported Owner-only activity type');
  if(!Number.isInteger(limit)||limit<1||limit>20000)throw Error('Invalid activity limit');
  const statement=actor ? db.prepare('SELECT * FROM events WHERE kind=? AND actor=? ORDER BY seq DESC LIMIT ?') :
    db.prepare('SELECT * FROM events WHERE kind=? ORDER BY seq DESC LIMIT ?');
  const records=(actor?statement.all(kind,actor,limit+1):statement.all(kind,limit+1)).map(decode);
  return {records:records.slice(0,limit),truncated:records.length>limit};
 }

 function ownerPolicy(token,agent){
  if(!authenticate(token))throw Error('Owner authentication required');
  if(!names.includes(agent))throw Error('Unknown agent');
  const row=db.prepare("SELECT * FROM events WHERE kind='permission' AND actor=? ORDER BY seq DESC LIMIT 1").get(agent);
  const policy=row?{...JSON.parse(row.body),seq:row.seq}:{tier:0,detained:false,seq:0};
  for(const entry of db.prepare("SELECT body FROM events WHERE kind='conduct_ruling' AND seq>? ORDER BY seq").iterate(row?.seq||0)){
   const ruling=JSON.parse(entry.body);
   if(ruling.agent===agent&&ruling.finding==='sustained'&&ruling.sentence?.tier>policy.tier){
    policy.tier=ruling.sentence.tier;policy.detained=ruling.sentence.tier>=3;policy.pendingSync=true;
   }
  }
  return policy;
 }
 return {append,message,evidence,tool,lookup,read,validate,permission,verify,authenticate,setPermission,ownerRecord,ownerConductEvents,ownerReferrals,ownerActivity,ownerPolicy,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},close(){db.close();},ownerEvents(token){if(!authenticate(token))throw Error('Owner authentication required');return db.prepare('SELECT * FROM events ORDER BY seq DESC LIMIT 100').all().map(decode);}};
}
let instance=null;
function init(options){if(instance)throw Error('Governance already initialized');instance=create(options);return instance;}
module.exports={create,init,current:()=>instance,redact};
