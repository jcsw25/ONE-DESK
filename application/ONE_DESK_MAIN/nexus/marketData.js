// marketData.js — multi-asset market data (BTC, ETH) with historical seeding.
// All functions take the exchange symbol (e.g. 'BTCUSDT', 'ETHUSDT').

const SPOT = 'https://api.binance.com';
const FAPI = 'https://fapi.binance.com';

async function getJSON(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error(`HTTP ${r.status} — ${url.split('?')[0]}`);
  return r.json();
}

async function getKlines(symbol, interval, limit = 300) {
  const raw = await getJSON(`${SPOT}/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`);
  return raw.map(k => ({
    time: Math.floor(k[0] / 1000), timeMs: k[0],
    open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5]
  }));
}

async function getKlines1mSince(symbol, startMs, limit = 60) {
  const raw = await getJSON(`${SPOT}/api/v3/klines?symbol=${symbol}&interval=1m&startTime=${startMs}&limit=${limit}`);
  return raw.map(k => ({ timeMs: k[0], open: +k[1], high: +k[2], low: +k[3], close: +k[4] }));
}

async function getDerivativesSnapshot(symbol) {
  const [premium, oi, lsRatio] = await Promise.allSettled([
    getJSON(`${FAPI}/fapi/v1/premiumIndex?symbol=${symbol}`),
    getJSON(`${FAPI}/fapi/v1/openInterest?symbol=${symbol}`),
    getJSON(`${FAPI}/futures/data/globalLongShortAccountRatio?symbol=${symbol}&period=5m&limit=1`)
  ]);
  const out = { funding: null, oi: null, longShort: null, markPrice: null, indexPrice: null, nextFundingTime: null };
  if (premium.status === 'fulfilled') {
    out.funding = +premium.value.lastFundingRate;
    out.markPrice = +premium.value.markPrice;
    out.indexPrice = +premium.value.indexPrice;
    out.nextFundingTime = premium.value.nextFundingTime;
  }
  if (oi.status === 'fulfilled') out.oi = +oi.value.openInterest;
  if (lsRatio.status === 'fulfilled' && lsRatio.value.length) out.longShort = +lsRatio.value[0].longShortRatio;
  return out;
}

async function seedFundingHistory(symbol) {
  const raw = await getJSON(`${FAPI}/fapi/v1/fundingRate?symbol=${symbol}&limit=1000`);
  return raw.map(r => ({ timeMs: r.fundingTime, rate: +r.fundingRate }));
}
async function seedOiHistoryFine(symbol) {
  const raw = await getJSON(`${FAPI}/futures/data/openInterestHist?symbol=${symbol}&period=5m&limit=500`);
  return raw.map(r => ({ timeMs: r.timestamp, oi: +r.sumOpenInterest, oiUsd: +r.sumOpenInterestValue }));
}
async function seedLongShortHistory(symbol) {
  const raw = await getJSON(`${FAPI}/futures/data/globalLongShortAccountRatio?symbol=${symbol}&period=4h&limit=180`);
  return raw.map(r => ({ timeMs: r.timestamp, ratio: +r.longShortRatio }));
}
async function seedTakerFlowHistory(symbol) {
  const raw = await getJSON(`${FAPI}/futures/data/takerlongshortRatio?symbol=${symbol}&period=5m&limit=500`);
  return raw.map(r => ({ timeMs: r.timestamp, buySellRatio: +r.buySellRatio, buyVol: +r.buyVol, sellVol: +r.sellVol }));
}

async function bootstrap(symbol) {
  const jobs = {
    k15m: getKlines(symbol, '15m', 400),
    k1h: getKlines(symbol, '1h', 400),
    k4h: getKlines(symbol, '4h', 400),
    k1d: getKlines(symbol, '1d', 400),
    fundingHist: seedFundingHistory(symbol),
    oiHist5m: seedOiHistoryFine(symbol),
    lsHist: seedLongShortHistory(symbol),
    takerHist: seedTakerFlowHistory(symbol),
    deriv: getDerivativesSnapshot(symbol)
  };
  const keys = Object.keys(jobs);
  const results = await Promise.allSettled(Object.values(jobs));
  const out = { errors: {} };
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') out[keys[i]] = r.value;
    else { out[keys[i]] = null; out.errors[keys[i]] = r.reason?.message || 'failed'; }
  });
  return out;
}

async function tickRefresh(symbol) {
  const jobs = {
    k15m: getKlines(symbol, '15m', 400),
    k1h: getKlines(symbol, '1h', 400),
    k4h: getKlines(symbol, '4h', 400),
    k1d: getKlines(symbol, '1d', 400),
    deriv: getDerivativesSnapshot(symbol)
  };
  const keys = Object.keys(jobs);
  const results = await Promise.allSettled(Object.values(jobs));
  const out = { errors: {} };
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') out[keys[i]] = r.value;
    else { out[keys[i]] = null; out.errors[keys[i]] = r.reason?.message || 'failed'; }
  });
  return out;
}

module.exports = { bootstrap, tickRefresh, getKlines, getKlines1mSince, getDerivativesSnapshot };
