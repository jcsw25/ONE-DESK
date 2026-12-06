'use strict';
const {localOnly}=require('../hermesGatewayProbe');
const ranges=Object.freeze({'1D':'5m','5D':'30m','1M':'1d','6M':'1d','1Y':'1wk'});
const periods={'1D':'1d','5D':'5d','1M':'1mo','6M':'6mo','1Y':'1y'};
const instruments={'NASDAQ:NDX':'^NDX','TVC:DJI':'^DJI','CBOE:VIX':'^VIX','TVC:DXY':'DX-Y.NYB','FX:GBPUSD':'GBPUSD=X','FX:USDJPY':'JPY=X','FX:AUDUSD':'AUDUSD=X','COINBASE:ETHUSD':'ETH-USD','COINBASE:SOLUSD':'SOL-USD','NYMEX:CL1!':'CL=F','COMEX:SI1!':'SI=F','CME_MINI:NQ1!':'NQ=F','TVC:US30Y':'^TYX','TVC:SPX':'^GSPC','FX:EURUSD':'EURUSD=X','COINBASE:BTCUSD':'BTC-USD','CME_MINI:ES1!':'ES=F','COMEX:GC1!':'GC=F','TVC:US10Y':'^TNX'};
function resolve(input){
 const key=String(input||'').trim().toUpperCase();
 if(instruments[key])return instruments[key];
 if(/^(NASDAQ|NYSE|AMEX|ARCA):[A-Z0-9.-]{1,20}$/.test(key))return key.split(':')[1];
 const foreign=key.match(/^(ASX|LSE|TSX|TSE|HKEX):([A-Z0-9.-]{1,18})$/);
 if(foreign)return foreign[2]+({ASX:'.AX',LSE:'.L',TSX:'.TO',TSE:'.T',HKEX:'.HK'})[foreign[1]];
 if(/^[A-Z0-9^][A-Z0-9.^=-]{0,30}$/.test(key))return key;
 throw Error('Use a Yahoo Finance symbol for this chart, or open its TradingView chart.');
}
async function history(input,range='1M',fetchFn=fetch){
 const symbol=resolve(input);if(!Object.hasOwn(ranges,range))throw Error('Unsupported range');
 const url='https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(symbol)+'?range='+periods[range]+'&interval='+ranges[range];
 const r=await fetchFn(url,{redirect:'error',signal:AbortSignal.timeout(8000)});
 if(!r.ok)throw Error('Provider unavailable (HTTP '+r.status+')');
 const data=(await r.json()).chart?.result?.[0],q=data?.indicators?.quote?.[0];
 if(!q||data.meta?.symbol?.toUpperCase()!==symbol)throw Error('No matching provider series');
 const bars=[];
 for(const [i,t] of (data.timestamp||[]).entries()){
  const values=[q.open?.[i],q.high?.[i],q.low?.[i],q.close?.[i]];
  if(!Number.isFinite(t)||!values.every(Number.isFinite)||values[1]<Math.max(...values)||values[2]>Math.min(...values))continue;
  bars.push({time:t*1000,open:values[0],high:values[1],low:values[2],close:values[3],...(Number.isFinite(q.volume?.[i])&&q.volume[i]>=0?{volume:q.volume[i]}:{})});
 }
 if(!bars.length)throw Error('No observed bars available');
 return {symbol,currency:data.meta.currency,venue:data.meta.exchangeName,interval:ranges[range],bars,source:'Yahoo Finance',retrievedAt:new Date().toISOString()};
}
function attach(app){
 app.get('/api/gd05/history',localOnly,async(req,res)=>{try{res.json(await history(req.query.symbol,req.query.range))}catch(e){res.status(503).json({error:e.message})}});
}
module.exports={attach,history,resolve};
