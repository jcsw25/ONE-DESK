'use strict';
/** Versioned, immutable research data. Provider receipts are evidence, NOT trading entitlements. */
const crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path');
const {write}=require('./persistJSON');
const rootDir=path.join(__dirname,'data','quant-v4');
const ASSETS=Object.freeze({sp500:{name:'S&P 500 index',calendar:'US_SESSION',symbol:'SP:SPX'},btc:{name:'Bitcoin',calendar:'CONTINUOUS',symbol:'COINBASE:BTCUSD'},eth:{name:'Ethereum',calendar:'CONTINUOUS',symbol:'HYPERLIQUID:ETH'},sol:{name:'Solana',calendar:'CONTINUOUS',symbol:'HYPERLIQUID:SOL'},doge:{name:'Dogecoin',calendar:'CONTINUOUS',symbol:'HYPERLIQUID:DOGE'},gold:{name:'Gold futures proxy',calendar:'FUTURES',symbol:'COMEX:GC1!'},oil:{name:'WTI futures proxy',calendar:'FUTURES',symbol:'NYMEX:CL1!'},nvda:{name:'NVIDIA common stock',calendar:'US_SESSION',symbol:'NASDAQ:NVDA'}});
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function normalize(body){
 if(!body||typeof body!=='object'||!ASSETS[body.assetId])throw Error('Choose one of five supported markets');
 if(!Array.isArray(body.rows)||body.rows.length<120||body.rows.length>6500)throw Error('Expected 120–6,500 dated observations');
 const sourceName=String(body.sourceName||'').trim(),instrument=String(body.instrument||'').trim();
 if(sourceName.length<3||sourceName.length>120||instrument.length<3||instrument.length>150)throw Error('A specific data source and instrument are required');
 if(body.synthetic!==true&&body.sourceType!=='manual'&&body.sourceType!=='hyperliquid-public')throw Error('Declare the input source type');
 const rows=[];let last=-Infinity;
 for(const [i,r] of body.rows.entries()){
  if(!r||typeof r.date!=='string'||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(r.date))throw Error(`Row ${i+1}: invalid YYYY-MM-DD date`);
  const t=Date.parse(r.date+'T00:00:00Z');if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,10)!==r.date||t<=last)throw Error('Observations must have valid, ascending, non-repeated dates');
  if(last!==-Infinity&&t-last>12*86400000)throw Error('Data gap exceeds 12 days; inspect missing bars and split your dataset');
  if(ASSETS[body.assetId].calendar==='CONTINUOUS'&&last!==-Infinity&&t-last>3*86400000)throw Error('Crypto data gap exceeds three days');
  const close=Number(r.close),open=r.open==null?close:Number(r.open),high=r.high==null?Math.max(open,close):Number(r.high),low=r.low==null?Math.min(open,close):Number(r.low),volume=r.volume==null?null:Number(r.volume);
  if(![close,open,high,low].every(v=>Number.isFinite(v)&&v>0&&v<1e10)||high<Math.max(open,close,low)||low>Math.min(open,close,high)||volume!==null&&(!Number.isFinite(volume)||volume<0))throw Error(`Row ${i+1}: invalid price / OHLC / volume`);
  rows.push({date:r.date,open,high,low,close,volume});last=t;
 }
 return {assetId:body.assetId,sourceName,instrument,sourceType:body.synthetic===true?'synthetic':body.sourceType,synthetic:body.synthetic===true,verifiedProvider:body.sourceType==='hyperliquid-public'&&body.synthetic!==true,rows,sourceUrl:typeof body.sourceUrl==='string'&&/^https:\/\//.test(body.sourceUrl)?body.sourceUrl.slice(0,350):null,license:'User must verify data rights, corporate actions, session calendars and instrument equivalence; no execution entitlement.',calendar:ASSETS[body.assetId].calendar};
}
function sample(assetId='btc'){
 if(!ASSETS[assetId])throw Error('Unknown asset');const rows=[];let t=Date.UTC(2024,0,2),p=100;
 for(let i=0;i<360;i++){while(ASSETS[assetId].calendar!=='CONTINUOUS'&&[0,6].includes(new Date(t).getUTCDay()))t+=86400000;const n=Math.sin(i*.15)*.009+Math.cos(i*.041)*.007+.0002;p*=1+n;rows.push({date:new Date(t).toISOString().slice(0,10),open:p/(1+n),high:Math.max(p,p/(1+n))*1.003,low:Math.min(p,p/(1+n))*.997,close:p,volume:1000+i});t+=86400000;}
 return normalize({assetId,rows,sourceName:'DETERMINISTIC SYNTHETIC SOFTWARE FIXTURE',instrument:`SIMULATED ${assetId.toUpperCase()} (not a market instrument)`,sourceType:'manual',synthetic:true});
}
async function hyperliquidCandles({assetId='btc',fetchFn=fetch,clock=()=>Date.now()}={}){
 if(!['btc','eth','sol','doge'].includes(assetId))throw Error('Unsupported approved perpetual instrument');
 const now=clock(),symbol=assetId.toUpperCase(),body={type:'candleSnapshot',req:{coin:symbol,interval:'1d',startTime:now-370*86400000,endTime:now}};
 const r=await fetchFn('https://api.hyperliquid.xyz/info',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(9000),redirect:'error'});
 if(!r.ok)throw Error('Hyperliquid public candle endpoint HTTP '+r.status);
 const data=await r.json();if(!Array.isArray(data)||data.length>800)throw Error('Unexpected public candle response');
 const unique=new Map();for(const [i,b] of data.entries()){
  const start=Number(b.t),end=Number(b.T);if(!Number.isFinite(start)||!Number.isFinite(end)||end<start)throw Error('Malformed public candle timestamp');
  if(b.s&&b.s!==symbol||b.i&&b.i!=='1d')throw Error('Incorrect market identity or candle timeframe');
  if(end>=now)continue;const date=new Date(start).toISOString().slice(0,10);
  if(unique.has(date))throw Error('Duplicate public candle date '+date);
  unique.set(date,{date,open:Number(b.o),high:Number(b.h),low:Number(b.l),close:Number(b.c),volume:Number(b.v)});
 }
 return normalize({assetId,rows:[...unique.values()].sort((a,b)=>a.date.localeCompare(b.date)),
  sourceName:'Hyperliquid public /info candleSnapshot',sourceType:'hyperliquid-public',
  instrument:`Hyperliquid ${symbol} perpetual daily candles (NOT Coinbase spot)`,
  sourceUrl:'https://hyperliquid.gitbook.io/Hyperliquid-docs/for-developers/api/info-endpoint'});
}
async function hyperliquidBTC(args={}){return hyperliquidCandles({...args,assetId:'btc'});}

