'use strict';

const crypto = require('node:crypto');
const {localOnly} = require('../hermesGatewayProbe');

const currencies = ['AUD', 'CAD', 'CHF', 'GBP', 'JPY', 'NZD', 'USD'];
const tenors = {'2Y':'BC_2YEAR', '5Y':'BC_5YEAR', '10Y':'BC_10YEAR', '30Y':'BC_30YEAR'};
const periods = [60, 300, 900, 3600, 21600, 86400];
const exchange = 'https://api.exchange.coinbase.com/products';
const productPattern = /^[A-Z0-9]{1,16}-[A-Z0-9]{1,16}$/;

function requireInput(condition) {
  if (!condition) throw Object.assign(new Error('Unsupported market, product or interval'), {status:400});
}

function daily(date, value, now) {
  const time = Date.parse(date + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(time) || time > now ||
      new Date(time).toISOString().slice(0,10) !== date || !value?.trim() || !Number.isFinite(Number(value))) return null;
  return {time, value:Number(value)};
}

function ecbRows(raw, currency, now) {
  // The requested key, observation date and value precede the free-text title fields.
  const lines = raw.trim().split(/\r?\n/);
  const header = lines.shift().split(',');
  const key = header.indexOf('KEY'), date = header.indexOf('TIME_PERIOD'), value = header.indexOf('OBS_VALUE');
  if ([key,date,value].includes(-1)) throw Error('Unrecognized ECB response');
  return lines.map(line => line.split(',')).filter(row => row[key] === 'EXR.D.'+currency+'.EUR.SP00.A')
    .map(row => daily(row[date], row[value], now)).filter(row => row && row.value > 0);
}

function treasuryRows(raw, tenor, now) {
  const field = tenors[tenor], price = new RegExp('<d:'+field+'(?:\\s[^>]*)?>([^<]+)</d:'+field+'>');
  return [...raw.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/g)].map(match => {
    const date = /<d:NEW_DATE(?:\s[^>]*)?>(\d{4}-\d{2}-\d{2})/.exec(match[1]);
    const value = price.exec(match[1]);
    return date && value ? daily(date[1], value[1], now) : null;
  }).filter(Boolean);
}

function coinRows(raw, seconds, now) {
  const rows = JSON.parse(raw);
  if (!Array.isArray(rows)) throw Error('Unrecognized exchange response');
  return rows.filter(row => Array.isArray(row) && row.length >= 6 && row.slice(0,6).every(Number.isFinite))
    .filter(([t,l,h,o,c,v]) => Number.isSafeInteger(t) && t>0 && (t+seconds)*1000<=now &&
      l>0 && l<=Math.min(o,c) && h>=Math.max(o,c) && v>=0)
    .map(([t,low,high,open,close,volume]) => ({time:t*1000,value:close,low,high,open,volume}));
}

function create({fetchImpl=fetch, now=Date.now}={}) {
  const cache = new Map(), inflight = new Map();
  let starts=[];
  async function read(url, ttl) {
    const hit = cache.get(url);
    if (hit && now()-hit.at<ttl) return hit;
    if (inflight.has(url)) return inflight.get(url);
    starts=starts.filter(t=>now()-t<60000);
    if(starts.length>=30) throw Object.assign(Error('Request limit reached. Try again in a minute.'),{status:429});
    starts.push(now());
    const work=(async()=>{
      const res=await fetchImpl(url,{signal:AbortSignal.timeout(20000),redirect:'error',headers:{'User-Agent':'ONE-DESK-Research/024C'}});
      if(!res.ok) throw Error('Provider returned HTTP '+res.status);
      const raw=await res.text();
      const record={at:now(),raw,digest:crypto.createHash('sha256').update(raw).digest('hex')};
      if(cache.size>=40)cache.delete(cache.keys().next().value);
      cache.set(url,record);return record;
    })();
    inflight.set(url,work);
    try{return await work;}finally{inflight.delete(url);}
  }
  async function products() {
    const record=await read(exchange,600000);
    const list=JSON.parse(record.raw);
    if(!Array.isArray(list))throw Error('Invalid product directory');
    return [...new Set(list.filter(p=>p.status==='online' && !p.trading_disabled && productPattern.test(p.id)).map(p=>p.id))].sort();
  }
  async function series({market,symbol,interval='86400'}) {
    let source,url,unit,parse,ttl=3600000;
    if(market==='crypto'){
      const seconds=Number(interval);
      requireInput(productPattern.test(symbol) && periods.includes(seconds));
      requireInput((await products()).includes(symbol));
      url=exchange+'/'+symbol+'/candles?granularity='+seconds;
      source='Coinbase Exchange'; unit=symbol.split('-')[1]+' per '+symbol.split('-')[0];
      parse=(raw,t)=>coinRows(raw,seconds,t);ttl=60000;
    }else if(market==='fx'){
      requireInput(currencies.includes(symbol));
      url='https://data-api.ecb.europa.eu/service/data/EXR/D.'+symbol+'.EUR.SP00.A?lastNObservations=90&format=csvdata';
      source='European Central Bank';unit=symbol+' per EUR';parse=(raw,t)=>ecbRows(raw,symbol,t);
    }else{
      requireInput(market==='rates' && Object.hasOwn(tenors,symbol));
      const year=new Date(now()).getUTCFullYear();
      url='https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value='+year;
      source='U.S. Treasury';unit='percent per annum';parse=(raw,t)=>treasuryRows(raw,symbol,t);
    }
    let record, parsed;
    try {
      record=await read(url,ttl);parsed=parse(record.raw,record.at);
      if(!parsed.length)throw Error('No observations in provider response');
    } catch(error) {
      if(market!=='rates'||error.status===429)throw error;
      const id='DGS'+symbol.slice(0,-1);
      url='https://fred.stlouisfed.org/graph/fredgraph.csv?id='+id+'&cosd='+new Date(now()-125*86400000).toISOString().slice(0,10);
      source='Federal Reserve (FRED)';record=await read(url,ttl);
      const lines=record.raw.trim().split(/\r?\n/);if(lines.shift()!=='observation_date,'+id)throw Error('Unexpected FRED series');
      parsed=lines.map(line=>{const [date,value]=line.split(',');return daily(date,value,record.at)}).filter(Boolean);
    }
    const unique=new Map(parsed.map(row=>[row.time,row]));
    const rows=[...unique.values()].sort((a,b)=>a.time-b.time).slice(-300);
    if(!rows.length)throw Error('No usable published observations for this selection');
    return {market,symbol,unit,source,url,retrievedAt:new Date(record.at).toISOString(),sourceSha256:record.digest,rows};
  }
  return {products,series};
}

function attach(app) {
  const service=create();
  app.use('/api/gd05/markets',localOnly);
  const handle=fn=>async(req,res)=>{
    try{res.json(await fn(req));}catch(e){res.status(e.status||503).json({error:e.message});}
  };
  app.get('/api/gd05/markets/products',handle(()=>service.products()));
  app.get('/api/gd05/markets/series',handle(req=>service.series(req.query)));
}
module.exports={create,attach,currencies,tenors,periods};

