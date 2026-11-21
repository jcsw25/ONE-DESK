'use strict';
/** One-time, owner-run, copy-only import. No default source path. Does not ship private data. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const objectHash=obj=>hash(Buffer.from(JSON.stringify(obj)));
function verifyResearchArchive(rel,src){
 if(rel==='alpha-v708/one-desk-intelligence-v830.json'){
  const data=JSON.parse(fs.readFileSync(src,'utf8'));
  if(data.format!=='one-desk-intelligence-v830-1'||!['records','experiments','methods','events'].every(k=>Array.isArray(data[k])))throw Error('ONE_DESK_LEARNING_SCHEMA_INVALID');
  for(const k of ['records','experiments','methods'])for(const r of data[k]){const {hash:h,...rest}=r;if(h!==objectHash(rest))throw Error('ONE_DESK_LEARNING_RECORD_TAMPERED');}
  let prev='GENESIS';for(const [i,e] of data.events.entries()){const {hash:h,...rest}=e;if(e.ordinal!==i+1||e.prev!==prev||h!==objectHash(rest))throw Error('ONE_DESK_LEARNING_EVENT_TAMPERED');prev=h;}
 }
 if(rel==='alpha-v708/one-desk-autonomy-v830.json'){
  const db=JSON.parse(fs.readFileSync(src,'utf8'));
  if(db.format!=='one-desk-autonomy-v830-1'||!['jobs','observations','proposals','events'].every(k=>Array.isArray(db[k])))throw Error('ONE_DESK_AUTONOMY_SCHEMA_INVALID');
  let prev='GENESIS';for(const [i,e] of db.events.entries()){const {hash:h,...rest}=e;
   if(e.ordinal!==i+1||e.prev!==prev||h!==objectHash(rest))throw Error('ONE_DESK_AUTONOMY_EVENT_TAMPERED');prev=h;}
  if(db.events.length&&db.events.at(-1).stateHash!==objectHash({jobs:db.jobs,mandate:db.mandate,observations:db.observations,proposals:db.proposals,lastTick:db.lastTick}))throw Error('ONE_DESK_AUTONOMY_STATE_TAMPERED');
 }
 if(/^committee-v70\/records\/v70-[a-f0-9-]+\.json$/.test(rel)){
  const row=JSON.parse(fs.readFileSync(src,'utf8'));const {digest,...body}=row;
  if(!row.id||row.format!=='luna-v70-adversarial-committee-1'||digest!==objectHash(body))throw Error('RESEARCH_MEETING_INTEGRITY_FAILED '+rel);
  let prev=null;for(const [i,entry] of (row.audit||[]).entries()){
   const {digest:ed,...erest}=entry;
   if(entry.seq!==i+1||entry.previousDigest!==prev||ed!==objectHash(erest))throw Error('RESEARCH_MEETING_AUDIT_FAILED '+rel);prev=ed;
  }
 }
 if(rel==='v704-perp-paper/ledger.json'){
  const db=JSON.parse(fs.readFileSync(src,'utf8'));
  if(db.schema!==1||db.account!=='SEPARATE_DERIVATIVES_REFERENCED_PAPER'||!Array.isArray(db.events)||!Array.isArray(db.orders)||!db.positions||!db.observations||!Number.isFinite(db.seedUsd)||!Number.isFinite(db.balanceUsd))throw Error('DERIVATIVES_LEDGER_INVALID');
  let prev='GENESIS',expected=db.seedUsd;
  for(const ev of db.events){
   if(ev.prev!==prev||ev.hash!==objectHash({id:ev.id,kind:ev.kind,at:ev.at,prev:ev.prev,data:ev.data}))throw Error('DERIVATIVES_EVENT_CHAIN_INVALID');
   prev=ev.hash;
   if(ev.kind==='OPEN')expected-=ev.data.feeUsd;
   else if(ev.kind==='CLOSE'||ev.kind==='REDUCE')expected+=ev.data.netUsd;
  }
  if(Math.abs(expected-db.balanceUsd)>0.015||!Number.isFinite(expected))throw Error('DERIVATIVES_BALANCE_RECONCILIATION_INVALID');
  if(db.events.length&&db.events.at(-1).stateDigest!==objectHash({seedUsd:db.seedUsd,balanceUsd:db.balanceUsd,riskHalt:db.riskHalt,positions:db.positions,orders:db.orders,observations:db.observations}))throw Error('DERIVATIVES_STATE_HASH_INVALID');
 }
 if(rel==='v705-institutional-execution/lifecycle.json'){
  const db=JSON.parse(fs.readFileSync(src,'utf8'));
  if(db.schema!==1||!Array.isArray(db.candidates)||!Array.isArray(db.events))throw Error('V705_LIFECYCLE_SCHEMA_INVALID');
  let prev='GENESIS';for(const ev of db.events){
   if(ev.prev!==prev||ev.hash!==objectHash({id:ev.id,at:ev.at,kind:ev.kind,prev:ev.prev,data:ev.data,stateDigest:ev.stateDigest}))throw Error('V705_LIFECYCLE_HASH_INVALID');prev=ev.hash;
  }
  if(db.events.length&&db.events.at(-1).stateDigest!==objectHash(db.candidates))throw Error('V705_LIFECYCLE_STATE_INVALID');
  for(const c of db.candidates)if(c.digest!==objectHash(c.original))throw Error('V705_ORIGINAL_CANDIDATE_INVALID');
 }
 if(rel==='v709-portfolio-supervision/journal.json'){
  const db=JSON.parse(fs.readFileSync(src,'utf8'));
  if(db.schema!==1||!['mandates','reviews','jobs','actions','events'].every(k=>Array.isArray(db[k])))throw Error('V709_SUPERVISION_SCHEMA_INVALID');
  const signing={schema:db.schema,createdAt:db.createdAt,mandates:db.mandates,reviews:db.reviews,jobs:db.jobs,actions:db.actions,events:db.events};
  if(db.digest&&db.digest!==objectHash(signing))throw Error('V709_SUPERVISION_JOURNAL_TAMPERED');
  let prev='GENESIS';for(const e of db.events){if(e.prev!==prev||e.hash!==objectHash({id:e.id,at:e.at,kind:e.kind,detail:e.detail,prev:e.prev}))throw Error('V709_SUPERVISION_CHAIN_TAMPERED');prev=e.hash;}
 }
 if(rel==='v810-workflows/journal.json'){
  const db=JSON.parse(fs.readFileSync(src,'utf8'));
  if(db.schema!==1||!Array.isArray(db.records)||!Array.isArray(db.events))throw Error('V810_WORKFLOW_JOURNAL_SCHEMA_INVALID');
  let prev='GENESIS';for(const [i,e] of db.events.entries()){
   if(e.seq!==i+1||e.prev!==prev||e.hash!==objectHash({seq:e.seq,prev:e.prev,at:e.at,type:e.type,workflowId:e.workflowId,details:e.details,stateDigest:e.stateDigest}))throw Error('V810_WORKFLOW_JOURNAL_CHAIN_TAMPERED');
   prev=e.hash;
  }
  if(db.events.length&&db.events.at(-1).stateDigest!==objectHash(db.records))throw Error('V810_WORKFLOW_JOURNAL_STATE_TAMPERED');
 }
 if(rel==='alpha-v708/alpha-journal.json'){
  // Directive 012: existing Alpha archive now includes OPTIONAL institutionally
  // linked source evidence. Verify old and new records without rewriting either.
  const db=JSON.parse(fs.readFileSync(src,'utf8'));
  if(db.format!=='ld-alpha-708-1'||!['strategies','experiments','memory','shadow','outcomes','reviews','events'].every(x=>Array.isArray(db[x]))||
    (db.institutionalEvidence!==undefined&&!Array.isArray(db.institutionalEvidence)))throw Error('V820_ALPHA_ARCHIVE_SCHEMA_INVALID');
  for(const key of ['strategies','experiments','memory','shadow','outcomes','reviews','institutionalEvidence'])for(const x of db[key]||[]){
   const {digest,...record}=x;if(digest!==objectHash(record))throw Error('V820_ALPHA_EVIDENCE_HASH_INVALID '+key);
  }
  let prev='GENESIS';for(const [i,e] of db.events.entries()){
   const {digest,...body}=e;
   if(e.ordinal!==i+1||e.previous!==prev||digest!==objectHash(body))throw Error('V820_ALPHA_EVENT_CHAIN_CORRUPT');prev=digest;
  }
 }
 if(rel==='forecast-journal-v70/journal.json'){
  const db=JSON.parse(fs.readFileSync(src,'utf8'));
  if(db.format!=='luna-v70-forecast-journal-1'||!Array.isArray(db.forecasts)||!Array.isArray(db.outcomes))throw Error('FORECAST_JOURNAL_INVALID');
  for(const name of ['forecasts','outcomes','methodProposals','methodReviews'])for(const event of db[name]||[]){const {digest,...body}=event;if(digest!==objectHash(body))throw Error('FORECAST_JOURNAL_INTEGRITY_FAILED '+name);}
 }
}

const BLOCK=/^\.|(?:^|[-_.])(secret|secrets|token|ticket|credential|password|session|sessions|session-key|gateway|auth)(?:[-_.]|$)/i;
function resolveMain(input){for(const p of [input,path.join(input,'LunaDesk_MAIN')]){const main=path.resolve(p);if(fs.existsSync(path.join(main,'nexus','terminalPaperV691.js')))return main;}throw Error('Expected source/target LunaDesk_MAIN with terminalPaperV691.js');}
function importHistory(source,target,{dryRun=true,maxBytes=250*1024*1024}={}){
 const a=resolveMain(source),b=resolveMain(target);if(a===b)throw Error('SOURCE_EQUALS_DESTINATION');const from=path.join(a,'nexus','data'),to=path.join(b,'nexus','data');if(!fs.existsSync(from))throw Error('SOURCE_HAS_NO_RUNTIME_DATA');
 let copied=0,skipped=0,bytes=0;const changes=[];let checkedLedger=false;
 function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const src=path.join(dir,entry.name),rel=path.relative(from,src).replaceAll('\\','/');if(rel.split('/').some(x=>BLOCK.test(x))||entry.isSymbolicLink()||entry.name==='settings.json'||entry.name==='modelConfig.json'){skipped++;continue;}
  if(entry.isDirectory()){walk(src);continue;}if(!entry.isFile()){skipped++;continue;}const targetFile=path.join(to,rel);if(fs.existsSync(targetFile)){skipped++;continue;}const stat=fs.statSync(src);if(stat.size>50*1024*1024)throw Error('LARGE_PRIVATE_FILE_REQUIRES_MANUAL_REVIEW '+rel);bytes+=stat.size;if(bytes>maxBytes)throw Error('MIGRATION_SIZE_LIMIT_REQUIRES_REVIEW');
  verifyResearchArchive(rel,src);
  if(rel==='terminal-v691/ledger.json'){const verify=require('./import-v692-cross-account').verifyOld;verify(src);checkedLedger=true;}
  if(!dryRun){fs.mkdirSync(path.dirname(targetFile),{recursive:true});fs.copyFileSync(src,targetFile,fs.constants.COPYFILE_EXCL);if(hash(fs.readFileSync(src))!==hash(fs.readFileSync(targetFile)))throw Error('COPY_INTEGRITY_MISMATCH '+rel);}copied++;changes.push(rel);
 }}walk(from);return {dryRun,source:from,destination:to,copied,skipped,bytes,checkedLedger,files:changes.slice(0,200),privacy:'No settings, credentials, tickets or session-key files copied; source never changed; destination never overwritten',warning:'Review migration preview. Reconfigure Hermes separately. Validate cross wallet balance and chat history before retiring the old installation.'};
}
if(require.main===module){try{const args=process.argv.slice(2),dryRun=args.includes('--dry-run'),paths=args.filter(x=>x!=='--dry-run');if(paths.length!==2)throw Error('Usage: node scripts/import-v70-history.js OLD_LunaDesk_MAIN NEW_LunaDesk_MAIN --dry-run [omit --dry-run to copy]');console.log(JSON.stringify(importHistory(paths[0],paths[1],{dryRun}),null,2));}catch(e){console.error('IMPORT BLOCKED: '+e.message);process.exitCode=1;}}
module.exports={importHistory};
