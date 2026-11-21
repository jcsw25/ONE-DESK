'use strict';
const google=query=>'https://news.google.com/rss/search?q='+encodeURIComponent(query)+'&hl=en-AU&gl=AU&ceid=AU:en';
function defaults(){
 const jobs=[],add=(id,kind,asset,url,intervalSeconds,maxAgeSeconds)=>jobs.push({id,kind,asset,url,intervalSeconds,maxAgeSeconds,enabled:true});
 for(const symbol of ['NVDA','TSLA','SPY','QQQ','GLD','UUP','EWA']){
  add('quote-'+symbol,'yahoo_quote',symbol,`https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?range=1d&interval=1m`,60,120);
  add('history-'+symbol,'yahoo_history',symbol,`https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?range=6mo&interval=1d`,3600,432000);
 }
 for(const symbol of ['BTC-USD','ETH-USD','SOL-USD','DOGE-USD']){
  add('quote-'+symbol,'crypto_quote',symbol,`https://api.exchange.coinbase.com/products/${symbol}/ticker`,60,120);
  add('candles-'+symbol,'candles',symbol,`https://api.exchange.coinbase.com/products/${symbol}/candles?granularity=86400`,3600,172800);
  add('history-'+symbol,'yahoo_history',symbol,`https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?range=6mo&interval=1d`,3600,432000);
 }
 for(const symbol of ['XAU','XAG'])add('metal-'+symbol,'metal',symbol,'https://api.gold-api.com/price/'+symbol,300,900);
 for(const [id,meta] of Object.entries(require('./knowledgeHub').series))add('macro-'+id,'macro',id,'https://fred.stlouisfed.org/graph/fredgraph.csv?id='+id,3600,meta.maxAgeDays*86400);
 for(const [id,url] of Object.entries(require('./knowledgeHub').feeds||{fed:'https://www.federalreserve.gov/feeds/press_all.xml',rba:'https://www.rba.gov.au/rss/rss-cb-smp.xml'}))add('news-'+id,'rss',id,url,3600,604800);
 for(const [id,url] of [['coindesk','https://www.coindesk.com/arc/outboundfeeds/rss/'],['cnbc','https://www.cnbc.com/id/100003114/device/rss/rss.html'],['techcrunch','https://techcrunch.com/feed/']])add('news-'+id,'rss','MARKET',url,3600,172800);
 for(const spec of require('./newsAgents').specifications)add('news-'+spec.name.toLowerCase(),'rss','MARKET',google(spec.query),3600,172800);
 for(const symbol of ['TSLA','NVDA','Bitcoin','Ethereum','Solana'])add('news-'+symbol,'rss',symbol,google(symbol+' when:1d'),3600,172800);
 add('filings-TSLA','filings','TSLA','https://data.sec.gov/submissions/CIK0001318605.json',86400,172800);
 add('facts-TSLA','facts','TSLA','https://data.sec.gov/api/xbrl/companyfacts/CIK0001318605.json',86400,172800);
 for(const [id,url] of [['duration','https://www.finra.org/investors/insights/bonds-interest-rate-changes-duration'],['model-risk','https://www.federalreserve.gov/frrs/guidance/supervisory-guidance-on-model-risk-management.htm'],['model-error','https://www.sec.gov/newsroom/press-releases/2011-189-sec-charges-quant-manager-fraud']])add('document-'+id,'document','REFERENCE',url,86400,31536000);
 return {version:1,followFilingDocuments:true,enabled:true,minRequestGapMs:500,briefsEnabled:true,briefIntervalSeconds:1800,jobs};
}
const hosts=new Set(['query1.finance.yahoo.com','api.exchange.coinbase.com','api.gold-api.com','fred.stlouisfed.org','www.federalreserve.gov','www.rba.gov.au','www.coindesk.com','www.cnbc.com','techcrunch.com','news.google.com','data.sec.gov','www.sec.gov','www.finra.org','www.ecb.europa.eu','www.imf.org','www.worldbank.org']);
function validate(config){
 if(config.version!==1||typeof config.enabled!=='boolean'||typeof config.briefsEnabled!=='boolean'||!Number.isInteger(config.minRequestGapMs)||config.minRequestGapMs<250||config.minRequestGapMs>10000||!Number.isInteger(config.briefIntervalSeconds)||config.briefIntervalSeconds<300||config.briefIntervalSeconds>86400||!Array.isArray(config.jobs)||config.jobs.length>100)throw Error('Invalid pipeline configuration');
 if(config.followFilingDocuments!==undefined&&typeof config.followFilingDocuments!=='boolean')throw Error('Invalid filing-document policy');
 if(config.briefModel!==undefined&&!/^[A-Za-z0-9_.:-]{1,80}$/.test(config.briefModel))throw Error('Invalid local brief model');
 const seen=new Set();for(const j of config.jobs){const u=new URL(j.url);if(!/^[A-Za-z0-9_-]{1,70}$/.test(j.id)||seen.has(j.id)||!['yahoo_quote','yahoo_history','crypto_quote','candles','metal','macro','rss','filings','facts','document'].includes(j.kind)||typeof j.enabled!=='boolean'||typeof j.asset!=='string'||j.asset.length>60||!Number.isInteger(j.intervalSeconds)||j.intervalSeconds<60||j.intervalSeconds>604800||!Number.isInteger(j.maxAgeSeconds)||j.maxAgeSeconds<30||j.maxAgeSeconds>31536000||u.protocol!=='https:'||!hosts.has(u.hostname)||u.username||u.password||u.port||[...u.searchParams.keys()].some(k=>/key|token|secret|password/i.test(k)))throw Error('Invalid source '+j.id);seen.add(j.id);}
 return config;
}
module.exports={defaults,validate,hosts};
