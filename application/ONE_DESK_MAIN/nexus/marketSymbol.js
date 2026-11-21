'use strict';
const aliases={BTC:'BTC-USD',ETH:'ETH-USD',SOL:'SOL-USD',DOGE:'DOGE-USD','TSLA-USD':'TSLA','NVDA-USD':'NVDA','SPY-USD':'SPY','QQQ-USD':'QQQ'};
function resolve(value){
 if(typeof value!=='string')throw Error('Invalid market symbol: supply only a ticker, e.g. TSLA or SOL-USD');
 const original=value,clean=value.trim().toUpperCase();
 // Recover only an explicit diagnostic suffix, never arbitrary prose or multiple assets.
 const token=clean.replace(/:\s*(?:INVALID MARKET SYMBOL(?: ERROR)?|INVALID SYMBOL(?: ERROR)?)\s*$/,'');
 if(!/^[A-Z0-9.^=-]{1,18}$/.test(token))throw Error('Invalid market symbol argument; use only a ticker such as TSLA or SOL-USD, not an error description. No feed request was made.');
 return {symbol:aliases[token]||token,requestedSymbol:original,normalized:original!==(aliases[token]||token)};
}
module.exports={resolve};
