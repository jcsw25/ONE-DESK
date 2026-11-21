'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {create,parseCSV,officialFeed,allowed,leverageStress}=require('../knowledgeHub');
test('macro observations preserve units, dates, missing entries and stale status',()=>{
 const r=parseCSV('observation_date,DGS10\n2026-11-10,4.5\n2026-11-11,.\n2026-11-12,4.6\n2027-01-01,99','DGS10',Date.parse('2026-11-15'));
 assert.equal(r.latest.value,4.6);assert.equal(r.units,'Percent');assert.equal(r.missingObservations,1);assert.equal(r.stale,false);assert.match(r.limitation,/not supplied/);
 assert.equal(parseCSV('observation_date,DGS10\n2020-01-01,1','DGS10').stale,true);
 assert.throws(()=>parseCSV('observation_date,UNRATE\n2026-01-01,1','DGS10'),/schema/);
});
test('RBA RDF feed yields dated official links',()=>{const xml='<rdf:RDF><item><title>Policy</title><link>https://www.rba.gov.au/policy</link><dc:date>2026-11-03T14:30:00+11:00</dc:date></item></rdf:RDF>';assert.equal(officialFeed(xml,'RBA',Date.parse('2026-11-15'))[0].publishedAt,Date.parse('2026-11-03T14:30:00+11:00'));});
test('documents refuse private URLs, unapproved subscriptions and redirects to private hosts',async()=>{
 for(const url of ['http://127.0.0.1','https://www.bloomberg.com/news','https://www.finra.org@localhost/','https://www.finra.org:444/'])assert.throws(()=>allowed(url));
 const hub=create({directory:fs.mkdtempSync(path.join(os.tmpdir(),'knowledge-test-')),request:async()=>new Response('',{status:302,headers:{location:'http://127.0.0.1/'}})});
 const r=await hub.run('read_official','https://www.finra.org/example');assert.equal(r.blocked,true);assert.match(r.error,/approved/);
});
test('actual evidence and feedback persist, cache is explicit, failures are not fabricated',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'knowledge-save-'));let calls=0;
 const options={directory,now:()=>Date.parse('2026-11-15'),request:async()=>{calls++;return new Response('observation_date,DGS10\n2026-11-12,4.6',{headers:{'content-type':'text/csv'}});}};
 const hub=create(options),first=await hub.run('macro_data','DGS10');assert.equal((await hub.run('macro_data','DGS10')).cached,true);assert.equal(calls,1);
 hub.feedback(first.id,{verdict:'questioned',note:'Check the observation date before use'});const restarted=create(options);assert.equal(restarted.snapshot().records[0].feedback[0].verdict,'questioned');assert.equal((await restarted.run('knowledge_search','Treasury')).records[0].id,first.id);
 const blocked=await hub.run('macro_data','MADEUP');assert.equal(blocked.blocked,true);assert.equal(calls,1);
});
test('leverage stress uses ledger costs and allows losses exceeding margin without creating trades',()=>{
 const r=leverageStress({marginUsd:1000,holdingDays:7}),last=r.rows[3].adverseMoves[3];assert.equal(last.grossLossUsd,1250);assert.ok(last.netLossUsd>1250);assert.equal(r.rows[3].approximateMarginExhaustionMovePct,4);assert.equal(r.observedMarketData,false);assert.throws(()=>leverageStress({marginUsd:2000}),/assumptions/);
});
