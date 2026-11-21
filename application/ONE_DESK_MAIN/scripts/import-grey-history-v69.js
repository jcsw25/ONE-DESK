'use strict';
/** Explicit, archive-only v6.9 migration. No credentials, sessions, API keys,
 * gateway data or auto-paid schedules. Import source-of-record only.
 * NEVER overwrite existing destination data or mutate original files.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {validateRecord}=require('../nexus/institution/investmentCommitteeV60');
const {verifyRecord}=require('../nexus/institution/prospectivePaperDeskV62');
const {FORMAT:ORIGIN}=require('../nexus/institution/researchOriginationV61');
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const current=path.resolve(__dirname,'..');
function locate(input){if(!input)throw Error('SELECT_PREVIOUS_LUNADESK_MAIN_FOLDER');
 let p=path.resolve(input);if(fs.existsSync(path.join(p,'LunaDesk_MAIN','nexus')))p=path.join(p,'LunaDesk_MAIN');
 if(!fs.existsSync(path.join(p,'nexus','data')))throw Error('NOT_A_PREVIOUS_LUNADESK_MAIN_FOLDER');
 if(p===current)throw Error('SOURCE_AND_DESTINATION_MUST_DIFFER');return p;
}
function validOrigin(v){const {digest,...rest}=v;if(v.format!==ORIGIN||!Array.isArray(v.proposals)||!Array.isArray(v.outcomes)||digest!==hash(rest))throw Error('ORIGINATION_INTEGRITY_INVALID');}
function copyIfAbsent(src,dst,verify,mutate=null){if(!fs.existsSync(src))return 'not-present';if(fs.existsSync(dst))return 'destination-present — left untouched';
 const v=JSON.parse(fs.readFileSync(src,'utf8'));verify(v);if(mutate){mutate(v);const {digest,...rest}=v;v.digest=hash(rest);verify(v);}
 fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,JSON.stringify(v,null,2)+'\n',{flag:'wx'});return 'imported / verified';
}
function run(old,targetRoot=current){const root=locate(old),sr=path.join(root,'nexus','data'),target=path.join(targetRoot,'nexus','data'),result=[];
 const records=path.join(sr,'investment-committee-v60','records'),out=path.join(target,'investment-committee-v60','records');
 let moved=0,existing=0,invalid=0;
 if(fs.existsSync(records))for(const filename of fs.readdirSync(records)){
  if(!/^committee-\d+-[a-f0-9]{8}\.json$/.test(filename))continue;
  try{const raw=fs.readFileSync(path.join(records,filename));const obj=JSON.parse(raw);validateRecord(obj);if(obj.id+'.json'!==filename)throw Error('FILENAME_ID_MISMATCH');
   const dest=path.join(out,filename);if(fs.existsSync(dest)){existing++;continue;}fs.mkdirSync(out,{recursive:true});fs.writeFileSync(dest,raw,{flag:'wx'});moved++;
  }catch(e){invalid++;console.error('Meeting skipped:',filename,String(e.message).slice(0,90));}
 }
 result.push(`MEETINGS: ${moved} imported, ${existing} already present, ${invalid} invalid skipped`);
 const originSrc=path.join(sr,'research-origination-v61','origination.json');const originDst=path.join(target,'research-origination-v61','origination.json');
 result.push('RESEARCH PROPOSALS: '+copyIfAbsent(originSrc,originDst,validOrigin,v=>{v.settings={...v.settings,scanEnabled:false};}));
 const paperSrc=path.join(sr,'prospective-paper-v62','paper-desk.json');const paperDst=path.join(target,'prospective-paper-v62','paper-desk.json');
 result.push('PAPER LEDGER: '+copyIfAbsent(paperSrc,paperDst,verifyRecord,v=>{v.settings={...v.settings,enabled:false,approvedAt:null};}));
 result.push('No Hermes tickets, credentials, conversations, sessions or scheduled paid settings copied. Source remains unchanged. Start the NEW v6.9 server only after import.');
 result.forEach(x=>console.log(x));if(invalid)process.exitCode=1;return result;}
if(require.main===module)try{run(process.argv[2]);}catch(e){console.error('IMPORT BLOCKED:',String(e.message));process.exitCode=1;}
module.exports={run,locate,validOrigin};
