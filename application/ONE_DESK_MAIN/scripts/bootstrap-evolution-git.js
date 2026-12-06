'use strict';
/** Owner-run bootstrap. Stages only SHA-manifest paths: no secrets or runtime history. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const root=path.resolve(__dirname,'..');
function call(args,input){const p=cp.spawnSync('git',process.platform==='win32'?['-c','core.longpaths=true',...args]:args,{cwd:root,encoding:'utf8',input,timeout:25000,maxBuffer:2e6,windowsHide:true});
 if(p.status!==0)throw Error((p.stderr||p.error?.message||'Git unavailable').slice(0,500));return p.stdout.trim();}
try{
 const verify=cp.spawnSync(process.execPath,[path.join(root,'scripts','verify-release.js')],{cwd:root,encoding:'utf8',timeout:30000});
 if(verify.status!==0)throw Error('Manifest mismatch: refuse repository creation until release verified');
 try{const top=fs.realpathSync(call(['rev-parse','--show-toplevel']));if(path.relative(root,top)===''){const sha=call(['rev-parse','HEAD']);console.log('Existing Git checkpoint:',sha);process.exit(0);}}catch{}
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'RELEASE_SHA256.json'),'utf8'));
 const tracked=Object.keys(manifest.files).filter(p=>fs.existsSync(path.join(root,p))&&!p.includes('node_modules')&&!p.includes('/data/')&&!p.includes('/.owner/')&&!p.endsWith('.bundle'));
 tracked.push('RELEASE_SHA256.json');
 if(tracked.length<500)throw Error('Refusing incomplete source snapshot');
 call(['init','-q']);// Force is safe here ONLY because paths come from the release SHA manifest, never from disk scanning.
 call(['add','-f','--pathspec-from-file=-','--pathspec-file-nul'],tracked.join('\0')+'\0');
 call(['-c','user.name=ONE DESK Release','-c','user.email=release@onedesk.local','commit','-qm','Verified ONE DESK '+manifest.version+' application checkpoint']);
 console.log('Git source checkpoint:',call(['rev-parse','HEAD']),'tracked paths:',tracked.length);
 console.log('Only manifest-verified source paths were staged. No mutable account data or credentials were copied.');
}catch(e){console.error('EVOLUTION_GIT_BOOTSTRAP_FAILED:',e.message);process.exitCode=1;}
