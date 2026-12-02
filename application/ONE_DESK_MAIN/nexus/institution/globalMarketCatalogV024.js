'use strict';
/** GD04: opt-in, rate-bounded global *discovery*, not an unlicensed quote feed.
 * All results are live provider responses or previously identified cached responses.
 * Without configured provider credentials, broad market coverage is BLOCKED.
 */
const crypto = require('node:crypto');
const clean = (v,n=160) => typeof v==='string'?v.trim().slice(0,n):'';
const hash = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function canonical(row,source,at) {
  const symbol=clean(row.symbol||row.ticker,32).toUpperCase();
  const exchange=clean(row.exchange||row.mic_code||row.primary_exchange,60).toUpperCase();
  const currency=clean(row.currency||row.currency_name,15).toUpperCase();
  const name=clean(row.instrument_name||row.name||row.description,220);
  if(!symbol||!name||!exchange||!/^[A-Z0-9.\-/:_]{1,32}$/.test(symbol))return null;
  const assetClass=clean(row.instrument_type||row.type||row.market,70).toUpperCase()||'UNVERIFIED';
  // Exchange + currency and provider are part of identity: ambiguous ticker symbols never collide.
  return {id:'ins-'+hash([source,exchange,symbol,currency]).slice(0,24),symbol,name,exchange,currency,assetClass,
    country:clean(row.country,70)||null,source,discoveredAt:at,discoveryVerified:true,
    quoteVerified:false,fundamentalsVerified:false,licenseForRedistribution:'NOT_VERIFIED'};
}
function create({now=Date.now,env=process.env,fetchImpl=globalThis.fetch,minIntervalMs=1200,maxQueriesPerHour=30}={}) {
  const registry=[
    {name:'Twelve Data',key:env.TWELVE_DATA_API_KEY,makeUrl:(q,key)=>`https://api.twelvedata.com/symbol_search?symbol=${encodeURIComponent(q)}&outputsize=30&apikey=${encodeURIComponent(key)}`,
      decode:j=>Array.isArray(j?.data)?j.data:[]},
    {name:'Massive',key:env.MASSIVE_API_KEY,makeUrl:(q,key)=>`https://api.massive.com/v3/reference/tickers?search=${encodeURIComponent(q)}&limit=30&active=true&apiKey=${encodeURIComponent(key)}`,
      decode:j=>Array.isArray(j?.results)?j.results:[]}
  ];
  let log=[],cache=new Map(),busy=false,lastRun=0;
  const usable=()=>registry.filter(x=>typeof x.key==='string'&&x.key.length>5);
  const status=()=>({mode:'ON_DEMAND_SOURCE_VERIFIED_DISCOVERY_ONLY',providers:registry.map(p=>({name:p.name,configured:!!usable().find(x=>x.name===p.name)})),
    distinctDiscovered:[...new Set([...cache.values()].flatMap(x=>x.items.map(i=>i.id)))].length,
    actualVerifiedTradableCoverage:0,rawMarketDataCoverage:'NOT_VERIFIED',fundamentalCoverage:'NOT_VERIFIED',
    queriedLastHour:log.filter(x=>now()-x<3600000).length,searchRequiresConfiguredProvider:true,
    noGlobalMarketClaim:true});
  async function search(q,{assetClass=null}={}) {
    q=clean(q,80);
    if(q.length<2||/[\x00-\x1f]/.test(q))throw Error('GD04_INVALID_CATALOG_SEARCH');
    if(assetClass!=null&&(typeof assetClass!=='string'||assetClass.length>70))throw Error('GD04_INVALID_ASSET_CLASS');
    const key=q.toLowerCase()+'|'+String(assetClass||'').toLowerCase(),cached=cache.get(key);
    if(cached&&now()-cached.at<600000)return {...cached,status:'CACHED_PROVIDER_DISCOVERY',cached:true};
    const active=usable();if(!active.length)return {status:'BLOCKED',reason:'NO_APPROVED_MARKET_DATA_PROVIDER_CONFIGURED',items:[],providers:status().providers};
    log=log.filter(x=>now()-x<3600000);
    if(busy||log.length>=maxQueriesPerHour||now()-lastRun<minIntervalMs)return {status:'BLOCKED',reason:'SOURCE_RATE_LIMIT_OR_INFLIGHT',items:[],providers:status().providers};
    busy=true;lastRun=now();log.push(lastRun);
    let items=[],providerResults=[];
    try {
      for(const provider of active){
        try {
          const res=await fetchImpl(provider.makeUrl(q,provider.key),{signal:AbortSignal.timeout(7000),headers:{'Accept':'application/json'}});
          if(!res.ok)throw Error('HTTP_STATUS_'+res.status);
          const j=await res.json();if(j?.status==='error'||j?.error)throw Error('PROVIDER_APPLICATION_ERROR');
          const rows=provider.decode(j);const at=new Date(now()).toISOString();
          const normalized=rows.slice(0,35).map(r=>canonical(r,provider.name,at)).filter(Boolean);
          providerResults.push({provider:provider.name,status:'RESPONSE_PARSED',returned:normalized.length,retrievedAt:at});
          items.push(...normalized);
        } catch(e) {providerResults.push({provider:provider.name,status:'BLOCKED',reason:clean(e.message,80).replace(/apikey=[^&]+/ig,'apikey=[REDACTED]')});}
      }
      items=items.filter((v,i,a)=>a.findIndex(x=>x.id===v.id)===i).filter(x=>!assetClass||x.assetClass.includes(assetClass.toUpperCase()));
      const record={status:items.length?'DISCOVERED_NOT_VERIFIED_AS_TRADABLE':'NO_MATCHES_VERIFIED',q,at:now(),items:items.slice(0,80),providers:providerResults};
      cache.set(key,record);if(cache.size>120)cache.delete(cache.keys().next().value);
      return record;
    } finally {busy=false;}
  }
  return {search,status};
}
module.exports={create,canonical};
