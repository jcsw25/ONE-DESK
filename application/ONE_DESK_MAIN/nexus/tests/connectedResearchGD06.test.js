const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {create,fields,consent}=require('../institution/connectedResearchGD06');
const result={unit:'percent',observations:[{year:2022,value:5},{year:2023,value:4}]};
const packet={source:{url:'https://example.invalid/fixture',retrievedAt:'2024-01-01',contentSha256:'fixture'},result,resultSha256:crypto.createHash('sha256').update(JSON.stringify(result)).digest('hex')};
function setup(t,options={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gd06-'));const file=path.join(dir,'research.db');const prompts=[];
 const report={...Object.fromEntries(fields.map(x=>[x,'fixture '+x])),claims:[{kind:'fact',text:'2023 rate is 4%',refs:[2023]}]};
 const deps={file,enabled:()=>true,fetchEvidence:async()=>packet,infer:async({prompt})=>{prompts.push(JSON.parse(prompt));return {report,model:'fixture',usage:null};},...options};
 const s=create(deps);t.after(()=>{s.close();fs.rmSync(dir,{recursive:true,force:true});});return {s,prompts,report,file};
}
test('bounded handoff preserves all versions and genuinely blinds the baseline, lead and independent challenger',async t=>{
 const {s,prompts}=setup(t),p=s.propose();const r=await s.run(p.id,1,consent);
 assert.equal(r.state,'Owner review');assert.equal(r.calls,6);assert.equal(r.calculation.result,-1);
 assert.deepEqual(prompts.map(p=>p.seat),['sophia','sophia','victor','victor','sophia','dimon']);
 assert.deepEqual(prompts.map(p=>p.workProducts.length),[0,0,0,2,2,4]);
 for(const t of r.tasks){assert.equal(t.status,'closed');assert.equal(s.version(p.id,t.result.version).reports[t.stage].ref.seat,t.recipient);}
 assert.equal(s.version(p.id,1).state,'proposed');assert.equal(s.decide(p.id,r.version,'unresolved','Source cutoff remains limiting',Object.fromEntries(['accuracy','evidence','assumptions','errorsCaught','revisions','reproducibility','decisionValue','costAndTime','ownerInterventions'].map(k=>[k,'fixture assessment']))).state,'unresolved');
 await assert.rejects(s.run(p.id,1,consent),/Stale/);
});
test('unauthorised, disabled or stale start cannot fetch evidence',async t=>{
 let calls=0;const {s}=setup(t,{fetchEvidence:()=>{calls++;},enabled:()=>false});const p=s.propose();
 for(const [v,c] of [[1,'owner says yes'],[0,consent],[1,consent]])await assert.rejects(s.run(p.id,v,c));assert.equal(calls,0);
});
test('source integrity failure consumes no model calls',async t=>{
 const {s}=setup(t,{fetchEvidence:async()=>({...packet,resultSha256:'changed'})});const p=s.propose();const r=await s.run(p.id,1,consent);assert.equal(r.calls,0);assert.equal(r.state,'blocked');
});
test('unknown evidence refs block the next seat and preserve failure',async t=>{
 const {s,report}=setup(t);report.claims[0].refs=[1999];const p=s.propose(),r=await s.run(p.id,1,consent);assert.equal(r.calls,1);assert.equal(r.tasks[0].status,'failed');assert.match(r.failures[0],/evidence/);
});
test('stop prevents a late result; double dispatch cannot enter a running record',async t=>{
 let entered;const start=new Promise(r=>entered=r);
 const {s}=setup(t,{infer:()=>{entered();return new Promise(()=>{});}});const p=s.propose(),job=s.run(p.id,1,consent);await start;
 await assert.rejects(s.run(p.id,1,consent),/Stale/);s.stop(p.id);const r=await job;assert.equal(r.state,'stopped');assert.equal(r.calls,1);assert.deepEqual(r.reports,{});
});
test('timeout closes dispatch and prevents automatic retry',async t=>{
 const {s}=setup(t,{deadline:25,infer:()=>new Promise(()=>{})});const p=s.propose();const hold=setTimeout(()=>{},500);
 try{const r=await s.run(p.id,1,consent);assert.equal(r.state,'blocked');assert.equal(r.calls,1);await assert.rejects(s.run(p.id,r.version,consent));}finally{clearTimeout(hold);}
});
test('reopens authenticated record content and detects local corruption',t=>{
 const {s,file}=setup(t);const r=s.propose();const reopened=create({file});assert.equal(reopened.read(r.id).version,1);reopened.close();
 const db=new (require('node:sqlite').DatabaseSync)(file);db.exec("UPDATE revisions SET actor='Hale'");db.close();assert.throws(()=>s.read(r.id),/integrity/);
});

test('declining an assignment records the reason and seals the single admission',async t=>{
 const {s}=setup(t,{infer:async()=>({report:{declined:true,reason:'No suitable method for this task'}})});
 const p=s.propose(),r=await s.run(p.id,1,consent);
 assert.equal(r.state,'blocked');assert.equal(r.tasks[0].status,'declined');assert.equal(r.calls,1);
 const other=s.propose();await assert.rejects(s.run(other.id,1,consent),/already admitted/);
});
