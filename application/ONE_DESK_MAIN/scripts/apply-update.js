'use strict';
// Conservative small source-file patcher. Applies only manifest-listed safe source paths.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const root=path.resolve(__dirname,'..');
const safePath=r=>{
 if(typeof r!=='string'||r.length>220||!r.includes('/')||r.includes('\\')||r.startsWith('/')||r.includes('\0'))throw Error('UNSAFE_PATCH_PATH');
 const parts=r.split('/');if(parts.some(x=>!x||x==='.'||x==='..'||x.startsWith('.')))throw Error('UNSAFE_PATCH_PATH');
 if(parts.some(x=>['data','node_modules','.owner','.git','credentials','secrets','keys','token','private-chats','governance'].includes(x.toLowerCase())))throw Error('PRIVATE_PATH_FORBIDDEN');
 if(parts[0]!=='nexus'||!['.js','.css','.html','.json','.md'].includes(path.extname(r).toLowerCase()))throw Error('PATCH_SOURCE_ONLY');
 // Never modify model configuration, package lock or private sources via small updates.
 if(/(?:config|lock|private|secret|owner|governance|ledger|broker|execution|trading)/i.test(path.basename(r)))throw Error('PROTECTED_SOURCE_REQUIRES_MANUAL_REVIEW');
 return r;
};
function readManifest(patch){const file=path.join(patch,'manifest.json');const m=JSON.parse(fs.readFileSync(file,'utf8'));
 if(m.format!=='lunadesk-source-patch-v1'||!Array.isArray(m.files)||m.files.length<1||m.files.length>80)throw Error('INVALID_PATCH_MANIFEST');
 if(new Set(m.files.map(x=>x.path)).size!==m.files.length)throw Error('DUPLICATE_PATCH_FILES');
 for(const f of m.files){safePath(f.path);if(!/^[a-f\d]{64}$/i.test(f.sha256)||f.previousSha256&&!/^[a-f\d]{64}$/i.test(f.previousSha256))throw Error('INVALID_PATCH_HASH');}
 return m;}
function apply({base=root,patch}={}){
 if(!patch)throw Error('PATCH_FOLDER_REQUIRED');
 base=path.resolve(base);patch=path.resolve(patch);
 const inbox=path.join(base,'UPDATE_INBOX');if(patch!==inbox&&!patch.startsWith(inbox+path.sep))throw Error('PATCH_NOT_IN_INBOX');
 const manifest=readManifest(patch),planned=[];
 // Validate entire patch and baseline BEFORE first write.
 for(const entry of manifest.files){const rel=safePath(entry.path),from=path.resolve(patch,rel),target=path.resolve(base,rel);
  if(!from.startsWith(patch+path.sep)||!target.startsWith(base+path.sep))throw Error('PATH_ESCAPE');
  if(!fs.existsSync(from)||!fs.statSync(from).isFile()||fs.lstatSync(from).isSymbolicLink())throw Error('PATCH_FILE_MISSING_OR_SYMLINK');
  const bytes=fs.readFileSync(from);if(sha(bytes)!==entry.sha256)throw Error('PATCH_HASH_MISMATCH: '+rel);
  const exists=fs.existsSync(target);if(exists&&(!fs.statSync(target).isFile()||fs.lstatSync(target).isSymbolicLink()))throw Error('TARGET_IS_NOT_A_FILE');
  if(entry.previousSha256&&(!exists||sha(fs.readFileSync(target))!==entry.previousSha256))throw Error('BASELINE_CHANGED: '+rel);
  planned.push({rel,from,target,bytes,exists,beforeSha:exists?sha(fs.readFileSync(target)):null,afterSha:entry.sha256});
 }
 const nonce=new Date().toISOString().replace(/[^0-9TZ]/g,'')+'-'+crypto.randomBytes(3).toString('hex');
 const backup=path.join(base,'UPDATE_BACKUPS',nonce),prior=path.join(backup,'prior');fs.mkdirSync(prior,{recursive:true});
 const log={format:'lunadesk-update-rollback-v1',createdAt:new Date().toISOString(),source:manifest.version||'local-patch',files:planned.map(({rel,exists,beforeSha,afterSha})=>({path:rel,existed:exists,beforeSha,afterSha}))};
 for(const f of planned)if(f.exists){const dst=path.join(prior,f.rel);fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync(f.target,dst);}
 fs.writeFileSync(path.join(backup,'rollback-manifest.json'),JSON.stringify(log,null,2));
 try{for(const f of planned){fs.mkdirSync(path.dirname(f.target),{recursive:true});const tmp=f.target+'.update-tmp';fs.writeFileSync(tmp,f.bytes);fs.renameSync(tmp,f.target);}}
 catch(e){for(const f of planned){const original=path.join(prior,f.rel);if(f.exists&&fs.existsSync(original))fs.copyFileSync(original,f.target);else if(!f.exists)fs.rmSync(f.target,{force:true});}throw e;}
 return {applied:planned.length,backup,version:manifest.version};
}
function rollback({base=root,backup}={}){
 base=path.resolve(base);backup=path.resolve(backup);
 const rootBackup=path.join(base,'UPDATE_BACKUPS');if(!backup.startsWith(rootBackup+path.sep))throw Error('INVALID_ROLLBACK_LOCATION');
 const manifest=JSON.parse(fs.readFileSync(path.join(backup,'rollback-manifest.json'),'utf8'));
 if(manifest.format!=='lunadesk-update-rollback-v1')throw Error('INVALID_ROLLBACK_FORMAT');
 // Refuse rollback over unrelated local edits to avoid destroying new work.
 for(const f of manifest.files){safePath(f.path);const target=path.join(base,f.path);if(!fs.existsSync(target)||sha(fs.readFileSync(target))!==f.afterSha)throw Error('CURRENT_SOURCE_CHANGED: '+f.path);}
 for(const f of manifest.files){const target=path.join(base,f.path),original=path.join(backup,'prior',f.path);
  if(f.existed){if(sha(fs.readFileSync(original))!==f.beforeSha)throw Error('BAD_BACKUP: '+f.path);fs.copyFileSync(original,target);}else fs.rmSync(target,{force:true});}
 return {rolledBack:manifest.files.length};
}
if(require.main===module){try{
 const command=process.argv[2];if(command==='apply'){
  const folders=fs.readdirSync(path.join(root,'UPDATE_INBOX'),{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>path.join(root,'UPDATE_INBOX',x.name));
  if(folders.length!==1)throw Error('Place exactly one patch folder inside UPDATE_INBOX');console.log(apply({patch:folders[0]}));
 }else if(command==='rollback'){
  const folders=fs.readdirSync(path.join(root,'UPDATE_BACKUPS'),{withFileTypes:true}).filter(x=>x.isDirectory()).map(x=>path.join(root,'UPDATE_BACKUPS',x.name)).sort();
  if(!folders.length)throw Error('No update backup available');console.log(rollback({backup:folders.at(-1)}));
 }else throw Error('Use apply or rollback');
}catch(e){console.error('UPDATE BLOCKED: '+e.message);process.exitCode=1;}}
module.exports={apply,rollback,safePath,readManifest};
