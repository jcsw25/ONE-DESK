'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),os=require('node:os'),path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const {apply,rollback,safePath}=require('../../scripts/apply-update');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-local-patch-'));
test('rejects patch files in private mutable directories',()=>{
 for(const x of ['nexus/data/chat.json','nexus/.owner/x.js','nexus/node_modules/file.js','../escape.js','nexus/governance.js','nexus/modelConfig.json','nexus/privateChats.js'])assert.throws(()=>safePath(x));
 assert.equal(safePath('nexus/public/community.css'),'nexus/public/community.css');
});
test('safe patch changes one source file then checksum-verified rollback restores it',t=>{
 const root=tmp();t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const file=path.join(root,'nexus','public','forum.css');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,'old');
 const patch=path.join(root,'UPDATE_INBOX','patch1');const rel='nexus/public/forum.css';fs.mkdirSync(path.join(patch,'nexus','public'),{recursive:true});fs.writeFileSync(path.join(patch,rel),'new');
 fs.writeFileSync(path.join(patch,'manifest.json'),JSON.stringify({format:'lunadesk-source-patch-v1',version:'small-test',files:[{path:rel,sha256:hash('new'),previousSha256:hash('old')}]}));
 const applied=apply({base:root,patch});assert.equal(applied.applied,1);assert.equal(fs.readFileSync(file,'utf8'),'new');
 const rolled=rollback({base:root,backup:applied.backup});assert.equal(rolled.rolledBack,1);assert.equal(fs.readFileSync(file,'utf8'),'old');
});
test('fails closed on patch sha mismatch and changed baseline',t=>{
 const root=tmp();t.after(()=>fs.rmSync(root,{recursive:true,force:true}));const file=path.join(root,'nexus','public','community.js');fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,'local edits');
 const patch=path.join(root,'UPDATE_INBOX','patch1'),rel='nexus/public/community.js';fs.mkdirSync(path.join(patch,'nexus','public'),{recursive:true});fs.writeFileSync(path.join(patch,rel),'new');
 fs.writeFileSync(path.join(patch,'manifest.json'),JSON.stringify({format:'lunadesk-source-patch-v1',files:[{path:rel,sha256:hash('new'),previousSha256:hash('old')}]}));
 assert.throws(()=>apply({base:root,patch}),/BASELINE_CHANGED/);assert.equal(fs.readFileSync(file,'utf8'),'local edits');
});
