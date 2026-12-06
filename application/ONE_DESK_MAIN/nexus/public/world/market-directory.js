'use strict';
const oneDeskMarketDirectory = [
    ['Equities','NASDAQ:AAPL','Apple'], ['ETFs','AMEX:SPY','SPDR S&P 500'],
    ['Indices','TVC:SPX','S&P 500'], ['FX','FX:EURUSD','Euro / US dollar'],
    ['Crypto','COINBASE:BTCUSD','Bitcoin / US dollar'], ['Futures','CME_MINI:ES1!','E-mini S&P 500'],
    ['Commodities','COMEX:GC1!','Gold futures'], ['Rates','TVC:US10Y','US 10-year yield'],
    ['Indices','NASDAQ:NDX','Nasdaq 100'],['Indices','TVC:DJI','Dow Jones'],['Indices','CBOE:VIX','Volatility index'],['Indices','TVC:DXY','US dollar index'],
    ['Equities','NASDAQ:MSFT','Microsoft'],['Equities','NASDAQ:NVDA','NVIDIA'],['Equities','NASDAQ:TSLA','Tesla'],['Equities','NASDAQ:NFLX','Netflix'],['Equities','NASDAQ:AMZN','Amazon'],['Equities','NASDAQ:GOOGL','Alphabet'],['Equities','ASX:BHP','BHP Australia'],
    ['ETFs','NASDAQ:QQQ','Nasdaq 100 ETF'],['ETFs','AMEX:IWM','Russell 2000 ETF'],['FX','FX:GBPUSD','British pound'],['FX','FX:USDJPY','Japanese yen'],['FX','FX:AUDUSD','Australian dollar'],
    ['Crypto','COINBASE:ETHUSD','Ether'],['Crypto','COINBASE:SOLUSD','Solana'],['Commodities','NYMEX:CL1!','WTI crude'],['Commodities','COMEX:SI1!','Silver'],['Futures','CME_MINI:NQ1!','E-mini Nasdaq'],['Rates','TVC:US30Y','US 30-year yield']
  ];
if(typeof module!=='undefined'&&module.exports)module.exports=oneDeskMarketDirectory;
if(typeof window!=='undefined')window.OneDeskMarkets=oneDeskMarketDirectory;
