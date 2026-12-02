'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {create,parseFeed,APPROVAL}=require('../institution/watchlistV024C');
const d=()=>fs.mkdtempSync(path.join(os.tmpdir(),'one-desk-gd04c-'));
const sources=[{title:'Company segment disclosure',url:'https://example.org/quarterly/123',at:'2026-11-20T00:00:00Z'},
 {title:'Independent market analysis',url:'https://finance.example.net/research/456',at:'2026-11-20T00:00:00Z'}];
const score={potential:18,evidence:11,riskReward:14,catalysts:8,liquidity:11};
const model=async(agent,prompt)=>{
 const ids=[...prompt.matchAll(/"id":"([a-f0-9]{64})"/g)].map(x=>x[1]);
 return {receiptId:agent+'-verified-fixture-'+Math.random().toString(36).slice(2),content:JSON.stringify({scores:score,approve:true,reasoning:'Credible only as a research priority pending verification of fundamental financial evidence.',risks:'Financial data and source claims are not independently verified.',sourceRefs:[...new Set(ids)],limitations:['Not a trade signal']})};
};
const scope=()=>({enabled:true,approval:APPROVAL,maxCalls:20,expiresAt:'2026-12-03T01:00:00Z'});
const clock=()=>Date.parse('2026-12-02T01:00:00Z');
function seeded(service,title){return service.add({title,thesis:'Study this opportunity; investment conclusion is not yet established.',sources});}
test('RSS parser does not trust unsupported or relative links',()=>{
 const x=parseFeed('<rss><item><title>Useful news market signal</title><link>https://example.org/article/1</link></item><item><title>Bad news link</title><link>http://insecure.local/a</link></item></rss>','https://example.org/rss');
 assert.equal(x.length,1);assert.equal(x[0].title,'Useful news market signal');
});
test('durable watchlist and two independent receipt-backed leadership assessments',async t=>{
 const dir=d();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const recorded=[];
 const service=create({directory:dir,model,now:clock,autoTimer:false,research:{submit:x=>{recorded.push(x);return{id:'GD04-RC-source'+recorded.length};}}});
 const first=seeded(service,'Quantum computing sector valuation');assert.equal(service.list().length,1);
 assert.throws(()=>service.activate(first.id),/BOTH_RECEIPT_BACKED/);
 service.mandate(scope());await service.review(first.id,'Rachel');assert.equal(service.detail(first.id).approvalState,'NOT_UNANIMOUS');
 assert.throws(()=>service.activate(first.id),/BOTH_RECEIPT_BACKED/);
 await service.review(first.id,'Dimon');const done=service.activate(first.id);
 assert.equal(done.state,'ACTIVE_RESEARCH');assert.equal(done.reviews.Rachel.total,62);assert.equal(done.reviews.Dimon.total,62);
 assert.equal(recorded.length,1);assert.equal(service.status().active,1);
 const restored=create({directory:dir,model,now:clock,autoTimer:false});assert.equal(restored.status().active,1);assert.equal(restored.status().mandate.enabled,false);
 await assert.rejects(restored.review(first.id,'Rachel'),/MANDATE_PAUSED/);
 assert.equal(restored.verify(),true);
});
test('enforces strict three-case limit even with two approved model receipts',async t=>{
 const dir=d();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const service=create({directory:dir,model,now:clock,autoTimer:false});service.mandate(scope());
 let fourth=null;for(let i=0;i<4;i++){const row=seeded(service,'Industry opportunity '+i+' with credible sources');await service.review(row.id,'Rachel');await service.review(row.id,'Dimon');if(i<3)service.activate(row.id);else fourth=row.id;}
 assert.equal(service.status().active,3);assert.throws(()=>service.activate(fourth),/THREE_CASE_HARD_LIMIT/);
 assert.throws(()=>service.finish(service.list().find(i=>i.state==='ACTIVE_RESEARCH').id,{meetingId:'made-up',reason:'done'}),/ORIGINAL_MEETING_RECORD_UNVERIFIED/);
});
test('a model claim without an authentic completion receipt cannot approve a slot',async t=>{
 const dir=d();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));const service=create({directory:dir,now:clock,autoTimer:false,model:async()=>({content:'{}'})});const row=seeded(service,'Semiconductor expansion research');service.mandate(scope());
 await assert.rejects(service.review(row.id,'Rachel'),/AUTHENTIC_HERMES_COMPLETION_MISSING/);assert.equal(service.detail(row.id).attempts.Rachel.status,'NEEDS_REVIEW');
 assert.equal(service.detail(row.id).reviews.Rachel,null);
 await assert.rejects(service.review(row.id,'Rachel'),/ALREADY_ATTEMPTED/);
});
test('source scans persist observed source attribution, dedupe and nonfabricated cycles',async t=>{
 const dir=d();t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));let calls=0;const service=create({directory:dir,autoTimer:false,now:clock,feeds:['https://example.org/feed'],feedReader:async()=>{calls++;return[{title:'Energy demand expansion thesis',url:'https://example.org/article/1'}];}});
 const a=await service.scan();assert.equal(a.added,1);assert.equal(a.status,'COMPLETE');const b=await service.scan();assert.equal(b.added,0);assert.equal(calls,2);
 assert.equal(service.status().watchlist,1);assert.equal(service.list()[0].sources[0].verification,'ATTRIBUTED_ONLY_NOT_VERIFIED');
 const disk=JSON.parse(fs.readFileSync(service.file,'utf8'));disk.items[0].title='corrupted';fs.writeFileSync(service.file,JSON.stringify(disk));assert.throws(()=>service.verify(),/CONCURRENT_CHANGE/);
});
test('module integrated with original navigation and source routes, not a parallel trading app',()=>{
 const root=path.join(__dirname,'..');const app=fs.readFileSync(path.join(root,'public','one-desk.html'),'utf8');const server=fs.readFileSync(path.join(root,'server.js'),'utf8');
 assert.match(app,/data-view="watchlist"/);assert.match(app,/view-watchlist/);assert.match(app,/watchlist-v024c\.html/);
 assert.match(server,/watchlistV024C\.create/);assert.match(server,/autonomyV830\.hermesAdapter/);
 assert.doesNotMatch(fs.readFileSync(path.join(root,'institution','watchlistV024C.js'),'utf8'),/paper\.placeOrder|broker\.execute/);
});
