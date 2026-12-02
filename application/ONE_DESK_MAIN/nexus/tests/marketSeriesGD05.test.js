'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../institution/marketSeriesGD05');

test('crypto charts use the public venue directory, retain completed valid bars, and reuse fetched source',async()=>{
  let calls=0;
  const service=create({now:()=>300000,fetchImpl:async url=>{
    calls++;
    return new Response(JSON.stringify(url.endsWith('/products')?[{id:'LTC-USD',status:'online'}]:
      [[300,1,4,2,3,8],[60,1,4,2,3,8],[120,5,4,2,3,8]]));
  }});
  const input={market:'crypto',symbol:'LTC-USD',interval:'60'};
  const chart=await service.series(input);
  assert.deepEqual(chart.rows,[{time:60000,value:3,open:2,high:4,low:1,volume:8}]);
  assert.match(chart.sourceSha256,/^[a-f0-9]{64}$/);
  await service.series(input);
  await assert.rejects(service.series({...input,symbol:'INVALID-USD'}),/Unsupported/);
  assert.equal(calls,2);
});
test('reference series validate identity, date, direction and signed yields',async()=>{
  const now=()=>Date.UTC(2026,10,25);
  const fx=create({now,fetchImpl:async()=>new Response('KEY,TIME_PERIOD,OBS_VALUE\nEXR.D.AUD.EUR.SP00.A,2026-11-24,1.6\nEXR.D.CAD.EUR.SP00.A,2026-11-24,9\nEXR.D.AUD.EUR.SP00.A,2026-11-26,8')});
  const chart=await fx.series({market:'fx',symbol:'AUD'});
  assert.equal(chart.unit,'AUD per EUR');assert.deepEqual(chart.rows.map(r=>r.value),[1.6]);
  const rates=create({now,fetchImpl:async()=>new Response('<feed><entry><d:NEW_DATE>2026-11-24T00:00:00</d:NEW_DATE><d:BC_10YEAR>-0.3</d:BC_10YEAR></entry></feed>')});
  assert.equal((await rates.series({market:'rates',symbol:'10Y'})).rows[0].value,-0.3);
  await assert.rejects(rates.series({market:'rates',symbol:'constructor'}),/Unsupported/);
});
test('unreachable provider never produces a synthetic series',async()=>{
 const service=create({fetchImpl:async()=>new Response('',{status:429})});
 await assert.rejects(service.series({market:'fx',symbol:'AUD'}),/429/);
});
