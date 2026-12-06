'use strict';
/** Read-only public Hyperliquid PERPETUAL reference feed; NO /exchange requests. */
const crypto=require('node:crypto');
const COINS=Object.freeze(['BTC','ETH','SOL','DOGE']);
const API='https://api.hyperliquid.xyz/info';
const INTERVALS=Object.freeze({'1m':60000,'5m':300000,'15m':900000,'1h':3600000,'4h':14400000,'1d':86400000});
const pos=x=>{const n=Number(x);return x===null||x===undefined||x===''||!Number.isFinite(n)||n<=0?null:n;};
const num=x=>{const n=Number(x);return x===null||x===undefined||x===''||!Number.isFinite(n)?null:n;};
const validName=s=>typeof s==='string'&&/^(?:[a-z0-9]{1,16}:)?[A-Za-z0-9][A-Za-z0-9._-]{0,32}$/.test(s)&&!Object.hasOwn(Object.prototype,s);
function sym(symbol){if(typeof symbol!=='string'||!validName(symbol))throw Error('V704_UNSUPPORTED_PERP_MARKET');return symbol;}
function validateSnapshot(meta,book,symbol,nowMs){
 sym(symbol);
 if(!Array.isArray(meta)||meta.length!==2||!Array.isArray(meta[0]?.universe)||!Array.isArray(meta[1]))throw Error('V704_PERP_METADATA_MALFORMED');
 const i=meta[0].universe.findIndex(x=>x?.name===symbol);if(i<0||meta[0].universe[i].isDelisted)throw Error('V704_UNSUPPORTED_PERP_MARKET_OR_DELISTED');
 const spec=meta[0].universe[i],ctx=meta[1][i];if(!ctx)throw Error('V704_PERP_CONTEXT_MISSING');
 const mark=pos(ctx.markPx),index=pos(ctx.oraclePx),funding=num(ctx.funding),openInterest=pos(ctx.openInterest),volume=pos(ctx.dayNtlVlm);
 if(!mark||!index||funding===null)throw Error('V704_PERP_MARK_OR_FUNDING_UNVERIFIED');
 if(!book||book.coin!==symbol||!Number.isSafeInteger(book.time)||book.time>nowMs+5000||nowMs-book.time>25000)throw Error('V704_PERP_BOOK_MISSING_OR_STALE');
 const parseLevels=x=>Array.isArray(x)?x.slice(0,20).map(l=>({price:pos(l?.px),size:pos(l?.sz)})):[];
 const bids=parseLevels(book.levels?.[0]),asks=parseLevels(book.levels?.[1]);
 if(!bids.length||!asks.length||bids.some(x=>!x.price||!x.size)||asks.some(x=>!x.price||!x.size))throw Error('V704_PERP_BOOK_INVALID');
 if(bids.some((b,i)=>i&&b.price>=bids[i-1].price)||asks.some((a,i)=>i&&a.price<=asks[i-1].price))throw Error('V704_PERP_BOOK_LEVELS_NOT_SORTED');
 if(bids[0].price>=asks[0].price)throw Error('V704_PERP_CROSSED_BOOK');
 if(Math.abs(mark-(bids[0].price+asks[0].price)/2)/mark>0.05)throw Error('V704_MARK_BOOK_INCONSISTENT');
 const spreadBps=10000*(asks[0].price-bids[0].price)/mark;
 if(spreadBps>150)throw Error('V704_PERP_SPREAD_TOO_WIDE');
 return {symbol,instrument:symbol+'-USD-PERP',marketType:'PERPETUAL',provider:'Hyperliquid public perpetuals',
  price:mark,markPx:mark,indexPx:index,bid:bids[0].price,ask:asks[0].price,bids,asks,
  fundingRate:funding,openInterestBase:openInterest,volume24hUsd:volume,
  sizeDecimals:Number.isInteger(spec.szDecimals)?spec.szDecimals:null,maxVenueLeverage:Number.isInteger(spec.maxLeverage)?spec.maxLeverage:null,
  venueMarginTierVerified:false,venueFundingSettlementVerified:false,
  at:new Date(book.time).toISOString(),retrievedAt:new Date(nowMs).toISOString(),bookSourceTime:new Date(book.time).toISOString(),
  markProviderSourceTimestamp:null,markTimestampQuality:'PROVIDER_RETRIEVAL_TIME_ONLY',
  modelSource:'Hyperliquid public /info metaAndAssetCtxs + l2Book',
  status:'OBSERVED_PUBLIC_PERP_SNAPSHOT',simulationAssumption:'No exchange execution; depth snapshot is not guaranteed fillable',
  sourceDigest:crypto.createHash('sha256').update(JSON.stringify({symbol,book,ctx,spec})).digest('hex')};
}
function create({fetchFn=globalThis.fetch,now=Date.now}={}){
 const cache=new Map();
 async function post(payload,cacheMs=0){
  const key=JSON.stringify(payload),n=now(),item=cache.get(key);if(cacheMs&&item&&n-item.at<cacheMs)return item.data;
  let response;try{response=await fetchFn(API,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:key,redirect:'error',signal:AbortSignal.timeout(8500)});}catch{throw Error('V704_PERP_PROVIDER_NETWORK_UNAVAILABLE');}
  if(!response?.ok)throw Error('V704_PERP_PROVIDER_HTTP_'+(response?.status||'UNKNOWN'));
  let data;try{if(typeof response.text==='function'){const t=await response.text();if(t.length>3000000)throw Error('oversize');data=JSON.parse(t);}else data=await response.json();}catch{throw Error('V704_PERP_PROVIDER_INVALID_RESPONSE');}
  if(cacheMs){if(cache.size>=512)cache.delete(cache.keys().next().value);cache.set(key,{at:n,data});}return data;
 }
 const listTtl=60000;
 async function markets(){
  const native=await post({type:'meta'},listTtl);
  if(!Array.isArray(native?.universe))throw Error('Market directory unavailable');
  const names=native.universe.filter(m=>!m.isDelisted&&validName(m.name)&&!m.name.includes(':')).map(m=>m.name);
  const missing=[];
  try{
   const [venues,spot]=await Promise.all([post({type:'perpDexs'},listTtl),post({type:'spotMeta'},listTtl)]);
   const usdc=spot.tokens.find(t=>t.name==='USDC')?.index;
   if(!Number.isInteger(usdc)||!Array.isArray(venues))throw Error();
   const extra=await Promise.all(venues.filter(v=>v&&/^[a-z0-9]{1,16}$/.test(v.name)).map(async v=>{
    try{const m=await post({type:'meta',dex:v.name},listTtl);
     if(m.collateralToken!==usdc)return [];
     return m.universe.filter(x=>!x.isDelisted&&validName(x.name)&&x.name.startsWith(v.name+':')).map(x=>x.name);
    }catch{missing.push(v.name);return [];}
   }));names.push(...extra.flat());
  }catch{missing.push('additional venues');}
  return {symbols:[...new Set(names)].sort(),unavailable:missing};
 }
 async function quote(symbol,{force=false}={}){sym(symbol);
  const dex=symbol.includes(':')?symbol.split(':')[0]:null;
  if(dex&&!(await markets()).symbols.includes(symbol))throw Error('Instrument unavailable for this USD paper account');
  const [meta,book]=await Promise.all([post({type:'metaAndAssetCtxs',...(dex?{dex}:{})},force?0:3000),post({type:'l2Book',coin:symbol},force?0:1500)]);
  return validateSnapshot(meta,book,symbol,now());
 }
 async function candles(symbol,interval='1m'){sym(symbol);if(!Object.hasOwn(INTERVALS,interval))throw Error('V704_UNSUPPORTED_INTERVAL');
  const n=now(),period=INTERVALS[interval];const payload=await post({type:'candleSnapshot',req:{coin:symbol,interval,startTime:n-180*period,endTime:n}},15000);
  if(!Array.isArray(payload))throw Error('V704_CANDLE_RESPONSE_INVALID');const seen=new Set();const bars=[];
  for(const x of payload){const start=Number(x?.t),end=Number(x?.T),open=pos(x?.o),high=pos(x?.h),low=pos(x?.l),close=pos(x?.c),vol=num(x?.v);
   if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||end>=n||end<=start||!open||!close||!high||!low||low>Math.min(open,close)||high<Math.max(open,close)||vol===null||vol<0||seen.has(start))continue;
   seen.add(start);bars.push({time:start,open,high,low,close,volume:vol,closedAt:new Date(end).toISOString()});
  }
  bars.sort((a,b)=>a.time-b.time);if(!bars.length)throw Error('V704_NO_COMPLETED_PERP_CANDLES');
  return {symbol,interval,period,provider:'Hyperliquid public perpetual candles',marketType:'PERPETUAL',asOf:new Date(n).toISOString(),status:'HISTORICAL_COMPLETE_CANDLES',bars:bars.slice(-180)};
 }
 return {quote,candles,markets,post};
}
module.exports={create,COINS,INTERVALS,validateSnapshot,sym};
