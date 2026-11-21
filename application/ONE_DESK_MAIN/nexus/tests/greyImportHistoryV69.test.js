'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const importer=require('../../scripts/import-grey-history-v69');
const tmp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'grey-import-'));
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const signed=obj=>({...obj,digest:sha(obj)});
test('Grey history importer rejects unknown source and never fabricates records',t=>{const root=tmp();t.after(()=>fs.rmSync(root,{recursive:true,force:true}));assert.throws(()=>importer.locate(root),/NOT_A_PREVIOUS/);});
test('Grey history migration copies only valid source-of-record data, disables prior automatic scanning and never overwrites',t=>{
 const old=tmp(),newRoot=tmp();t.after(()=>fs.rmSync(old,{recursive:true,force:true}));t.after(()=>fs.rmSync(newRoot,{recursive:true,force:true}));
 const origin=path.join(old,'nexus','data','research-origination-v61');fs.mkdirSync(origin,{recursive:true});const oldRecord=signed({format:'luna-origination-v61-1',proposals:[{id:'opp-1',market:'BTC'}],outcomes:[],settings:{scanEnabled:true}});fs.writeFileSync(path.join(origin,'origination.json'),JSON.stringify(oldRecord));
 const paper=path.join(old,'nexus','data','prospective-paper-v62');fs.mkdirSync(paper,{recursive:true});const oldPaper=signed({fmt:'luna-prospective-paper-v62-1',version:'6.2',settings:{enabled:true,approvedAt:'prior'},offers:[],trades:[],events:[],head:'GENESIS'});fs.writeFileSync(path.join(paper,'paper-desk.json'),JSON.stringify(oldPaper));
 const results=importer.run(old,newRoot);assert(results.some(x=>x.includes('MEETINGS: 0')));
 const o=JSON.parse(fs.readFileSync(path.join(newRoot,'nexus','data','research-origination-v61','origination.json')));assert.equal(o.settings.scanEnabled,false);assert.equal(o.proposals[0].id,'opp-1');
 const p=JSON.parse(fs.readFileSync(path.join(newRoot,'nexus','data','prospective-paper-v62','paper-desk.json')));assert.equal(p.settings.enabled,false);assert.equal(p.settings.approvedAt,null);
 const prior=fs.readFileSync(path.join(paper,'paper-desk.json'),'utf8');assert.equal(JSON.parse(prior).settings.enabled,true);
 fs.writeFileSync(path.join(newRoot,'nexus','data','prospective-paper-v62','paper-desk.json'),'LOCAL_NONSTANDARD',{flag:'w'});
 const again=importer.run(old,newRoot);assert(again.some(x=>x.includes('destination-present')));assert.equal(fs.readFileSync(path.join(newRoot,'nexus','data','prospective-paper-v62','paper-desk.json'),'utf8'),'LOCAL_NONSTANDARD');
});
