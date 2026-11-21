'use strict';
/** GD02: review-only, deterministic staging of an independently verified Genesis candidate.
 * No production merge. Existing Genesis and JARVIS journals remain authoritative.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const gitTools=require('./genesisToolsV900');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function create({root=path.resolve(__dirname,'../..'),directory=path.join(root,'nexus/data/jarvis-stage-v020'),sandbox}={}){
 if(!sandbox)throw Error('GD02_SANDBOX_REQUIRED');root=path.resolve(root);directory=path.resolve(directory);
 const cache=new Map();
 function status(id){const f=path.join(directory,id+'.json');if(!/^[a-f0-9-]{36}$/i.test(id))throw Error('GD02_TASK_ID_INVALID');
  if(!fs.existsSync(f))return null;const val=JSON.parse(fs.readFileSync(f,'utf8'));
  const {digest,...body}=val;if(sha(JSON.stringify(body))!==digest)throw Error('GD02_STAGE_RECORD_INTEGRITY_FAILED');return val;
 }
 function stage(task){
  if(!task||task.state!=='REVIEW_READY'||!task.review?.accepted||task.review.productionApplied!==false||!task.review.candidateCommit||!task.baseCommit||!task.id)throw Error('GD02_VERIFIED_GENESIS_TASK_REQUIRED');
  if(status(task.id))return {status:'ALREADY_STAGED',record:status(task.id)};
  if(!sandbox.readiness({fresh:true}).ready)return {status:'BLOCKED',reason:'Pinned Docker sandbox not available: no unattended staging or executable tests'};
  const changed=task.review.changedFiles||[];
  if(!changed.length||changed.some(p=>{try{gitTools.cleanPath(p,{write:true});return task.allowedPaths.length&&!task.allowedPaths.includes(p);}catch{return true;}}))throw Error('GD02_STAGE_CHANGE_SCOPE_DENIED');
  fs.mkdirSync(directory,{recursive:true});const stagePath=path.join(directory,'candidates',task.id);
  if(fs.existsSync(stagePath))throw Error('GD02_UNRECONCILED_STAGE_WORKTREE');
  gitTools.git(root,['worktree','add','--detach',stagePath,task.baseCommit]);
  try{
   if(gitTools.git(root,['rev-parse',task.baseCommit]).stdout.trim()!==gitTools.git(stagePath,['rev-parse','HEAD']).stdout.trim())throw Error('GD02_BASE_REF_MISMATCH');
   gitTools.git(stagePath,['cherry-pick','--no-commit',task.review.candidateCommit]);
   const actual=gitTools.git(stagePath,['diff','--cached','--name-only']).stdout.split('\n').filter(Boolean).sort();
   if(JSON.stringify(actual)!==JSON.stringify([...changed].sort()))throw Error('GD02_STAGING_CHANGED_FILES_MISMATCH');
   const result=sandbox.execute(stagePath,{type:'tests',files:task.independentTests,maxMs:70000});
   if(result.exitCode!==0||result.timedOut)throw Error('GD02_STAGING_REGRESSION_FAILED '+result.outputHash);
   gitTools.git(stagePath,['-c','user.name=ONE DESK Staging','-c','user.email=staging@onedesk.local','commit','-qm','GD02 staged candidate '+task.id]);
   const stagedCommit=gitTools.git(stagePath,['rev-parse','HEAD']).stdout.trim();
   const body={format:'gd02-stage-record-1',taskId:task.id,sourceCommit:task.baseCommit,candidateCommit:task.review.candidateCommit,
    stagingCommit:stagedCommit,changedFiles:actual,tests:task.independentTests,resultHash:result.outputHash,sourceHash:result.sourceHash,
    stage:'OWNER_APPROVAL_REQUIRED',productionApplied:false,liveTradingEnabled:false,windowHermesVerified:false,
    message:'Isolated staged Git commit only. Separate Owner approval required for an active release.'};
   const record={...body,digest:sha(JSON.stringify(body))};
   const file=path.join(directory,task.id+'.json');fs.writeFileSync(file,JSON.stringify(record,null,2)+'\n',{flag:'wx',mode:0o600});
   return {status:'STAGING_READY',record};
  }catch(e){
   try{gitTools.git(stagePath,['cherry-pick','--abort'],{required:false});}catch{}
   try{gitTools.git(root,['worktree','remove','--force',stagePath],{required:false});}catch{}
   throw e;
  }
 }
 return {stage,status};
}
module.exports={create};
