'use strict';
/** Unsigned, read-only venue metadata; no connection to wallets or exchange order API. */
const VENUES=Object.freeze([
 {id:'hyperliquid',name:'Hyperliquid / HyperCore',classification:'Decentralised order-book perpetuals venue',apiStatus:'Official /info REST, WebSocket and separate signed /exchange API documented',access:'API wallets/agent wallets can be authorised by an account, but a future signer must be outside AI runtime and explicitly approved.',markets:'Native BTC perpetual; HIP-3 builder markets can include synthetic equity/index/commodity perps. Actual listings and symbols must be queried and independently checked.',risk:'Perpetuals are derivative exposures, not actual stocks or an index; funding, liquidation, oracle, market-hours, API-wallet and jurisdiction risks.',fit:'Provisional best *technical* sandbox/testnet route for BTC perpetuals only. No live trading recommended; multi-asset availability is conditional.',read:['https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/info-endpoint/perpetuals','https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/nonces-and-api-wallets','https://hyperliquid.gitbook.io/hyperliquid-docs/hyperliquid-improvement-proposals-hips/hip-3-builder-deployed-perpetuals','https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/exchange-endpoint']},
 {id:'metamask',name:'MetaMask Connect + protocol-specific DEX',classification:'Wallet connectivity and transaction signing, NOT an exchange',apiStatus:'EVM wallet connection with MetaMask Connect; actual account state, market data and execution depend on the DEX protocol',access:'Browser wallet commonly requires interactive approval. Unattended trading is a separate isolated-signing/security architecture, NOT the wallet UI alone.',markets:'No general guarantee of S&P, gold, oil or NVDA exposure. Check DEX contract, collateral, oracle, chain and actual product rights.',risk:'Smart-contract approvals, compromised keys, malicious tokens, bridge loss, MEV, oracle disputes and liquidation risk.',fit:'Less suitable as first institutional trading API. Use only after choosing one auditable protocol and a dedicated signer design.',read:['https://docs.metamask.io/metamask-connect/','https://docs.metamask.io/wallet/','https://eips.ethereum.org/EIPS/eip-1193']},
 {id:'regulated',name:'Interactive Brokers API / regulated broker',classification:'Brokerage access to actual listed stocks, ETFs and exchange-traded futures',apiStatus:'IBKR Web API, TWS API and IB Gateway with market data and order management (account permissions apply)',access:'Account eligibility, TWS/IB Gateway auth sessions, trading permissions, rate limits and market-data entitlements must be qualified per account.',markets:'NVDA shares, S&P ETFs or futures, gold ETFs/futures and WTI futures subject to access and contract permissions. BTC exposure differs by product/region.',risk:'API operation, market hours, margin, expiry, market-data fees, regulation and order reconciliation.',fit:'Best instrument-aligned candidate for a real five-asset traditional-multi-asset system; integration is more complex and is not activated here.',read:['https://www.interactivebrokers.com.au/en/trading/ib-api.php','https://www.interactivebrokers.com/docs/']}
]);
const docs=Object.freeze({info:'https://api.hyperliquid.xyz/info',testnetInfo:'https://api.hyperliquid-testnet.xyz/info',ws:'wss://api.hyperliquid.xyz/ws',testnetWs:'wss://api.hyperliquid-testnet.xyz/ws',exchangeDocumented:'https://api.hyperliquid.xyz/exchange',exchangeImplemented:false});
const relevant=Object.freeze({BTC:'btc',SPX:'sp500',SP500:'sp500',US500:'sp500',SPX500:'sp500',NVDA:'nvda',GOLD:'gold',XAU:'gold',WTI:'oil',USOIL:'oil',CL:'oil'});
function asNumber(s){const n=Number(s);return Number.isFinite(n)&&n>=0?n:null;}
async function inspect({fetchFn=fetch,environment='mainnet'}={}){
 if(!['mainnet','testnet'].includes(environment))throw Error('Unknown network');const url=environment==='testnet'?docs.testnetInfo:docs.info;
 async function info(type){const response=await fetchFn(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type}),signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('Hyperliquid public info HTTP '+response.status);return response.json();}
 const out={environment,observedAt:new Date().toISOString(),source:url,credentialsUsed:false,ordersPlaced:0,trading:'OFF',status:'unavailable',markets:[],method:'Unsigned public POST /info (perpDexs + allPerpMetas)',warnings:['A matching ticker is not proof of economic or legal equivalence to the referenced stock, index, metal or oil future.','Public metadata does not prove that a user can legally trade the instrument, or that the market is liquid and operational.']};
 try{
  const [dexNames,pairs]=await Promise.all([info('perpDexs'),info('allPerpMetas')]);
  if(!Array.isArray(dexNames)||!Array.isArray(pairs))throw Error('Public perpetual metadata schema not supported');
  const maximum=Math.min(60,pairs.length);out.dexCountReported=dexNames.length;out.dexCountInspected=maximum;out.completeDexCoverage=pairs.length<=60;
  for(let d=0;d<maximum;d++){
   const data=pairs[d];if(!Array.isArray(data)||!Array.isArray(data[0]?.universe))continue;
   const dexName=d===0?'Native HyperCore':String(dexNames[d]?.fullName||dexNames[d]?.name||'Builder-deployed DEX').slice(0,80);
   for(const [i,meta] of data[0].universe.entries()){
    const full=String(meta.name||'');const short=full.split(':').at(-1).toUpperCase();const assetId=relevant[short];if(!assetId)continue;
    const ctx=Array.isArray(data[1])?data[1][i]||{}:{};
    out.markets.push({assetId,name:full.slice(0,70),dex:dexName,product:'PERPETUAL / synthetic derivative',markPrice:asNumber(ctx.markPx),oraclePrice:asNumber(ctx.oraclePx),openInterest:asNumber(ctx.openInterest),funding:asNumber(ctx.funding),dailyNotionalVolume:asNumber(ctx.dayNtlVlm),maxLeverage:asNumber(meta.maxLeverage),delisted:meta.isDelisted===true,referenceOnly:true});
   }
  }
  out.status='observed';out.message=out.markets.length?'Candidate ticker matches observed; inspect venue contract specifications, liquidity and actual tradability separately.':'Public markets retrieved but no ticker matches in the supported 5-asset watchlist. This does not establish an absent economic proxy.';
  if(!out.completeDexCoverage)out.warnings.push('Public DEX list truncated at 60 records; results are incomplete.');
 }catch(error){out.error=String(error.message).slice(0,160);}
 return out;
}
module.exports={VENUES,docs,inspect,relevant};
