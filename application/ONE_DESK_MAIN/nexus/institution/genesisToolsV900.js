'use strict';
/** PROJECT GENESIS 015: bounded real Git/filesystem/test adapters.
 * Git worktrees are NOT an OS security sandbox. Never treat model patches as trusted.
 * The tool runner has no broker, network, credential, or unrestricted shell adapter.
 */
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const RESTRICTED=/(^|\/)(\.git|node_modules|data|logs|\.owner|\.env|secrets?|credentials?|api_keys?|UPDATE_INBOX|UPDATE_BACKUPS|governance)(\/|\.|$)/i;
const FINANCIAL=/(terminalPaper|derivativesPaper|terminalAgents|derivativesExecution|tradingIntegrity|ledgerIntegrity|portfolioSupervision|risk|auth|permission|mandate|genesisTools|genesisV900|evolutionV850|jarvisStrategyV018|jarvisAutoLoopV019|sandboxRunnerV020|candidateStagingV020|jarvisV016|integrityOversightV022|autonomousInvestmentV022|autonomousIntelligenceV830)/i;
function cleanPath(p,{write=false}={}){
 if(typeof p!=='string'||p.length>220||p.includes('\\')||p.includes('\0')||path.isAbsolute(p)||p.startsWith('/')||p.split('/').some(v=>!v||v==='.'||v==='..')||RESTRICTED.test(p))throw Error('GENESIS_PATH_DENIED');
 if(!/^(nexus\/(?:public|institution|tests)\/|scripts\/|(?:README|DESIGN_RULES|DEVELOPMENT_RULES|AGENTS)\.md$)/.test(p))throw Error('GENESIS_OUT_OF_SCOPE');
 if(write&&(FINANCIAL.test(p)||!(/\.(js|css|html|md|json)$/.test(p))))throw Error('GENESIS_PROTECTED_SOURCE_REVIEW_REQUIRED');
 return p;
}
function locate(root,p,{write=false}={}){
 cleanPath(p,{write});const target=path.resolve(root,p),base=path.resolve(root)+path.sep;
 if(!target.startsWith(base))throw Error('GENESIS_PATH_ESCAPE');
 let dir=target;while(dir!==path.resolve(root)){
  if(fs.existsSync(dir)&&fs.lstatSync(dir).isSymbolicLink())throw Error('GENESIS_SYMLINK_BLOCKED');
  dir=path.dirname(dir);
 }
 return target;
}
function processCall(exe,args,{cwd,timeout=20000,maxBuffer=2500000,env}={}){
 const started=Date.now();const p=cp.spawnSync(exe,args,{cwd,encoding:'utf8',timeout,maxBuffer,windowsHide:true,env:env||process.env,shell:false});
 const stdout=(p.stdout||'').slice(-50000),stderr=(p.stderr||p.error?.message||'').slice(-8000);
 return {command:[exe,...args],exitCode:p.status,signal:p.signal||null,timedOut:p.error?.code==='ETIMEDOUT',durationMs:Date.now()-started,stdout,stderr,outputHash:sha(stdout+'\n'+stderr)};
}
function git(root,args,{required=true,timeout=20000}={}){
 const result=processCall('git',['-C',root,...args],{cwd:root,timeout});
 if(required&&result.exitCode!==0)throw Error('GENESIS_GIT_ERROR: '+result.stderr.slice(0,300));return result;
}
function files(root,{prefix='nexus/',limit=60}={}){
 if(typeof prefix!=='string'||!['nexus/','nexus/public/','nexus/institution/','nexus/tests/','scripts/'].includes(prefix))throw Error('GENESIS_LIST_PREFIX_INVALID');
 limit=Math.min(100,Math.max(1,Number(limit)||60));
 return git(root,['ls-files','--',prefix]).stdout.split('\n').filter(Boolean).filter(p=>!RESTRICTED.test(p)).slice(0,limit);
}
function read(root,{file,start=1,lines=110}={}){
 const p=locate(root,file);if(!fs.existsSync(p)||!fs.statSync(p).isFile())throw Error('GENESIS_SOURCE_MISSING');
 const size=fs.statSync(p).size;if(size>500000)throw Error('GENESIS_SOURCE_TOO_LARGE');
 const all=fs.readFileSync(p,'utf8').split(/\r?\n/);start=Math.max(1,Math.min(all.length,Number(start)||1));lines=Math.max(1,Math.min(160,Number(lines)||100));
 return {file,content:all.slice(start-1,start+lines-1).map((line,i)=>`${start+i}: ${line}`).join('\n'),totalLines:all.length,sourceHash:sha(fs.readFileSync(p))};
}
function search(root,{query,prefix='nexus/',limit=60}={}){
 if(typeof query!=='string'||query.length<2||query.length>120||query.includes('\0'))throw Error('GENESIS_SEARCH_INVALID');
 if(!['nexus/','nexus/public/','nexus/institution/','nexus/tests/','scripts/'].includes(prefix))throw Error('GENESIS_SEARCH_PREFIX');
 const result=processCall('git',['-C',root,'grep','-n','-I','-F','-e',query,'--',prefix],{cwd:root,timeout:15000});
 if(result.exitCode!==0&&result.exitCode!==1)throw Error('GENESIS_SEARCH_FAILED');
 return {matches:result.stdout.split('\n').filter(Boolean).slice(0,Math.min(100,Number(limit)||60)),source:'ACTUAL_REPOSITORY_GREP'};
}
function tests(root,{files:targets,maxMs=50000}={}){
 if(!Array.isArray(targets)||targets.length<1||targets.length>12||targets.some(p=>typeof p!=='string'||!/^nexus\/tests\/[a-zA-Z0-9_.-]+\.test\.js$/.test(p)))throw Error('GENESIS_TEST_TARGET_INVALID');
 for(const p of targets)locate(root,p);
 const env={...process.env,OD_GENESIS_ISOLATED_TEST:'1'};delete env.NODE_TEST_CONTEXT;delete env.NODE_V8_COVERAGE;for(const k of Object.keys(env))if(/TOKEN|SECRET|PASSWORD|KEY|CREDENTIAL|API_/i.test(k))delete env[k];
 return processCall(process.execPath,['--test',...targets],{cwd:root,timeout:Math.min(90000,Math.max(1000,Number(maxMs)||50000)),env});
}
function patch(root,{unifiedDiff,allowedPaths}={}){
 if(typeof unifiedDiff!=='string'||unifiedDiff.length>60000||!unifiedDiff.startsWith('diff --git a/'))throw Error('GENESIS_PATCH_INVALID');
 if(!Array.isArray(allowedPaths)||!allowedPaths.length||allowedPaths.length>20)throw Error('GENESIS_PATCH_SCOPE_REQUIRED');
 const allowed=new Set(allowedPaths.map(p=>cleanPath(p,{write:true})));
 const headers=unifiedDiff.split(/\r?\n/).filter(x=>/^(diff --git|--- |\+\+\+ |rename |copy |new file mode|deleted file mode)/.test(x));
 let changed=[];
 for(const line of headers){
  if(line.startsWith('rename ')||line.startsWith('copy ')||line.startsWith('deleted file mode'))throw Error('GENESIS_PATCH_RENAME_DELETE_DENIED');
  if(line.startsWith('diff --git ')){
   const m=/^diff --git a\/([^\s]+) b\/([^\s]+)$/.exec(line);
   if(!m||m[1]!==m[2]||!allowed.has(m[1]))throw Error('GENESIS_PATCH_FILE_NOT_ALLOWED');changed.push(m[1]);
  }else if(line.startsWith('--- ')||line.startsWith('+++ ')){
   const match=/^(?:--- a\/|\+\+\+ b\/)(.+)$/.exec(line);
   if(!match||!allowed.has(match[1]))throw Error('GENESIS_PATCH_HEADER_REJECTED');
  }
 }
 if(!changed.length||changed.length>20||new Set(changed).size!==changed.length)throw Error('GENESIS_PATCH_FILE_COUNT_INVALID');
 for(const rel of changed)locate(root,rel,{write:true});
 const tempfile=path.join(root,'.genesis-temporary-'+crypto.randomUUID()+'.patch');
 // .patch is temporary, removed even on git-apply failure; never persist in authoritative source.
 fs.writeFileSync(tempfile,unifiedDiff,{mode:0o600});
 try{
  git(root,['apply','--check','--',tempfile]);git(root,['apply','--',tempfile]);
  const actual=git(root,['diff','--name-only']).stdout.split('\n').filter(Boolean);
  if(actual.some(p=>!allowed.has(p)))throw Error('GENESIS_UNEXPECTED_WORKTREE_CHANGE');
  return {files:changed,diffHash:sha(unifiedDiff),actualChanged:actual,productionApplied:false};
 }finally{fs.rmSync(tempfile,{force:true});}
}
function status(root){return {base:git(root,['rev-parse','HEAD']).stdout.trim(),changed:git(root,['status','--porcelain=v1']).stdout.split('\n').filter(Boolean).slice(0,100)};}
function diff(root){const result=git(root,['diff','--stat']);return {stat:result.stdout,changed:git(root,['diff','--name-only']).stdout.split('\n').filter(Boolean)};}
function createToolbox({root,readOnly=false,allowedPaths=[]}={}){
 if(!root||!fs.existsSync(root))throw Error('GENESIS_ROOT_MISSING');
 return {execute(name,args={}){
  let result;
  if(name==='list_files')result=files(root,args);
  else if(name==='read_file')result=read(root,args);
  else if(name==='search_code')result=search(root,args);
  else if(name==='git_status')result=status(root);
  else if(name==='git_diff')result=diff(root);
  else if(name==='run_tests'){if(readOnly)throw Error('GENESIS_UNTRUSTED_CODE_TEST_NEEDS_APPROVAL');result=tests(root,args);}
  else if(name==='apply_patch'){if(readOnly)throw Error('GENESIS_PATCH_NEEDS_APPROVAL');result=patch(root,{...args,allowedPaths});}
  else if(name==='node_check'){
   const file=args.file;locate(root,file);if(!file.endsWith('.js'))throw Error('GENESIS_NODE_CHECK_JS_ONLY');
   if(readOnly)throw Error('GENESIS_UNTRUSTED_CODE_TEST_NEEDS_APPROVAL');result=processCall(process.execPath,['--check',file],{cwd:root,timeout:10000});
  }else throw Error('GENESIS_UNKNOWN_TOOL');
  return {tool:name,at:new Date().toISOString(),result,resultHash:sha(JSON.stringify(result))};
 }};
}
module.exports={createToolbox,cleanPath,locate,git,tests,patch,read,files,search,status,diff,sha,FINANCIAL};
