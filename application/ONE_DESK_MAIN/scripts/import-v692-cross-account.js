'use strict';
/** Copy-only migration of v6.9.1's independent paper cross-account data.
 * Never copies credentials and NEVER overwrites existing destination.
 * Independently verifies the source journal hash chain before copying.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
function resolveMain(input){const candidates=[input,path.join(input,'LunaDesk_MAIN')];for(const c of candidates){const p=path.resolve(c);if(fs.existsSync(path.join(p,'nexus','terminalPaperV691.js')))return p;}throw Error('Select an existing LunaDesk_MAIN folder containing nexus/terminalPaperV691.js');}
function verifyOld(file){const db=JSON.parse(fs.readFileSync(file,'utf8'));if(![1,2].includes(db.schema)||!Number.isFinite(db.balanceUsd)||!Array.isArray(db.events)||!db.positions||!Array.isArray(db.orders))throw Error('Invalid original paper ledger');let prev='GENESIS';for(const e of db.events){if(e.prev!==prev||e.hash!==hash({prev:e.prev,id:e.id,at:e.at,kind:e.kind,data:e.data}))throw Error('Original journal hash mismatch; nothing copied');prev=e.hash;}return {schema:db.schema,balanceUsd:db.balanceUsd,openPositions:Object.keys(db.positions).length,events:db.events.length,lastHash:prev};}
function migrate(oldPath,newPath,{dryRun=false}={}){
 const oldMain=resolveMain(oldPath),newMain=resolveMain(newPath);if(oldMain===newMain)throw Error('Source and destination must be different folders');
 const source=path.join(oldMain,'nexus/data/terminal-v691'),dest=path.join(newMain,'nexus/data/terminal-v691'),ledger=path.join(source,'ledger.json'),target=path.join(dest,'ledger.json');
 if(!fs.existsSync(ledger))throw Error('Old folder has no terminal-v691/ledger.json to migrate');
 if(fs.existsSync(target))throw Error('Destination ledger exists. No overwrite permitted; preserve both and reconcile separately.');
 const info=verifyOld(ledger),size=fs.statSync(ledger).size;if(size>50*1024*1024)throw Error('Original ledger too large; manual review required');
 if(!dryRun){fs.mkdirSync(dest,{recursive:true});fs.copyFileSync(ledger,target,fs.constants.COPYFILE_EXCL);const oldWork=path.join(source,'agent-work.json'),newWork=path.join(dest,'agent-work.json');if(fs.existsSync(oldWork)&&!fs.existsSync(newWork)&&fs.statSync(oldWork).size<10*1024*1024){const work=JSON.parse(fs.readFileSync(oldWork,'utf8'));if(work.schema===1&&Array.isArray(work.jobs))fs.copyFileSync(oldWork,newWork,fs.constants.COPYFILE_EXCL);}}
 return {dryRun,from:ledger,to:target,...info,result:dryRun?'READY_TO_COPY':'COPIED_NOT_OVERWRITTEN',restartSafety:'new server disarms paper mode and migrates schema1 to schema2; balances and history preserved'};
}
if(require.main===module){try{const args=process.argv.slice(2),src=args.find(a=>a!=='--dry-run'),dst=args.filter(a=>a!=='--dry-run')[1];if(!src||!dst)throw Error('Usage: node scripts/import-v692-cross-account.js OLD_LunaDesk_MAIN NEW_LunaDesk_MAIN [--dry-run]');console.log(JSON.stringify(migrate(src,dst,{dryRun:args.includes('--dry-run')}),null,2));}catch(e){console.error('IMPORT BLOCKED: '+e.message);process.exitCode=1;}}
module.exports={migrate,verifyOld};
