'use strict';
(async()=>{
 const url='https://api.exchange.coinbase.com/products/BTC-USD/ticker';
 const r=await fetch(url,{headers:{'User-Agent':'Luna-Desk-ReadOnly-Health/1.0'},signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error('Coinbase Exchange HTTP '+r.status);
 const d=await r.json(),p=Number(d.price),t=Date.parse(d.time);
 if(!Number.isFinite(p)||p<=0||!Number.isFinite(t)||t>Date.now()+5000)throw Error('Response lacked a valid source price and trade timestamp');
 console.log('Public market feed reachable: Coinbase Exchange BTC-USD');
 console.log('Price: '+p+' USD | Exchange timestamp: '+new Date(t).toISOString());
 console.log('WARNING: this is a PUBLIC quote, not an executable price. Exchange and feed availability vary.');
})().catch(e=>{console.error('LIVE PUBLIC DATA UNAVAILABLE: '+e.message);process.exitCode=1;});
