'use strict';
/** Read-only, no network, no model calls, no trading, no release promotion. */
const path=require('node:path');
const {runner}=require('../nexus/institution/sandboxRunnerV020');
const {execFileSync}=require('node:child_process');
try{
 const root=path.resolve(__dirname,'..');
 const sandbox=runner();const ready=sandbox.readiness({fresh:true});
 console.log('Pinned Docker sandbox preflight:',JSON.stringify(ready));
 if(!ready.ready)throw Error('OS SANDBOX NOT READY. Configure GD02_SANDBOX_IMAGE with an explicitly approved, locally installed image digest. No auto-pull.');
 execFileSync('git',['-C',root,'rev-parse','HEAD'],{stdio:'ignore'});
 const result=sandbox.execute(root,{type:'tests',files:['nexus/tests/gd02SandboxAcceptanceV020.test.js'],maxMs:30000});
 console.log(JSON.stringify({boundary:result.boundary,image:result.image,imageId:result.imageId,sourceHash:result.sourceHash,outputHash:result.outputHash,exitCode:result.exitCode,stdout:result.stdout,stderr:result.stderr},null,2));
 if(result.exitCode!==0||result.timedOut)throw Error('GD02 ACTUAL DOCKER SECURITY SELF-TEST FAILED');
 console.log('GD02 CONTAINER SELF-TEST PASS. This does NOT verify live Hermes, Windows full application integration or production readiness.');
}catch(e){console.error('GD02 PRE-FLIGHT BLOCKED:',e.message);process.exitCode=2;}
