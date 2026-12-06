"use strict";
/** Only restores exact source files backed up by Step 6B installer. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),net=require('node:net');
const root=__dirname;
const spec=JSON.parse(fs.readFileSync(path.join(root,'STEP6B_ROLLBACK_MANIFEST.json'),'utf8'));
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
function rollback(){
 if(spec.schema!=='ld-step6b-rollback-v1')throw Error('Invalid rollback marker');
 const nex=path.join(spec.target,'nexus');
 if(!fs.existsSync(path.join(nex,'.owner','governance','credentials.json')))throw Error('Target not a valid LunaDesk_MAIN installation');
 for(const relative of [...spec.files,...spec.newFiles]){
  const dest=path.join(nex,relative);
  if(!fs.existsSync(dest)||sha(dest)!==spec.expected[relative])throw Error('Refusing rollback: source has changed since installation: '+relative);
 }
 for(const relative of spec.files){const from=path.join(root,relative);if(!fs.existsSync(from)||sha(from)!==spec.originalSha256[relative])throw Error('Backup missing or changed: '+relative);}
 for(const relative of spec.files)fs.copyFileSync(path.join(root,relative),path.join(nex,relative));
 for(const relative of spec.newFiles)fs.rmSync(path.join(nex,relative));
 for(const relative of spec.files)if(sha(path.join(nex,relative))!==spec.originalSha256[relative])throw Error('Restoration verification failed: '+relative);
 console.log('STEP 6B SOURCE ROLLBACK COMPLETED. Restart Luna Desk. Private data and credentials were not changed.');
}
const socket=net.connect({host:'127.0.0.1',port:3020});
socket.setTimeout(1000,()=>{socket.destroy();rollback()});
socket.once('connect',()=>{socket.destroy();console.error('Close Luna Desk before rolling back.');process.exitCode=1;});
socket.once('error',()=>{socket.destroy();rollback()});
