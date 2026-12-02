'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {lookup,fulfill}=require('../institution/agentLookupGD05');
const {observe,verify}=require('../institution/researchToolsGD05');
const {resolve,history}=require('../institution/globalHistoryGD05');
const {messengerRoster,allowed}=require('../hermesMessaging');
test('each public seat reaches the research-enabled Messenger; leadership retains existing seat keys',()=>{
 const seats=messengerRoster.filter(s=>s.chatAvailable!==false);
 assert.equal(seats.length,31);assert.ok(seats.every(s=>allowed(s.name)));
 assert.equal(seats.find(s=>s.name==='Chairman').displayName,'Bobby');
 assert.equal(seats.find(s=>s.name==='Dimon').displayName,'G-Dragon');
 assert.equal(allowed('Hale'),false);
});
test('research tools require the exact web policy, and report failed native operations',()=>{
 verify({info:{enabled_toolsets:['web']}});assert.throws(()=>verify({info:{enabled_toolsets:['web','terminal']}}));
 assert.equal(observe('tool.complete',{name:'web_search',is_error:true}).state,'failed');
 assert.throws(()=>observe('tool.start',{name:'execute_terminal'}));
});
test('a model lookup returns attributed search results and preserves its paragraph',async()=>{
 const out=await fulfill('Published opinion.\nGD05_LOOKUP {"tool":"search","query":"ECB reference rates"}',{fetchFn:async url=>{
   assert.equal(url.hostname,'www.bing.com');assert.equal(url.searchParams.get('q'),'ECB reference rates');
   return new Response('<rss><item><title>Reference rates</title><link>https://www.ecb.europa.eu/</link></item></rss>');
 }});
 assert.equal(out.receipt.hits[0].title,'Reference rates');assert.match(out.text,/Published opinion/);
 assert.equal((await fulfill('An ordinary opinion.')).receipt,null);
 await assert.rejects(()=>lookup({tool:'read',url:'http://127.0.0.1/'}));
});
test('global history validates symbol and OHLC values and accepts venue-qualified symbols',async()=>{
 assert.equal(resolve('ASX:BHP'),'BHP.AX');assert.equal(resolve('TVC:SPX'),'^GSPC');
 await assert.rejects(()=>history('file:///private'));
 const mock=async()=>Response.json({chart:{result:[{meta:{symbol:'AAPL',currency:'USD'},timestamp:[1000,2000],indicators:{quote:[{open:[1,1],high:[2,0.1],low:[0.8,0.5],close:[1.2,1.1]}]}}]}});
 assert.equal((await history('NASDAQ:AAPL','1M',mock)).bars.length,1);
});
