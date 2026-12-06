"use strict";
/**
 * Optional controlled Step 6B live installation. Does NOT touch .owner or data.
 * Requires exact baseline file hashes, offline staging, stopped app, typed INSTALL,
 * backup of all modified files and reversible copy-based deployment.
 */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const os=require('node:os');
const net=require('node:net');
const readline=require('node:readline/promises');
const root=path.resolve(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'STEP6B_INSTALL_FILE_MANIFEST.json'),'utf8'));
const sha=buf=>crypto.createHash('sha256').update(buf).digest('hex');
const expected={...manifest.finalSha256};
const {smoke}=require('./smoke-step6b-installed');
const preferred=path.join(os.homedir(),'OneDrive','Desktop','LunaDesk_MAIN_Hermes_Pilot','LunaDesk_MAIN_HermesGateway_PilotH1A (1)','LunaDesk_MAIN');
function fail(message){throw Error('INSTALL_REFUSED: '+message);}
function same(p,hash){return fs.existsSync(p)&&sha(fs.readFileSync(p))===hash;}
function verifyTarget(target){
 if(path.basename(target).toLowerCase()!=='lunadesk_main')fail('Target must be the installed LunaDesk_MAIN directory.');
 const nex=path.join(target,'nexus');
 for(const item of ['server.js','governanceRuntime.js','public/mission-control.html','public/mission-control.js','.owner/governance/credentials.json'])
  if(!fs.statSync(path.join(nex,item),{throwIfNoEntry:false})?.isFile())fail('Missing expected installed file: '+item);
 if(fs.realpathSync(target)!==path.resolve(target))fail('Target path is redirected; inspect before proceeding.');
 const app=fs.readFileSync(path.join(nex,'server.js'),'utf8');
 if(!app.includes("require('./governanceRuntime').attach(app)")||!app.includes("require('./missionControl').attach(app"))fail('Unexpected server.js layout');
 for(const [relative,hash] of Object.entries(manifest.baselineSha256)){
  const p=path.join(nex,relative);
  if(!same(p,hash))fail('Installed file changed from reviewed v1.3 baseline: '+relative+'; no files modified.');
 }
 for(const relative of manifest.newFiles){if(fs.existsSync(path.join(nex,relative)))fail('Existing Step6B file would be overwritten: '+relative);}
 for(const [relative,hash] of Object.entries(manifest.finalSha256)){
  if(!same(path.join(root,'nexus',relative),hash))fail('Staging source checksum mismatch: '+relative);
 }
 // Load the candidate viewer in an isolated filesystem containing ONLY
 // shipped files, to catch dependencies accidentally satisfied by staging.
 try{smoke({sourceRoot:path.join(root,'nexus'),expectedHashes:manifest.finalSha256});}
 catch(e){fail('Isolated dependency/startup smoke failed: '+e.message);}
 return nex;
}
async function isAppRunning(){return new Promise(resolve=>{const s=net.connect({host:'127.0.0.1',port:3020});
  const done=x=>{s.destroy();resolve(x)};s.setTimeout(1200,()=>done(false));s.once('connect',()=>done(true));s.once('error',()=>done(false));});}
function install(target,{permitRunning=false,forceTest=false}={}){
 const nex=verifyTarget(target);
 const backup=path.join(path.dirname(target),'LunaDesk_STEP6B_BACKUP_'+new Date().toISOString().replace(/[:.]/g,'-'));
 fs.mkdirSync(backup,{recursive:false});
 let touched=[];let installed=[];
 const state={schema:'ld-step6b-rollback-v1',target,files:manifest.touchedFiles,newFiles:manifest.newFiles,installedAt:new Date().toISOString(),expected,originalSha256:manifest.baselineSha256};
 try{
  for(const relative of manifest.touchedFiles){
   const from=path.join(nex,relative);const dest=path.join(backup,relative);
   fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(from,dest);
   if(!same(dest,manifest.baselineSha256[relative]))fail('Failed to verify backup: '+relative);
   touched.push(relative);
  }
  fs.writeFileSync(path.join(backup,'STEP6B_ROLLBACK_MANIFEST.json'),JSON.stringify(state,null,2));
  fs.copyFileSync(path.join(root,'scripts','rollback-step6b.js'),path.join(backup,'rollback-step6b.js'));
  fs.writeFileSync(path.join(backup,'RUN_STEP6B_ROLLBACK.bat'),'@echo off\r\ncd /d "%~dp0"\r\nnode rollback-step6b.js\r\npause\r\n');
  for(const relative of [...manifest.touchedFiles,...manifest.newFiles]){
   const from=path.join(root,'nexus',relative);const to=path.join(nex,relative);
   fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);
   installed.push(relative);
   if(!same(to,manifest.finalSha256[relative]))fail('Failed post-copy verification: '+relative);
  }
  // Verify the same installed viewer bytes independently before reporting success.
  smoke({sourceRoot:nex,expectedHashes:manifest.finalSha256});
  return {backup,installed};
 }catch(e){
  for(const rel of [...installed].reverse()){
   const dest=path.join(nex,rel);
   if(manifest.newFiles.includes(rel)){try{fs.rmSync(dest,{force:true});}catch{}}
   else {try{fs.copyFileSync(path.join(backup,rel),dest);}catch{}}
  }
  throw e;
 }
}
async function main(){
 const target=path.resolve(process.argv[2]||preferred);
 console.log('STEP 6B OPTIONAL LIVE INSTALLATION — READ-ONLY VIEWER');
 console.log('Target:',target);
 console.log('Will back up exactly '+manifest.touchedFiles.length+' existing source files and add '+manifest.newFiles.length+' read-only files.');
 console.log('Will NOT read or modify .owner credentials, trading, or legacy task records.');
 verifyTarget(target);
 if(await isAppRunning())fail('Luna Desk is running on port 3020. Close it and retry after backup.');
 const rl=readline.createInterface({input:process.stdin,output:process.stdout});
 const answer=await rl.question('Type INSTALL to proceed or anything else to cancel: ');rl.close();
 if(answer!=='INSTALL'){console.log('Cancelled; no files modified.');return;}
 const result=install(target);
 console.log('STEP 6B INSTALLED — SOURCE FILES AND ISOLATED VIEWER LOAD VERIFIED');
 console.log('Rollback backup:',result.backup);
 console.log('Restart your normal Luna Desk launcher; open Mission Control and sign in.');
 console.log('Note: signing-key migration and production agent delegation remain pending.');
}
if(require.main===module){main().catch(e=>{console.error('STEP 6B NOT INSTALLED:',e.message);process.exitCode=1;});}
module.exports={verifyTarget,install,preferred,manifest};
