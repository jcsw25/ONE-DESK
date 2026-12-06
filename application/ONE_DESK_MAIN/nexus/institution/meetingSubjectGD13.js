'use strict';
const {createHash}=require('node:crypto');
const listed=require('./listedCompanyGD05');
const directory=require('../public/world/market-directory');
const catalog=require('./globalMarketCatalogV024').create();
const normalize=text=>String(text||'').toLowerCase().replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
const escaped=text=>text.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&');
const paperMarkets=new Map([['COINBASE:BTCUSD','BTC'],['COINBASE:ETHUSD','ETH'],['COINBASE:SOLUSD','SOL'],['COINBASE:DOGEUSD','DOGE'],['NASDAQ:NVDA','NVDA'],['ARCA:SPY','SPY']]);
const canonical=symbol=>symbol.toUpperCase().replace(/^NYSEARCA:/,'ARCA:').replace(/^AMEX:SPY$/,'ARCA:SPY');
const symbolAliases={
 'COINBASE:BTCUSD':['bitcoin','btc','xbt'],'COINBASE:ETHUSD':['ethereum','eth'],'COINBASE:SOLUSD':['sol'],'COINBASE:DOGEUSD':['doge'],
 'COMEX:GC1!':['gold futures','comex gold'],'COMEX:SI1!':['silver futures'],'NYMEX:CL1!':['wti','crude oil futures','west texas intermediate'],
 'OANDA:XAUUSD':['gold','spot gold','xauusd'],'OANDA:XAGUSD':['silver','spot silver','xagusd'],
 'CBOE:VIX':['vix'],'TVC:DJI':['dow jones industrial average','dow jones','djia'],'TVC:SPX':['spx'],'NASDAQ:NDX':['nasdaq 100 index'],
 'ARCA:SPY':['spdr s&p 500 etf trust'],'NASDAQ:QQQ':['invesco qqq'],'CME_MINI:ES1!':['s&p 500 futures'],'CME_MINI:NQ1!':['nasdaq 100 futures'],
 'FX:GBPUSD':['gbp/usd'],'FX:USDJPY':['usd/jpy'],'FX:AUDUSD':['aud/usd'],'FX:EURUSD':['eur/usd'],
 'TVC:US10Y':['10 year treasury yield','us 10 year treasury'],'TVC:US30Y':['30 year treasury yield']
};
const extra=[
 ['Crypto','COINBASE:DOGEUSD','Dogecoin'],['Commodities','OANDA:XAUUSD','Gold spot in US dollars'],['Commodities','OANDA:XAGUSD','Silver spot in US dollars'],
 ['Commodities','NYMEX:NG1!','Natural gas futures'],['Commodities','NYMEX:BZ1!','Brent crude futures'],['Commodities','COMEX:HG1!','Copper futures'],
 ['Crypto','COINBASE:XRPUSD','XRP'],['Crypto','COINBASE:ADAUSD','Cardano'],['Crypto','COINBASE:AVAXUSD','Avalanche'],['Crypto','COINBASE:LTCUSD','Litecoin']
];
const rows=new Map([...directory,...extra].map(([assetClass,key,label])=>[canonical(key),{symbol:canonical(key),label,assetClass}]));
const phrases=[];
for(const row of rows.values()){
 const bare=row.symbol.split(':')[1];
 // A currency alone does not identify a pair. A precious metal alone does not identify a futures contract.
 const labelAliases=['FX:USDJPY','FX:AUDUSD','FX:GBPUSD','COMEX:SI1!'].includes(row.symbol)?[]:[row.label];
 const names=[...labelAliases,...(symbolAliases[row.symbol]||[]),bare];
 if(row.assetClass==='Crypto')names.push(bare.replace(/USD$/,''));
 for(const name of new Set(names.map(normalize).filter(Boolean)))phrases.push({name,row});
}
phrases.sort((a,b)=>b.name.length-a.name.length);
const currencies=new Set('USD AUD CAD CHF EUR GBP JPY NZD CNY CNH HKD SGD SEK NOK DKK MXN ZAR BRL INR KRW PLN TRY'.split(' '));
const nonTickers=new Set('A I AN THE IS IT IN AT TO ON OR OF AND FOR CEO CFO EPS PE PB PNL USA US UK EU GDP GROWTH Q1 Q2 Q3 Q4 FY YTD ETF ETFs IPO FOMC SEC CPI PCE AI FX USD EUR GBP ASX NYSE AMEX NASDAQ LONG SHORT BUY SELL HOLD ETF ETN ADR ATM ITM OTM ROI ROE YOY BULL BEAR MARKET MARKETS STOCK STOCKS CRYPTO PRICE RATE RATES RESEARCH PLEASE COMPARE ANALYSE ANALYZE ASSESS VS VERSUS TVC FCF ESG NFT'.toUpperCase().split(' '));
const cashCode=/\b(?:USD|EUR|CAD|AUD|GBP|JPY|CHF|NZD|SGD|HKD|USDT|USDC|BTC|ETH)\b/i;
function currencyPair(text){
 const pair=text.toUpperCase().replace(/[-/\s]/g,'');
 const a=pair.slice(0,3),b=pair.slice(3);
 if(a!==b&&currencies.has(a)&&currencies.has(b))return {symbol:'FX:'+pair,label:a+' / '+b,assetClass:'FX'};
 return null;
}
function summary(row){return {symbol:row.symbol,label:row.label,assetClass:row.assetClass||null};}
function securitySearch(text,tickers,universe){
 const words=' '+normalize(text)+' ',wanted=new Set(tickers.map(x=>x.toUpperCase()));
 const exact=listed.normalize(text);
 return universe.filter(row=>row.symbol&&row.exchange&&['NASDAQ','NYSE','AMEX','ARCA'].includes(row.exchange)&&(
  wanted.has(row.symbol)||row.name===exact||row.name.length>=4&&words.includes(' '+row.name+' ')
 )).map(row=>({symbol:canonical(row.exchange+':'+row.symbol),label:row.displayName||row.name,assetClass:'Listed security'}));
}
function queryLabel(question){
 return question.replace(/^(?:(?:please\s+)?(?:research|analyse|analyze|assess|review|investigate)\s+|(?:what (?:do you think (?:about|of)|is the outlook for)|how (?:will|would)|should we (?:buy|short|hold|sell))\s+)/i,'').replace(/\s+(?:over the next|for the next|this (?:week|month|year)|perform\b|on (?:a|the) \d+).*/i,'').replace(/[?.!,;:]+$/,'').trim().slice(0,140)||question.slice(0,140);
}
const hash=s=>createHash('sha256').update(s).digest('hex');
async function resolveSubject(input,{list=listed.listedSecurities,operator=listed.operatorReference,search=q=>catalog.search(q)}={}){
 const question=String(input||'').trim().slice(0,900),result={label:queryLabel(question),symbol:null,paperSymbol:null,ambiguity:null,candidates:[],evidence:[],errors:[]};
 if(!question)return result;
 const found=new Map(),add=row=>{if(row&&!found.has(row.symbol))found.set(row.symbol,summary(row));};
 let rest=question;
 const qualified=/\b(NASDAQ|NYSEARCA|NYSE|ARCA|AMEX|ASX|LSE|TSX|TSXV|TSE|HKEX|BSE|NSE|SGX|EURONEXT|XETR|TVC|FX|OANDA|CBOE|CME_MINI|CME|COMEX|NYMEX|ICE|CBOT|COINBASE|BINANCE|KRAKEN|BITSTAMP|BYBIT|OKX)\s*:\s*([A-Z0-9][A-Z0-9._!-]{0,22})\b(!?)/gi;
 rest=rest.replace(qualified,(_,venue,token,bang)=>{const symbol=canonical(venue+':'+token.replace(/[.-]$/,'')+bang);add(rows.get(symbol)||{symbol,label:symbol});return ' ';});
 // Preserve non-USD crypto quotes and foreign venues. BTC/EUR is not an authorization for BTC/USD.
 rest=rest.replace(/\b([A-Za-z]{2,10})\s*([/-])\s*([A-Za-z]{2,6})\b/g,(raw,left,sep,right)=>{
  const fx=currencyPair(left+right);if(fx){add(rows.get(fx.symbol)||fx);return ' ';}
  if(!cashCode.test(right)||!(/^[A-Z0-9]{2,8}$/.test(left)||rows.has('COINBASE:'+left.toUpperCase()+'USD')))return raw;
  const pair=left.toUpperCase()+right.toUpperCase(),known=rows.get('COINBASE:'+pair)||rows.get('OANDA:'+pair);
  add(known||{symbol:left.toUpperCase()+'-'+right.toUpperCase(),label:pair});return ' ';
 });
 rest=rest.replace(/\b([a-z]{6}|[A-Z0-9]{2,10}(?:USDT|USDC|USD))\b/gi,(raw)=>{
  const pair=currencyPair(raw);if(pair){add(rows.get(pair.symbol)||pair);return ' ';}
  if(/^[A-Z0-9]{2,10}(?:USDT|USDC|USD)$/.test(raw.toUpperCase())){
   const upper=raw.toUpperCase(),known=rows.get('COINBASE:'+upper)||rows.get('OANDA:'+upper);
   if(known){add(known);return ' ';}
   if(/USDT$|USDC$/.test(upper)){add({symbol:upper,label:upper});return ' ';}
  }
  return raw;
 });
 let reportedParent=null;
 if(/\b(?:simba\s+telecom|tuas\s+limited)\b/i.test(rest)){
  try{
   reportedParent=await operator(rest);
   if(reportedParent){
    const ref=reportedParent,retrievedAt=new Date().toISOString(),sha256=hash(ref.url+ref.reportedAt+ref.excerpt);
    add({symbol:canonical(ref.exchange+':'+ref.symbol),label:ref.name,assetClass:'Listed parent'});
    result.evidence.push({id:sha256,sha256,kind:'issuer-corporate-profile',provider:ref.provider,url:ref.url,reportedAt:ref.reportedAt,retrievedAt,excerpt:ref.excerpt,verifiedFact:true});
    rest=rest.replace(/\b(?:simba\s+telecom|tuas\s+limited)\b(?:\s*\(\s*TUAS\s*\))?/gi,' ');
   }
  }catch(e){result.errors.push('Issuer disclosure: '+e.message);}
 }
 const aliasSymbols=new Set();
 let remainder=' '+normalize(rest)+' ';
 for(const {name,row} of phrases){
  const re=new RegExp(' '+escaped(name)+'(?= )','g');
  remainder=remainder.replace(re,()=>{add(row);aliasSymbols.add(name);return ' ';});
 }
 const tokenList=[...rest.matchAll(/(?:\$([a-zA-Z][\w.-]{0,10})\b|\b([A-Z][A-Z0-9.-]{0,9})\b)/g)]
   .map(m=>({token:(m[1]||m[2]).replace(/[.-]$/,''),cash:!!m[1]}))
   .filter(({token,cash})=>!aliasSymbols.has(normalize(token))&&!nonTickers.has(token.toUpperCase())&&(cash||token.length>=2));
 const cleanQuery=queryLabel(rest);
 if(!found.size&&/^[a-z]{1,6}$/i.test(cleanQuery)&&!nonTickers.has(cleanQuery.toUpperCase()))tokenList.push({token:cleanQuery,cash:true});
 const unknown=[...new Set(tokenList.map(t=>t.token.toUpperCase()))];
 const comparison=/\b(?:compare|comparison|vs\.?|versus|relative to|instead of|rather than|difference between)\b/i.test(question);
 if(unknown.length||(!found.size&&!reportedParent)||comparison){
  let sec=[];
  try{sec=securitySearch(rest,unknown,await list());sec.forEach(add);}catch(e){result.errors.push('SEC company directory: '+e.message);}
  const unverified=unknown.filter(t=>!sec.some(row=>row.symbol.split(':')[1]===t)&&!found.has('COINBASE:'+t+'USD'));
  const queries=unverified.length?unverified.slice(0,3):!found.size&&cleanQuery.length>1?[cleanQuery]:[];
  for(const query of queries){
   let matched=false;
   try{
    const response=await search(query),needle=listed.normalize(query);
    for(const item of response.items||[]){
     if(item.symbol!==query.toUpperCase()&&listed.normalize(item.name)!==needle)continue;
     add({symbol:canonical(item.exchange+':'+item.symbol),label:item.name,assetClass:item.assetClass});matched=true;
    }
   }catch(e){result.errors.push('Market directory: '+e.message);}
   if(!matched&&unverified.includes(query))add({symbol:query,label:query,assetClass:'Unverified ticker'});
  }
 }
 result.candidates=[...found.values()];
 if(found.size===1){
  const [row]=result.candidates;result.label=row.label;result.symbol=row.symbol;
  const board=paperMarkets.get(row.symbol);
  const derivative=/\b(?:futures?|perpetuals?|options?|puts?|calls?|warrants?|leveraged|inverse|miners?|mining|etns?|etfs?|bonds?|dominance|suppliers?)\b/i.test(question);
  const thematic=/\b(?:industry|sector|competitors|companies|stocks|portfolio|correlation|spread|not buying|exclude|except)\b/i.test(question);
  if(comparison||thematic||derivative&&!(board==='SPY'&&/\betf\b/i.test(question)&&!/\b(?:option|put|call|leveraged|inverse)s?\b/i.test(question)))result.ambiguity='The question covers related instruments or a broader subject.';
  if(board&&!result.ambiguity&&require('./prospectivePaperDeskV62').SUPPORTED.includes(board))result.paperSymbol=board;
 }else if(found.size>1){result.ambiguity='The agenda mentions multiple possible instruments.';}
 return result;
}
module.exports={resolveSubject};
