'use strict';
/** Explicit, COPY-ONLY migration of user-owned local runtime records. No credentials. */
const fs=require('node:fs'),path=require('node:path');
const FILES=/\.(json|jsonl|ndjson|csv|txt|md|png|jpe?g|webp|gif|pdf)$/i;
const SAFE_TOP=new Set(['hermes-messaging','messenger-groups','community','chats','private-chats','social','notes','research-notes']);
const SAFE_ROOT_FILES=new Set(['agent-activity.json']);
const FORBIDDEN=/(^|[\\/])(\.owner|\.local|node_modules|\.git)([\\/]|$)|\.env$|secret|credential|private_key|api.?key|\.bak$|\.lock$/i;
function resolveOld(old){const candidates=[old,path.join(old,'LunaDesk_MAIN'),path.join(old,'LunaDesk_Studio_v6_9','LunaDesk_MAIN')];for(const r of candidates){const data=path.join(path.resolve(r),'nexus','data');if(fs.existsSync(data)&&fs.statSync(data).isDirectory())return data;}throw Error('Source nexus/data not found. Enter the old LunaDesk_MAIN folder, not its ZIP.');}
function migrate(oldMain,newMain,{dryRun=false}={}){
 const source=resolveOld(oldMain),target=path.join(path.resolve(newMain),'nexus','data');
 if(source===target||source.startsWith(target+path.sep)||target.startsWith(source+path.sep))throw Error('Source and destination must be separate installations');
 let seen=0,copied=0,skipped=0,blocked=0,bytes=0;const reports=[];
 function walk(dir,rel=''){
  for(const e of fs.readdirSync(dir,{withFileTypes:true})){
   if(FORBIDDEN.test(e.name)){blocked++;continue;}
   const from=path.join(dir,e.name),next=path.join(rel,e.name),st=fs.lstatSync(from);
   // Do NOT copy armed/scheduled finance research ledgers or model spending settings.
   // Use IMPORT_GREY_HISTORY_V69.bat for signed committee/paper archives; that
   // validates digests and explicitly disarms the imported paper and scan settings.
   if(!rel&&!((st.isDirectory()&&SAFE_TOP.has(e.name))||(st.isFile()&&SAFE_ROOT_FILES.has(e.name)))){blocked++;continue;}
   if(st.isSymbolicLink()||!st.isFile()&&!st.isDirectory()){blocked++;continue;}
   if(st.isDirectory()){walk(from,next);continue;}
   seen++;if(!FILES.test(e.name)||st.size>25*1024*1024){blocked++;continue;}
   const to=path.join(target,next);if(fs.existsSync(to)){skipped++;reports.push('EXISTS '+next);continue;}
   if(!dryRun){fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to,fs.constants.COPYFILE_EXCL);}
   copied++;bytes+=st.size;reports.push((dryRun?'WOULD COPY ':'COPIED ')+next);
  }
 }
 walk(source);
 return {source,target,dryRun,seen,copied,skipped,blocked,bytes,reports:reports.slice(0,100)};
}
if(require.main===module){try{const args=process.argv.slice(2),source=args.find(x=>x!=='--dry-run'),dest=args.filter(x=>x!=='--dry-run')[1];if(!source||!dest)throw Error('Usage: node scripts/import-v691-history.js OLD_LunaDesk_MAIN NEW_LunaDesk_MAIN [--dry-run]');const result=migrate(source,dest,{dryRun:args.includes('--dry-run')});console.log(JSON.stringify(result,null,2));console.log('Old files are untouched; destination conflicts are skipped. Known credential filenames and finance scheduler files are excluded. Chats can contain sensitive text: do not share this data folder.');}catch(e){console.error('IMPORT FAILED: '+e.message);process.exitCode=1;}}
module.exports={migrate,resolveOld};
