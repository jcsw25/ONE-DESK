'use strict';
const {analyse} = require('./meetingAgenda');
const instruments = [
  ['NVDA','Stock','NVIDIA'],['TSLA','Stock','Tesla'],['SPY','ETF','US large-cap equities'],
  ['QQQ','ETF','Nasdaq 100'],['GLD','Metal ETF','Gold exposure'],['UUP','Currency ETF','US dollar exposure'],['EWA','Country ETF','Australian equities']
];
function fromCloses(symbol, assetClass, name, closes, observedAt, source) {
  if(closes.length<50 || !closes.every(value=>Number.isFinite(value)&&value>0)) throw Error('Insufficient valid daily closes');
  const last=closes.at(-1),average=closes.slice(-50).reduce((sum,value)=>sum+value,0)/50;
  const momentum=(last/closes.at(-21)-1)*100;
  const returns=closes.slice(-20).map((value,index)=>Math.log(value/closes[closes.length-21+index]));
  const rms=Math.sqrt(returns.reduce((sum,value)=>sum+value*value,0)/20)*100;
  const stance=last>average&&momentum>0?'LONG WATCHLIST':last<average&&momentum<0?'SHORT WATCHLIST':'HOLD / MIXED';
  return {symbol,assetClass,name,last,average,momentum,rms,stance,observedAt,source,
    reason:'Completed daily close '+last.toFixed(2)+' versus 50-session average '+average.toFixed(2)+'; 20-session return '+momentum.toFixed(2)+'%.',
    invalidation:'Reassess if the daily close crosses '+average.toFixed(2)+' or 20-session momentum changes sign.',
    missing:'Valuation, borrowing, market depth and portfolio constraints are unverified.',allocationPct:0};
}
async function stocks() {
  return Promise.all(instruments.map(async ([symbol,assetClass,name])=>{
    const source='https://query1.finance.yahoo.com/v8/finance/chart/'+symbol+'?range=6mo&interval=1d';
    try {
      const response=await require('./dataPipeline').cachedRequest(source,{signal:AbortSignal.timeout(7000)});
      if(!response.ok)throw Error('Market feed unavailable');
      const body=await response.json();const data=body.chart?.result?.[0];
      if(!data?.timestamp)throw Error('Missing prices');
      const close=data.indicators.adjclose?.[0]?.adjclose||data.indicators.quote[0].close;
      const today=new Date().toISOString().slice(0,10);
      const samples=data.timestamp.map((time,i)=>({time,value:close[i]})).filter(row=>new Date(row.time*1000).toISOString().slice(0,10)<today && Number.isFinite(row.value)&&row.value>0);
      const observedAt=samples.at(-1)?.time*1000;
      if(!observedAt||Date.now()-observedAt>5*86400000)throw Error('Daily prices stale');
      return fromCloses(symbol,assetClass,name,samples.map(row=>row.value),observedAt,source);
    } catch {return {symbol,assetClass,name,stance:'DEFER / DATA GAP',reason:'Usable completed daily prices are unavailable.',missing:'Price history and execution evidence required.',allocationPct:0,source};}
  }));
}
async function crypto(getDesk) {
  return Promise.all(['BTC-USD','ETH-USD','SOL-USD','DOGE-USD'].map(async symbol=>{
    const source='https://api.exchange.coinbase.com/products/'+symbol+'/candles?granularity=86400';
    try {
      const raw=await getDesk(symbol,true);const result=analyse(symbol,raw);
      return {symbol,assetClass:'Crypto',name:symbol,stance:result.stance,last:result.close,average:result.average,momentum:result.momentum,rms:result.rms,
        reason:'Daily close '+result.close.toFixed(4)+' versus average '+result.average.toFixed(4)+'; 20-day return '+result.momentum.toFixed(2)+'%.',
        invalidation:'Reassess after a close across '+result.average.toFixed(4)+' or a change in momentum sign.',
        missing:'Funding, borrow, depth and portfolio exposure unverified. Quote '+(result.quoteFresh?'fresh.':'stale.'),
        observedAt:Math.floor(Date.now()/86400000)*86400000-86400000,source,allocationPct:0};
    } catch {return {symbol,assetClass:'Crypto',name:symbol,stance:'DEFER / DATA GAP',reason:'Completed daily candles unavailable.',missing:'Fresh contiguous history required.',source,allocationPct:0};}
  }));
}
module.exports={stocks,crypto,fromCloses};
