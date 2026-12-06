'use strict';
/* STAGING ONLY: patches a test-only copy of nexus/server.js, never a live install. */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const anchor="require('./hermesMessaging').attach(app);";
const line="require('./institution/step5Readiness').attach(app);";
function patch(source){
 if(typeof source!=='string'||!source.includes(anchor))throw Error('Expected Hermes Messenger mount not found; refusing to patch');
 if(source.includes(line))return {code:source,unchanged:true};
 if(source.split(anchor).length!==2)throw Error('Ambiguous Hermes Messenger mount; refusing to patch');
 const code=source.replace(anchor,anchor+'\n// v1.4 Step 5 — local read-only integration preflight only; never dispatch tasks.\n'+line);
 if(!code.includes(line))throw Error('Readiness mount failed');
 return {code,unchanged:false};
}
function run(file){
 if(!file||!path.isAbsolute(file))throw Error('Absolute staging server.js path required');
 const src=fs.readFileSync(file,'utf8');const result=patch(src);
 // Never run against the live Windows application. This script intentionally
 // requires an explicit staging sandbox environment variable.
 if(process.env.LUNA_V14_STAGING_PATCH!=='YES')throw Error('STAGING PATCH DISABLED');
 if(!result.unchanged){
  const before=crypto.createHash('sha256').update(src).digest('hex');
  const backup=file+'.pre-v14-readiness-'+before.slice(0,12)+'.bak';
  fs.writeFileSync(backup,src,{flag:'wx'});fs.writeFileSync(file,result.code,{flag:'w'});
 }
 return result;
}
if(require.main===module){try{const x=run(process.argv[2]);console.log(x.unchanged?'Already mounted':'Mounted preflight in staging');}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={patch,run};
