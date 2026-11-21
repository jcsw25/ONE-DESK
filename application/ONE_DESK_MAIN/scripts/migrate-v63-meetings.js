'use strict';
// Owner-initiated, archive-only import from a prior Luna Desk installation.
// Never imports tickets, settings, credentials, agent sessions, paper orders or chat private keys.
const fs=require('node:fs'),path=require('node:path');
const {validateRecord}=require('../nexus/institution/investmentCommitteeV60');
const target=path.join(__dirname,'..','nexus','data','investment-committee-v60','records');
let old=process.argv[2];
if(!old){
 const base=path.resolve(__dirname,'..','..');
 const guesses=['LunaDesk_Studio_v6_2','LunaDesk_Studio_v6_1','LunaDesk_Studio_v6_0'].map(x=>path.join(base,x,'LunaDesk_MAIN'));
 old=guesses.find(p=>fs.existsSync(path.join(p,'nexus','data','investment-committee-v60','records')));
 if(!old){console.error('No prior installation auto-detected. Drag the OLD LunaDesk_MAIN folder onto MIGRATE_PREVIOUS_MEETINGS.bat, or run: node scripts\\migrate-v63-meetings.js C:\\path\\to\\OLD\\LunaDesk_MAIN');process.exitCode=2;process.exit();}
}
old=path.resolve(old.replace(/^"|"$/g,''));if(path.basename(old)!=='LunaDesk_MAIN'&&fs.existsSync(path.join(old,'LunaDesk_MAIN')))old=path.join(old,'LunaDesk_MAIN');
const source=path.join(old,'nexus','data','investment-committee-v60','records');
if(!fs.existsSync(source)||!fs.statSync(source).isDirectory()||path.resolve(source)===path.resolve(target)){console.error('Invalid/different old meeting records folder required. No changes made.');process.exitCode=2;process.exit();}
fs.mkdirSync(target,{recursive:true});let copied=0,existing=0,invalid=0;
for(const filename of fs.readdirSync(source)){
 if(!/^committee-\d+-[a-f0-9]{8}\.json$/.test(filename))continue;
 try{const oldPath=path.join(source,filename),obj=JSON.parse(fs.readFileSync(oldPath,'utf8'));validateRecord(obj);
  if(obj.id+'.json'!==filename)throw Error('Filename does not match record ID');
  try{fs.copyFileSync(oldPath,path.join(target,filename),fs.constants.COPYFILE_EXCL);copied++;}catch(e){if(e.code==='EEXIST')existing++;else throw e;}
 }catch(e){invalid++;console.warn('Skipped invalid record:',filename,e.message);}
}
console.log('MEETING ARCHIVE MIGRATION: copied',copied,'| already present',existing,'| invalid skipped',invalid);
console.log('No scheduler preferences, credentials, private chats or paper trades were copied.');
if(invalid)process.exitCode=1;
