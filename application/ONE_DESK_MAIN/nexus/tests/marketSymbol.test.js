'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {resolve}=require('../marketSymbol');
test('recover known aliases and exact diagnostic suffix without guessing assets from prose',()=>{
 assert.equal(resolve('TSLA-USD: invalid market symbol error').symbol,'TSLA');assert.equal(resolve('SOL').symbol,'SOL-USD');assert.equal(resolve('TSLA').normalized,false);
 for(const bad of ['TSLA and SOL','price delay and latency','TSLA-USD: buy now','https://example.com'])assert.throws(()=>resolve(bad),/Invalid market symbol/);
});
test('history uses canonical URL and records original argument with actual observations',async()=>{
 const now=Math.floor(Date.now()/86400000)*86400;let url;
 const result=await require('../agentTools').priceHistory('TSLA-USD: invalid market symbol error',async source=>{url=source;return {ok:true,json:async()=>({chart:{result:[{timestamp:Array.from({length:60},(_,i)=>now-(60-i)*86400),indicators:{quote:[{close:Array.from({length:60},(_,i)=>100+i)}]},meta:{regularMarketPrice:159,regularMarketTime:now}}]}})};});
 assert.match(url,/chart\/TSLA\?/);assert.equal(result.symbol,'TSLA');assert.equal(result.normalized,true);assert.equal(result.last,159);
});
