'use strict';
/** GD02 / Directive 020: fail-closed Docker Desktop Linux-container test boundary.
 * This is a developer preview. Real Windows isolation must be separately attested.
 * It DOES NOT grant any production, financial, network, credential or deployment access.
 * No shell string, Docker socket, unpinned images, package installation or extra mounts.
 */
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),crypto=require('node:crypto');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const IMAGE_RE=/^[a-zA-Z0-9][a-zA-Z0-9./_:-]*@sha256:[a-f0-9]{64}$/;
const TEST_RE=/^nexus\/tests\/[A-Za-z0-9_.-]+\.test\.js$/;
const JS_RE=/^(?:nexus\/(?:institution|public|tests)\/|scripts\/)[A-Za-z0-9_./-]+\.js$/;
const SECRET_PATH=/(^|\/)(?:\.git|\.owner|\.env(?:\..*)?|node_modules|data|logs|secrets?|credentials?|keys?|UPDATE_INBOX|UPDATE_BACKUPS)(?:\/|$)/i;
const MAX_FILES=2200,MAX_BYTES=110*1024*1024,MAX_FILE=20*1024*1024;
function sourceAllowed(rel){return typeof rel==='string'&&rel.length<250&&!rel.includes('\\')&&!rel.includes('\0')&&
 !path.isAbsolute(rel)&&!rel.split('/').some(p=>!p||p==='.'||p==='..')&&!SECRET_PATH.test(rel)&&
 (/^(?:nexus\/|scripts\/)/.test(rel)||['AGENTS.md','DEVELOPMENT_RULES.md','DESIGN_RULES.md','package.json','package-lock.json'].includes(rel))&&
 !/\.(?:zip|bundle|patch|pem|key|pfx|p12|sqlite|db)$/i.test(rel);
}
function runner({image=process.env.GD02_SANDBOX_IMAGE||'',exec=cp.spawnSync,now=Date.now}={}){
 let lastProbe={at:0,result:null};
 const invoke=(args,{timeout=15000}={})=>{
  const p=exec('docker',args,{encoding:'utf8',shell:false,windowsHide:true,timeout,maxBuffer:3*1024*1024,env:{...process.env,DOCKER_CLI_HINTS:'false'}});
  return {exitCode:p.status,signal:p.signal||null,stdout:String(p.stdout||'').slice(-50000),stderr:String(p.stderr||p.error?.message||'').slice(-16000),timedOut:p.error?.code==='ETIMEDOUT'};
 };
 function readiness({fresh=false}={}){
  if(!IMAGE_RE.test(image))return {ready:false,reason:'GD02_SANDBOX_IMAGE must be a locally present image pinned to an explicit sha256 digest; no image pull is allowed'};
  if(!fresh&&lastProbe.result&&now()-lastProbe.at<30000)return lastProbe.result;
  const r=invoke(['image','inspect','--format','{{.Id}}',image],{timeout:15000});
  const installed=r.exitCode===0&&/^sha256:[a-f0-9]{64}$/.test(r.stdout.trim());
  // A local image listing is not enough. Exercise an actual restricted container
  // with trusted code before unlocking *any* unattended generated-JS execution.
  const preflight=`const fs=require('node:fs'),os=require('node:os');
if(typeof process.getuid!=='function'||process.getuid()!==65534)process.exit(21);
try{fs.writeFileSync('/gd02-forbidden-write','x');process.exit(22);}catch(e){if(!['EROFS','EACCES','EPERM'].includes(e.code))process.exit(23);}
if(fs.existsSync('/var/run/docker.sock'))process.exit(24);
if(Object.values(os.networkInterfaces()).flat().some(i=>i&&!i.internal))process.exit(25);
if(Object.keys(process.env).some(k=>/TOKEN|PASSWORD|SECRET|CREDENTIAL|API_KEY/i.test(k)))process.exit(26);
process.stdout.write('GD02_ISOLATION_PASS');`;
  const safety=installed?invoke(['run','--rm','--pull=never','--network=none','--read-only','--cap-drop=ALL',
   '--security-opt','no-new-privileges','--pids-limit','48','--memory','512m','--cpus','1','--ipc=none',
   '--user','65534:65534','--tmpfs','/tmp:rw,nosuid,nodev,noexec,size=64m',
   '--entrypoint','node',image,'-e',preflight],{timeout:20000}):null;
  const ready=installed&&safety.exitCode===0&&safety.stdout.trim()==='GD02_ISOLATION_PASS';
  const result={ready,reason:ready?null:'Pinned local image or restricted Docker container isolation self-test failed; unattended execution remains DISABLED',image:ready?image:null,localImageId:ready?r.stdout.trim():null,restrictedContainerProbe:ready?'PASS':'BLOCKED'};
  lastProbe={at:now(),result};return result;
 }
 function makeSnapshot(worktree){
  if(!path.isAbsolute(worktree)||!fs.existsSync(worktree)||!fs.statSync(worktree).isDirectory())throw Error('GD02_VALID_WORKTREE_REQUIRED');
  const p=cp.spawnSync('git',['-C',worktree,'ls-files','-z'],{encoding:'buffer',shell:false,windowsHide:true,timeout:15000,maxBuffer:4*1024*1024});
  if(p.status!==0)throw Error('GD02_TRACKED_SOURCE_REQUIRED');
  const names=p.stdout.toString('utf8').split('\0').filter(Boolean);
  if(names.length<1||names.length>MAX_FILES)throw Error('GD02_SOURCE_FILE_COUNT_INVALID');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'one-desk-gd02-snapshot-'));fs.chmodSync(dir,0o755);
  let count=0,bytes=0;const inventory=[];
  try{
   for(const rel of names){
    if(!sourceAllowed(rel))continue;
    const src=path.resolve(worktree,rel),prefix=path.resolve(worktree)+path.sep;
    if(!src.startsWith(prefix))throw Error('GD02_PATH_ESCAPE');
    let check=src;while(check!==path.resolve(worktree)){if(fs.lstatSync(check).isSymbolicLink())throw Error('GD02_SOURCE_SYMLINK_DENIED');check=path.dirname(check);}
    const stat=fs.statSync(src);if(!stat.isFile()||stat.size>MAX_FILE||(bytes+=stat.size)>MAX_BYTES)throw Error('GD02_SOURCE_SIZE_LIMIT');
    const dst=path.join(dir,rel);fs.mkdirSync(path.dirname(dst),{recursive:true,mode:0o755});fs.copyFileSync(src,dst);fs.chmodSync(dst,0o444);
    count++;inventory.push([rel,sha(fs.readFileSync(dst))]);
   }
   // Deterministic inventory binds test observations to the source actually mounted.
   return {path:dir,files:count,bytes,sourceHash:sha(JSON.stringify(inventory))};
  }catch(e){fs.rmSync(dir,{recursive:true,force:true});throw e;}
 }
 function execute(worktree,{type='tests',files=[],maxMs=45000}={}){
  const ready=readiness();if(!ready.ready)throw Error('GD02_SANDBOX_BLOCKED: '+ready.reason);
  if(!Array.isArray(files)||files.length<1||files.length>12||files.some(x=>!((type==='tests'?TEST_RE:JS_RE).test(x))||!sourceAllowed(x)))throw Error('GD02_TEST_PLAN_NOT_ALLOWED');
  if(!['tests','syntax'].includes(type)||(type==='syntax'&&files.length!==1))throw Error('GD02_EXECUTION_KIND_DENIED');
  const snap=makeSnapshot(worktree);const started=now();const budget=Math.max(1000,Math.min(90000,Number(maxMs)||45000));
  try{
   for(const name of files)if(!fs.existsSync(path.join(snap.path,name)))throw Error('GD02_TEST_NOT_IN_TRACKED_SNAPSHOT');
   if(snap.path.includes(','))throw Error('GD02_INVALID_MOUNT_PATH');
   const args=['run','--rm','--pull=never','--network=none','--read-only','--cap-drop=ALL',
    '--security-opt','no-new-privileges','--pids-limit','48','--memory','512m','--cpus','1',
    '--ipc=none','--user','65534:65534','--tmpfs','/tmp:rw,nosuid,nodev,noexec,size=64m',
    '--mount',`type=bind,src=${snap.path},dst=/work,readonly`,
    ...(files.includes('nexus/tests/gd02SandboxAcceptanceV020.test.js')?['--env','GD02_SANDBOX_SECURITY_SELF_TEST=1']:[]),
    '--workdir','/work',
    '--entrypoint','node',image,...(type==='tests'?['--test',...files]:['--check',files[0]])];
   const r=invoke(args,{timeout:budget+10000});
   const ended=now();const out={boundary:'DOCKER_READONLY_NETWORK_OFF_NO_CAPS',image,imageId:ready.localImageId,type,
    command:['node',...(type==='tests'?['--test',...files]:['--check',files[0]])],sourceHash:snap.sourceHash,
    sourceFiles:snap.files,sourceBytes:snap.bytes,startedAt:new Date(started).toISOString(),finishedAt:new Date(ended).toISOString(),durationMs:ended-started,
    exitCode:r.exitCode,signal:r.signal,timedOut:r.timedOut,stdout:r.stdout,stderr:r.stderr};
   out.outputHash=sha(JSON.stringify(out));return out;
  }finally{fs.rmSync(snap.path,{recursive:true,force:true});}
 }
 return {readiness,execute,makeSnapshot,image,mode:'FAIL_CLOSED_DOCKER_PINNED_IMAGE_NO_NETWORK'};
}
module.exports={runner,sourceAllowed,IMAGE_RE,TEST_RE};
