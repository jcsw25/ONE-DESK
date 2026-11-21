'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),manifest=JSON.parse(fs.readFileSync(path.join(root,'BASELINE_V018_BACKUP_SHA256.json'),'utf8'));
if(manifest.file!=='ONE_DESK_DIRECTIVE_018_IMMUTABLE_BASELINE.zip'||!/^[a-f0-9]{64}$/.test(manifest.sha256)){console.error('Invalid immutable backup manifest');process.exit(1);}
const file=path.join(path.dirname(root),manifest.file);if(!fs.existsSync(file)){console.error('Missing Directive 018 backup',file);process.exit(1);}
const sha=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
if(sha!==manifest.sha256){console.error('Directive 018 backup was altered; refusing to start');process.exit(1);}
console.log('Directive 018 immutable backup VERIFIED:',manifest.file,sha,'size:',fs.statSync(file).size);
