'use strict';
/** LUNA DESK MARKET DATA — observed public reference quotes and bounded RSS retrieval.
 * No trading, no invented fallback prices, no arbitrary fetch URLs. */
const ASSETS=Object.freeze({
 sp500:{id:'sp500',name:'S&P 500',tag:'US EQUITIES · BENCHMARK INDEX',short:'SPX',instrument:'S&P 500 index (not directly tradable)',quoteSymbol:'%5EGSPC',chart:'SP:SPX',currency:'USD',unit:'index pts',news:'S&P 500 US stock market economic earnings',market:'US cash session',description:'US large-cap equity index spanning eleven sectors. Index movement is not identical to SPY, index futures, or a perpetual contract.',drivers:['Treasury yields and real rates','Corporate earnings breadth','Fed policy and liquidity','Market breadth and concentration'],keyQuestions:['Is the advance broad or dominated by megacaps?','How are forward earnings changing relative to multiples?','Is volatility priced consistently with macro risk?'],sourceLinks:[['S&P Dow Jones Indices','https://www.spglobal.com/spdji/en/indices/equity/sp-500/'],['Federal Reserve economic data','https://fred.stlouisfed.org/']]},
 btc:{id:'btc',name:'Bitcoin',tag:'DIGITAL ASSETS · SPOT REFERENCE',short:'BTC',instrument:'Coinbase BTC-USD spot (not a perpetual)',chart:'COINBASE:BTCUSD',currency:'USD',unit:'USD / BTC',news:'Bitcoin BTC institutional adoption regulation onchain',market:'24 / 7',description:'Digital bearer asset exposed to dollar liquidity, global risk appetite, ETF flows and crypto-specific positioning.',drivers:['ETF and institutional flows','Funding and open interest','On-chain liquidity and supply','Regulation and USD liquidity'],keyQuestions:['Are spot flows supporting the move?','Are perpetual funding and liquidation risks concentrated?','What would invalidate the present liquidity thesis?'],sourceLinks:[['Coinbase BTC-USD market','https://www.coinbase.com/price/bitcoin'],['Hyperliquid data API','https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/info-endpoint']]},
 gold:{id:'gold',name:'Gold',tag:'COMMODITIES · COMEX FUTURES REFERENCE',short:'XAU',instrument:'COMEX gold front-month futures reference (GC=F), not physical spot XAU/USD',quoteSymbol:'GC%3DF',chart:'COMEX:GC1!',currency:'USD',unit:'USD / troy oz',news:'Gold COMEX bullion central banks precious metals real yields',market:'Futures session',description:'Gold is sensitive to real yields, the US dollar, official-sector demand and changes in risk perception. Futures differ from physical spot.',drivers:['Real yields and US dollar','Central-bank reserve demand','Inflation expectations','Geopolitical stress and safe-haven flows'],keyQuestions:['Is price reacting to real yields or risk aversion?','Are futures spreads and carry changing?','Is reported demand corroborated by primary data?'],sourceLinks:[['World Gold Council data','https://www.gold.org/goldhub/data'],['CME Gold futures','https://www.cmegroup.com/markets/metals/precious/gold.html']]},
 oil:{id:'oil',name:'WTI Crude Oil',tag:'ENERGY · WTI FUTURES REFERENCE',short:'WTI',instrument:'NYMEX WTI front-month futures reference (CL=F), not spot barrels',quoteSymbol:'CL%3DF',chart:'NYMEX:CL1!',currency:'USD',unit:'USD / barrel',news:'WTI crude oil OPEC EIA inventories supply demand',market:'Futures session',description:'WTI reflects supply/demand, OPEC+ policy, inventories and the futures curve. Front-month rollover can distort history.',drivers:['EIA stocks and refinery runs','OPEC+ production policy','China and global demand','Geopolitical supply disruptions'],keyQuestions:['Do inventory trends confirm the headline?','Is the market in backwardation or contango?','What supply-response would undermine the thesis?'],sourceLinks:[['EIA weekly petroleum status','https://www.eia.gov/petroleum/supply/weekly/'],['CME WTI futures','https://www.cmegroup.com/markets/energy/crude-oil/light-sweet-crude.html']]},
 nvda:{id:'nvda',name:'NVIDIA',tag:'SEMICONDUCTORS · NASDAQ EQUITY',short:'NVDA',instrument:'NASDAQ:NVDA common equity reference (not a synthetic perp)',quoteSymbol:'NVDA',chart:'NASDAQ:NVDA',currency:'USD',unit:'USD / share',news:'NVIDIA NVDA earnings AI datacenter Blackwell export controls',market:'US cash session',description:'A dominant AI-compute supplier where AI datacenter demand, gross margins, export restrictions and hyperscaler capex drive expectations.',drivers:['Data-center revenue and backlog','Gross margin and product transition','Hyperscaler capital expenditure','Export regulation and competition'],keyQuestions:['How does demand growth compare with embedded expectations?','Is supply or energy infrastructure the bottleneck?','What do margins reveal about pricing power?'],sourceLinks:[['NVIDIA investor relations','https://investor.nvidia.com/'],['NVIDIA SEC filings','https://www.sec.gov/edgar/browse/?CIK=1045810']]}
});
const quoteCache=new Map(),newsCache=new Map(),historyCache=new Map();
const acceptNum=v=>typeof v==='number'&&Number.isFinite(v)&&v>0&&v<1e10;
async function getJson(url,opts={}){const r=await fetch(url,{...opts,signal:AbortSignal.timeout(7500),headers:{'User-Agent':'LunaDeskResearch/1.8 (local research terminal)',Accept:'application/json',...(opts.headers||{})}});if(!r.ok)throw Error('Provider HTTP '+r.status);const str=await r.text();if(str.length>2500000)throw Error('Provider response too large');return JSON.parse(str);}
function yQuote(response,asset,now){const x=response?.chart?.result?.[0],meta=x?.meta;if(!meta)throw Error('No provider quote returned');const px=Number(meta.regularMarketPrice),ts=Number(meta.regularMarketTime)*1000;if(!acceptNum(px)||!Number.isFinite(ts)||ts<=0||ts>now+300000)throw Error('Invalid reference price or source timestamp');const prior=Number(meta.chartPreviousClose??meta.previousClose);return {assetId:asset.id,price:px,previousClose:acceptNum(prior)?prior:null,changePct:acceptNum(prior)?(px/prior-1)*100:null,currency:meta.currency||asset.currency,instrument:asset.instrument,provider:'Yahoo Finance public chart endpoint (unofficial, may be delayed)',providerUrl:'https://finance.yahoo.com/quote/'+encodeURIComponent(asset.id==='sp500'?'^GSPC':asset.id==='gold'?'GC=F':asset.id==='oil'?'CL=F':'NVDA'),sourceAt:new Date(ts).toISOString(),fetchedAt:new Date(now).toISOString(),isDerivative:asset.id==='gold'||asset.id==='oil',warning:'Market data may be delayed and is not licensed for execution.'};}
function cQuote(response,asset,now){const px=Number(response?.price),ts=new Date(response?.time).getTime();if(!acceptNum(px)||!Number.isFinite(ts)||ts<=0||ts>now+300000)throw Error('Invalid Coinbase spot quote');return {assetId:asset.id,price:px,previousClose:null,changePct:null,currency:'USD',instrument:asset.instrument,provider:'Coinbase Exchange public spot ticker',providerUrl:'https://api.exchange.coinbase.com/products/BTC-USD/ticker',sourceAt:new Date(ts).toISOString(),fetchedAt:new Date(now).toISOString(),isDerivative:false,warning:'Spot reference only; not Hyperliquid execution price.'};}
async function quote(id,{http=getJson,now=Date.now,force=false}={}){
 const asset=ASSETS[id];if(!asset)throw Error('Unknown desk asset');const n=now(),cached=quoteCache.get(id);if(!force&&cached&&n-cached.at<45000)return cached.value;
 try{const v=id==='btc'?cQuote(await http('https://api.exchange.coinbase.com/products/BTC-USD/ticker'),asset,n):yQuote(await http('https://query1.finance.yahoo.com/v8/finance/chart/'+asset.quoteSymbol+'?interval=1d&range=5d'),asset,n);quoteCache.set(id,{at:n,value:{status:'observed',...v}});return {status:'observed',...v};}
 catch(error){return {status:'unavailable',assetId:id,price:null,provider:id==='btc'?'Coinbase Exchange':'Yahoo Finance public chart',fetchedAt:new Date(n).toISOString(),sourceAt:null,error:String(error.message).slice(0,120),lastSuccessfulAt:cached?.value?.sourceAt||null,warning:'Unavailable — never replacing with synthetic or stale data.'};}
}
function summarizeBars(raw,asset){
 if(!Array.isArray(raw)||raw.length<55)throw Error('Insufficient valid chronological observations for 50-day indicators');
 const rows=raw.filter(x=>Number.isFinite(x.time)&&Number.isFinite(x.close)&&x.close>0).sort((a,b)=>a.time-b.time);
 const dates=new Set();const unique=[];for(const bar of rows){const d=new Date(bar.time).toISOString().slice(0,10);if(dates.has(d))continue;dates.add(d);unique.push({...bar,date:d});}
 if(unique.length<55)throw Error('Insufficient unique historical bars');
 const n=unique.length,latest=unique[n-1],close=i=>unique[i].close;
 const avg=k=>unique.slice(-k).reduce((a,x)=>a+x.close,0)/k;
 let gains=0,losses=0;for(let i=n-14;i<n;i++){const r=close(i)-close(i-1);gains+=Math.max(0,r);losses+=Math.max(0,-r);}const rsi=losses===0?100:gains===0?0:100-100/(1+gains/losses);
 const returns=[];for(let i=n-20;i<n;i++)returns.push(Math.log(close(i)/close(i-1)));
 const mean=returns.reduce((a,b)=>a+b,0)/returns.length;
 const sd=Math.sqrt(returns.reduce((a,b)=>a+(b-mean)**2,0)/returns.length);
 const last20=unique.slice(-20),high=Math.max(...last20.map(x=>Number.isFinite(x.high)?x.high:x.close)),low=Math.min(...last20.map(x=>Number.isFinite(x.low)?x.low:x.close));
 const sma20=avg(20),sma50=avg(50);
 const round=v=>Number(v.toFixed(5));
 return {status:'observed',series:unique.slice(-120).map(x=>({date:x.date,close:Number(x.close.toFixed(6))})),asOf:new Date(latest.time).toISOString(),bars:n,firstDate:unique[0].date,lastDate:latest.date,period:'Daily historical bars',method:'Unadjusted public bars. SMA20/SMA50, 14-period simple RSI, close-to-close 20-observation log-return annualized volatility (252 non-crypto; 365 BTC). No adjusted dividend/roll treatment, no trade signal.',sma20:round(sma20),sma50:round(sma50),rsi14:round(rsi),volatility20Pct:round(sd*Math.sqrt(asset.id==='btc'?365:252)*100),range20:{high:round(high),low:round(low)},positionToSma20Pct:round((latest.close/sma20-1)*100),dailyChangePct:round((latest.close/close(n-2)-1)*100),trendLabel:sma20>sma50?'SMA20 ABOVE SMA50':sma20<sma50?'SMA20 BELOW SMA50':'AVERAGES EQUAL',source:asset.id==='btc'?'Coinbase Exchange public candles':'Yahoo Finance public chart (unofficial)',sourceIsExecutionData:false};
}
async function indicators(id,{http=getJson,now=Date.now,force=false}={}){
 const asset=ASSETS[id];if(!asset)throw Error('Unknown desk asset');const n=now(),cached=historyCache.get(id);if(!force&&cached&&n-cached.at<240000)return cached.value;
 try{
  let rows;
  if(id==='btc'){
   const data=await http('https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=86400');
   if(!Array.isArray(data))throw Error('Invalid historical candle data');
   rows=data.map(row=>({time:row[0]*1000,low:Number(row[1]),high:Number(row[2]),close:Number(row[4]),volume:Number(row[5])}));
  }else{
   const data=await http('https://query1.finance.yahoo.com/v8/finance/chart/'+asset.quoteSymbol+'?interval=1d&range=6mo');
   const x=data?.chart?.result?.[0],bars=x?.indicators?.quote?.[0];if(!x||!bars)throw Error('Historical series not returned');
   rows=x.timestamp.map((time,i)=>({time:time*1000,low:bars.low[i],high:bars.high[i],close:bars.close[i],volume:bars.volume[i]}));
  }
  const v=summarizeBars(rows,asset);historyCache.set(id,{at:n,value:v});return v;
 }catch(e){return {status:'unavailable',assetId:id,error:String(e.message).slice(0,140),asOf:null,warning:'No indicator values inferred or fabricated.'};}
}
function strip(s){return String(s||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]*>/g,'').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(Number(n))).trim().slice(0,350);}
function parseRss(xml,now=Date.now()){
 if(typeof xml!=='string'||xml.length>1300000)throw Error('Invalid RSS response');const items=[];for(const raw of xml.match(/<item\b[^>]*>[\s\S]*?<\/item>/gi)||[]){
  const part=t=>{const m=raw.match(new RegExp('<'+t+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+t+'>','i'));return m?strip(m[1]):'';};
  const title=part('title'),link=part('link'),publisher=part('source'),date=Date.parse(part('pubDate'));
  if(!title||!/^https:\/\//.test(link)||!Number.isFinite(date)||date>now+86400000)continue;
  let host;try{host=new URL(link).hostname;}catch{continue;}if(!/^(news\.google\.com|www\.google\.com)$/i.test(host))continue;
  items.push({title,link,publisher:publisher||'Publisher unverified',publishedAt:new Date(date).toISOString(),aggregator:'Google News RSS',verifiedArticle:false});if(items.length>=10)break;
 }return items;
}
async function news(id,{fetchFn=fetch,now=Date.now,force=false}={}){
 const asset=ASSETS[id];if(!asset)throw Error('Unknown desk asset');const n=now(),cached=newsCache.get(id);if(!force&&cached&&n-cached.at<600000)return cached.value;
 const endpoint='https://news.google.com/rss/search?q='+encodeURIComponent(asset.news+' when:7d')+'&hl=en-US&gl=US&ceid=US:en';
 try{const r=await fetchFn(endpoint,{signal:AbortSignal.timeout(8500),headers:{Accept:'application/rss+xml, application/xml, text/xml','User-Agent':'LunaDeskResearch/1.8'}});if(!r.ok)throw Error('News aggregator HTTP '+r.status);const body=await r.text();const items=parseRss(body,n);const value={status:items.length?'observed':'empty',assetId:id,items,fetchedAt:new Date(n).toISOString(),source:'Google News RSS search — publisher and claims not independently verified',method:'search headlines only',warning:'News is not necessarily complete, corroborated or real-time.'};newsCache.set(id,{at:n,value});return value;}
 catch(e){return {status:'unavailable',assetId:id,items:[],fetchedAt:new Date(n).toISOString(),error:String(e.message).slice(0,120),source:'Google News RSS',warning:'No fabricated headlines or cached results substituted.'};}
}
function allAssets(){return Object.values(ASSETS).map(x=>({...x,sourceLinks:x.sourceLinks.map(([label,url])=>({label,url}))}));}
module.exports={ASSETS,quote,news,indicators,summarizeBars,parseRss,allAssets,yQuote,cQuote};
