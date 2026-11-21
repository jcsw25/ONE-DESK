'use strict';
/** Read-only validation + opt-in copy-only import of previous Luna Desk runtime history.
 * NEVER instantiates paper engines against the source, which would write on startup.
 * Broker keys, model credentials, tickets and private sessions are excluded by v70 importer.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {importHistory}=require('./import-v70-history');
const {verifyOld}=require('./import-v692-cross-account');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const shaObject=x=>sha(JSON.stringify(x));
function resolveMain(input){for(const p of [input,path.join(input,'LunaDesk_MAIN')]){
 const out=path.resolve(p);if(fs.existsSync(path.join(out,'nexus','terminalPaperV691.js')))return out;
 }throw Error('V705_EXPECTED_LUNADESK_MAIN_DIRECTORY');}
function inspectPerpLedger(file){if(!fs.existsSync(file))return {exists:false};
 const content=fs.readFileSync(file),db=JSON.parse(content);
 if(db.schema!==1||db.account!=='SEPARATE_DERIVATIVES_REFERENCED_PAPER'||!Array.isArray(db.events)||!Array.isArray(db.orders)||!db.positions||!db.observations)throw Error('V705_PERP_LEDGER_SCHEMA_INVALID');
 let prev='GENESIS',expected=db.seedUsd;
 for(const e of db.events){if(e.prev!==prev||e.hash!==shaObject({id:e.id,kind:e.kind,at:e.at,prev:e.prev,data:e.data}))throw Error('V705_PERP_EVENT_CHAIN_INVALID');
  if(e.kind==='OPEN')expected-=e.data.feeUsd;else if(e.kind==='CLOSE'||e.kind==='REDUCE')expected+=e.data.netUsd;prev=e.hash;}
 const stateDigest=shaObject({seedUsd:db.seedUsd,balanceUsd:db.balanceUsd,riskHalt:db.riskHalt,positions:db.positions,orders:db.orders,observations:db.observations});
 if(db.events.length&&db.events.at(-1).stateDigest!==stateDigest)throw Error('V705_PERP_STATE_DIGEST_INVALID');
 if(!Number.isFinite(expected)||Math.abs(expected-db.balanceUsd)>0.015)throw Error('V705_PERP_BALANCE_REPLAY_FAILED');
 return {exists:true,fileSha256:sha(content),balanceUsd:db.balanceUsd,positions:Object.keys(db.positions).length,orders:db.orders.length,events:db.events.length,lastEventHash:prev,readOnly:true};
}
function inspectLifecycle(file){if(!fs.existsSync(file))return {exists:false};const content=fs.readFileSync(file),db=JSON.parse(content);
 if(db.schema!==1||!Array.isArray(db.candidates)||!Array.isArray(db.events))throw Error('V705_LIFECYCLE_SCHEMA_INVALID');
 let prev='GENESIS';for(const e of db.events){if(e.prev!==prev||e.hash!==shaObject({id:e.id,at:e.at,kind:e.kind,prev:e.prev,data:e.data,stateDigest:e.stateDigest}))throw Error('V705_LIFECYCLE_AUDIT_CORRUPT');prev=e.hash;}
 for(const c of db.candidates)if(c.digest!==shaObject(c.original))throw Error('V705_LIFECYCLE_CANDIDATE_CORRUPT');
 if(db.events.length&&db.events.at(-1).stateDigest!==shaObject(db.candidates))throw Error('V705_LIFECYCLE_STATE_CORRUPT');
 return {exists:true,fileSha256:sha(content),candidates:db.candidates.length,events:db.events.length,lastEventHash:prev,readOnly:true};
}
function inspect(main){const data=path.join(main,'nexus','data');const spot=path.join(data,'terminal-v691','ledger.json');let spotResult={exists:false};
 if(fs.existsSync(spot)){verifyOld(spot);const raw=JSON.parse(fs.readFileSync(spot));spotResult={exists:true,fileSha256:sha(fs.readFileSync(spot)),balanceUsd:raw.balanceUsd,events:raw.events?.length,orders:raw.orders?.length,readOnly:true};}
 return {spot:spotResult,derivatives:inspectPerpLedger(path.join(data,'v704-perp-paper','ledger.json')),
  institutional:inspectLifecycle(path.join(data,'v705-institutional-execution','lifecycle.json'))};
}
function runImport(source,target,{dryRun=true}={}){
 const src=resolveMain(source),dst=resolveMain(target);if(src===dst)throw Error('V705_SOURCE_EQUALS_TARGET');
 const srcBefore=inspect(src),dstBefore=inspect(dst);
 const migrated=importHistory(src,dst,{dryRun});const srcAfter=inspect(src),dstAfter=inspect(dst);
 if(JSON.stringify(srcAfter)!==JSON.stringify(srcBefore))throw Error('V705_SOURCE_MUTATED_REFUSE_MIGRATION');
 for(const key of ['spot','derivatives','institutional']){
  if(dstBefore[key].exists&&JSON.stringify(dstAfter[key])!==JSON.stringify(dstBefore[key]))throw Error('V705_EXISTING_DESTINATION_LEDGER_OVERWRITTEN_'+key);
  if(!dstBefore[key].exists&&srcBefore[key].exists&&dstAfter[key].exists&&dstAfter[key].fileSha256!==srcBefore[key].fileSha256)throw Error('V705_NEW_DESTINATION_LEDGER_HASH_MISMATCH_'+key);
 }
 return {dryRun,source:src,destination:dst,migration:migrated,sourceBefore:srcBefore,destinationBefore:dstBefore,destinationAfter:dstAfter,
  security:'Read-only source validation and exclusive copy. No credential, token, Hermes session or private key imported.',
  acceptance:'Owner must compare both balances/positions/orders after startup; backup old installation until accepted.'};
}
if(require.main===module){try{const args=process.argv.slice(2),dryRun=args.includes('--dry-run'),p=args.filter(x=>x!=='--dry-run');
 if(p.length!==2)throw Error('Usage: node scripts/import-v705-history.js OLD_MAIN NEW_MAIN [--dry-run]');console.log(JSON.stringify(runImport(p[0],p[1],{dryRun}),null,2));}
 catch(e){console.error('V705 IMPORT FAILED: '+e.message);process.exitCode=1;}}
module.exports={inspectPerpLedger,inspectLifecycle,inspect,runImport};