function create({directory=rootDir,clock=()=>new Date().toISOString()}={}){
 fs.mkdirSync(directory,{recursive:true});const file=path.join(directory,'datasets.json');
 let s=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{schema:4,datasets:[]};if(s.schema!==4||!Array.isArray(s.datasets))throw Error('Quant data catalogue schema invalid; original retained');
 function verify(d){const copy={...d};delete copy.createdAt;delete copy.id;delete copy.contentHash;if(hash(copy)!==d.contentHash||d.id!==d.contentHash.slice(0,20))throw Error('Data catalogue integrity error — imports blocked');return true;}
 s.datasets.forEach(verify);
 function list(){s.datasets.forEach(verify);return s.datasets.slice().reverse().map(({id,createdAt,assetId,sourceName,instrument,sourceType,synthetic,verifiedProvider,rows,calendar})=>({id,createdAt,assetId,sourceName,instrument,sourceType,synthetic,verifiedProvider,calendar,observations:rows.length,first:rows[0].date,last:rows.at(-1).date}));}
 function get(id){const d=s.datasets.find(x=>x.id===id);if(!d)throw Error('Dataset not found');verify(d);return d;}
 function add(body,{trustedProvider=false}={}){if(body?.sourceType==='hyperliquid-public'&&!trustedProvider)throw Error('Provider provenance cannot be claimed by a manual import');const norm=normalize(body);const contentHash=hash(norm),id=contentHash.slice(0,20);if(s.datasets.some(x=>x.id===id))return get(id);if(s.datasets.length>=30)throw Error('Data catalogue full — export/backup before more imports');const d={...norm,id,contentHash,createdAt:clock()};s.datasets.push(d);write(file,s);return d;}
 return {list,get,add,check:()=>s.datasets.every(verify),file};
}
module.exports={ASSETS,normalize,sample,hyperliquidBTC,hyperliquidCandles,create,hash};
