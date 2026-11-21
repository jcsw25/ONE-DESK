'use strict';
/** Coinbase Exchange read-only public market reference. NEVER sends signed requests. */
const COINS=Object.freeze(['BTC','ETH','SOL','DOGE']);
const PERIODS=Object.freeze([60,300,900,3600,21600,86400]);
const API='https://api.exchange.coinbase.com/products/';
function validateSymbol(s){if(typeof s!=='string'||!COINS.includes(s))throw Error('UNSUPPORTED_MARKET');return s;}
function validatePeriod(p){const v=Number(p);if(!PERIODS.includes(v))throw Error('UNSUPPORTED_CANDLE_INTERVAL');return v;}
function positive(v){const n=Number(v);return Number.isFinite(n)&&n>0?n:null;}
function create({fetchFn=globalThis.fetch,now=Date.now}={}){
 const cache=new Map();
 async function read(symbol,route,ttl=0){
  validateSymbol(symbol);const key=symbol+':'+route,found=cache.get(key),n=now();
  if(found&&n-found.when<ttl)return found.value;
  const url=API+symbol+'-USD/'+route;
  let resp;try{resp=await fetchFn(url,{headers:{Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(8500)});}catch(e){throw Error('COINBASE_MARKET_NETWORK_UNAVAILABLE');}
  if(!resp?.ok)throw Error('COINBASE_MARKET_HTTP_'+(resp?.status??'UNKNOWN'));
  let payload;try{payload=await resp.json();}catch{throw Error('COINBASE_MARKET_INVALID_JSON');}
  cache.set(key,{when:n,value:payload});return payload;
 }
 async function quote(symbol,{force=false}={}){
  const x=await read(symbol,'ticker',force?0:5000),price=positive(x.price),bid=positive(x.bid),ask=positive(x.ask),time=Date.parse(x.time);
  if(!price||!Number.isFinite(time)||time>now()+10000||now()-time>90000)throw Error('COINBASE_PRICE_UNVERIFIED_OR_STALE');
  if(bid&&ask&&bid>ask)throw Error('COINBASE_BID_ASK_INVERTED');
  return {symbol,product:symbol+'-USD',price,bid,ask,at:new Date(time).toISOString(),retrievedAt:new Date(now()).toISOString(),provider:'Coinbase Exchange public ticker',ageMs:Math.max(0,now()-time),status:'observed',simulated:false};
 }
 async function candles(symbol,period=3600){
  period=validatePeriod(period);
  const x=await read(symbol,'candles?granularity='+period,15000);
  if(!Array.isArray(x))throw Error('COINBASE_CANDLES_UNAVAILABLE');
  const rows=x.filter(r=>Array.isArray(r)&&r.length>=6).map(r=>({time:Number(r[0])*1000,low:Number(r[1]),high:Number(r[2]),open:Number(r[3]),close:Number(r[4]),volume:Number(r[5])})).filter(r=>Number.isFinite(r.time)&&r.time>0&&r.open>0&&r.close>0&&r.low>0&&r.high>=r.low&&r.open<=r.high&&r.open>=r.low&&r.close<=r.high&&r.close>=r.low&&r.volume>=0).sort((a,b)=>a.time-b.time);
  const unique=[];let prev=null;for(const bar of rows){if(bar.time!==prev){unique.push(bar);prev=bar.time;}}
  if(!unique.length)throw Error('COINBASE_NO_VALID_CANDLES');
  return {symbol,period,asOf:new Date(now()).toISOString(),source:'Coinbase Exchange public OHLCV',bars:unique.slice(-300)};
 }
 async function book(symbol){
  const x=await read(symbol,'book?level=2',4000);
  const map=a=>Array.isArray(a)?a.slice(0,12).map(r=>({price:positive(r[0]),size:positive(r[1])})).filter(r=>r.price&&r.size):[];
  const bids=map(x.bids),asks=map(x.asks);
  if(!bids.length||!asks.length)throw Error('COINBASE_ORDERBOOK_UNAVAILABLE');
  return {symbol,bids,asks,spreadUsd:Number((asks[0].price-bids[0].price).toFixed(8)),at:new Date(now()).toISOString(),source:'Coinbase Exchange public aggregated level-2 book; not an executable quote'};
 }
 async function stats(symbol){const x=await read(symbol,'stats',10000);return {symbol,high24h:positive(x.high),low24h:positive(x.low),volume24h:positive(x.volume),open24h:positive(x.open),last:positive(x.last),source:'Coinbase Exchange public 24h statistics',at:new Date(now()).toISOString()};}
 return {quote,candles,book,stats};
}
module.exports={create,COINS,PERIODS,validateSymbol,validatePeriod};
