'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const d=require('../scripts/first-run-doctor');
test('doctor accepts only known status labels and scrubs lines',()=>{
 assert.equal(d.summaryLine('Check',d.STATES.PASS,'hello\nworld'), 'PASS        Check: hello world');
 assert.throws(()=>d.summaryLine('x','ANYTHING','x'),/Invalid diagnostic result/);
});
test('doctor reports live server only for live mode with no synthetic candles',async()=>{
 const request=async()=>({ok:true,json:async()=>({mode:'LIVE',syntheticCandles:false})});
 assert.equal((await d.checkServer({request})).status,d.STATES.PASS);
});
test('doctor refuses synthetic or old server as a real live server',async()=>{
 const request=async()=>({ok:true,json:async()=>({mode:'DEMO',syntheticCandles:true})});
 assert.equal((await d.checkServer({request})).status,d.STATES.FAIL);
});
test('doctor reports unavailable server with actionable startup advice',async()=>{
 const request=async()=>{throw Error('sensitive private path must not leak');};
 const state=await d.checkServer({request});
 assert.equal(state.status,d.STATES.FAIL);
 assert.match(state.info,/START_LUNA_DESK/);
 assert.doesNotMatch(state.info,/sensitive|private path/);
});
test('doctor checks valid sourced public ticker and its freshness',async()=>{
 const good=async()=>({ok:true,json:async()=>({price:'100',time:new Date(Date.now()-30000).toISOString()})});
 const stale=async()=>({ok:true,json:async()=>({price:'100',time:new Date(Date.now()-3600000).toISOString()})});
 assert.equal((await d.checkMarket({request:good})).status,d.STATES.PASS);
 assert.equal((await d.checkMarket({request:stale})).status,d.STATES.FAIL);
});
test('doctor strips errors to safe status descriptions',()=>{
 assert.equal(d.sanitizedError({name:'TimeoutError',message:'token=secret'}),'Timed out');
 assert.equal(d.sanitizedError({message:'C:\\Users\\Secret\\credentials.json'}),'Connection or check failed');
});
