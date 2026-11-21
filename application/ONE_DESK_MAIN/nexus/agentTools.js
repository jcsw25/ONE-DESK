'use strict';
async function priceHistory(symbol,request=fetch){
 const resolved=require('./marketSymbol').resolve(symbol);symbol=resolved.symbol;
 const source='https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(symbol)+'?range=6mo&interval=1d';
 const response=await require('./dataPipeline').cachedRequest(source,{signal:AbortSignal.timeout(10000)},request);if(!response.ok)throw Error('Price feed HTTP '+response.status);
 const data=(await response.json()).chart?.result?.[0];if(!data?.timestamp)throw Error('Price history unavailable');
 const closes=data.indicators?.quote?.[0]?.close||[];
 const rows=data.timestamp.map((t,i)=>({at:t*1000,value:closes[i]})).filter(r=>Number.isFinite(r.value)&&r.value>0&&new Date(r.at).toISOString().slice(0,10)<new Date().toISOString().slice(0,10));
 const reading=require('./boardResearch').fromCloses(symbol,'Market',symbol,rows.map(r=>r.value),rows.at(-1)?.at,source);
 return {...reading,...resolved,checkedAt:Date.now(),latestQuote:data.meta?.regularMarketPrice,quoteAt:data.meta?.regularMarketTime*1000,limitation:'Daily trend and quoted price only; no valuation, portfolio, borrow or order-book confirmation.'};
}
function similarity(a,b){const words=s=>new Set(s.toLowerCase().match(/[a-z0-9]+/g)||[]);const x=words(a),y=words(b);return [...x].filter(w=>y.has(w)).length/Math.max(1,new Set([...x,...y]).size);}
module.exports={priceHistory,similarity};
