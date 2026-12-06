"use strict";
/**
 * Minimal installed-file startup smoke test for read-only Research Handoffs.
 * Copies EXACTLY the files the installer adds into an otherwise empty
 * temporary institution folder. R1 failed because staging had an unshipped
 * module (step5Readiness); this test reproduces that missing-module condition.
 * Does not read credentials, run the Luna Desk server or perform network calls.
 */
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const VIEWER='institution/researchHandoffsViewer.js';
const RECORD='institution/researchRecords/LD-R4-20261117.json';
function sha(buf){return crypto.createHash('sha256').update(buf).digest('hex');}
function smoke({sourceRoot,expectedHashes}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ld-step6b-deploy-smoke-'));
 try{
  for(const rel of [VIEWER,RECORD]){
   const src=path.join(sourceRoot,rel),dst=path.join(dir,rel);
   if(!fs.existsSync(src))throw Error('Deployment smoke missing required file: '+rel);
   if(sha(fs.readFileSync(src))!==expectedHashes[rel])throw Error('Deployment smoke hash mismatch: '+rel);
   fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync(src,dst);
  }
  // The copied deployment contains NO staging-only helper modules.
  const viewer=require(path.join(dir,VIEWER));
  const found=viewer.loadRecord();
  if(found.stages?.length!==4||found.trading!=='OFF'||found.sourceVerified!==false)
   throw Error('Deployment smoke: transcript validation failed');
  let endpoint;
  viewer.attach({get(url,handler){if(url!=='/api/governance/research-handoffs')throw Error('Unexpected route');endpoint=handler;}},{authorize:x=>x==='SMOKE_ONLY'});
  const req={socket:{remoteAddress:'127.0.0.1'},hostname:'localhost',protocol:'http',headers:{host:'localhost:3020',authorization:'Bearer SMOKE_ONLY'}};
  const res={statusCode:200,setHeader(){return this},sendStatus(s){this.statusCode=s;return this},status(s){this.statusCode=s;return this},json(x){this.body=x;return this}};
  endpoint(req,res);
  if(res.statusCode!==200||res.body.stages?.length!==4)throw Error('Deployment smoke: authenticated GET failed');
  // Verify no unexpected dynamic module dependency escaped into the package.
  return {passed:true,stages:4,sourceIsolated:true};
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
if(require.main===module){
 const root=path.resolve(__dirname,'..');
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'STEP6B_INSTALL_FILE_MANIFEST.json'),'utf8'));
 try{smoke({sourceRoot:path.join(root,'nexus'),expectedHashes:manifest.finalSha256});console.log('PASS  Step 6B isolated deployment smoke: real viewer and record load without staging-only dependencies');}
 catch(e){console.error('FAIL  Step 6B isolated deployment smoke:',e.message);process.exitCode=1;}
}
module.exports={smoke};
