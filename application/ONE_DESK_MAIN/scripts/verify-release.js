'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),file=path.join(root,'RELEASE_SHA256.json');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
if(!fs.existsSync(file)){console.error('RELEASE_SHA256.json not found');process.exit(1);}
const manifest=JSON.parse(fs.readFileSync(file,'utf8'));let fail=0;
if(!manifest.files||Object.keys(manifest.files).length<350){console.error('FAIL: Incomplete release manifest; refusing false green validation');process.exit(1);}
for(const [name,digest] of Object.entries(manifest.files||{})){
 const full=path.resolve(root,name);
 if(!full.startsWith(root+path.sep)||!fs.existsSync(full)||sha(fs.readFileSync(full))!==digest){console.error('FAIL '+name);fail++;}
}
console.log(`${Object.keys(manifest.files||{}).length-fail}/${Object.keys(manifest.files||{}).length} release source file hashes match`);
if(fail)process.exitCode=1;
