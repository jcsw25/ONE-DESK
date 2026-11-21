// mockData.js — multi-asset demo data (MOCK=1).
// BTC: bear-market with a fresh bull-trap + crowded funding → live SELL signal.
// ETH: quiet sideways range, unremarkable funding → honest WAIT state.
// Together they demo both faces of the terminal without touching an exchange.

const M15 = 9e5, H1 = 36e5, H4 = 144e5, D1 = 864e5;

const CFG = {
  BTCUSDT: { anchor: 60000, trend: 'down', trap: true, funding: 0.00055, ls: 2.1 },
  ETHUSDT: { anchor: 1750, trend: 'flat', trap: false, funding: 0.00003, ls: 1.35 }
};

function bar(timeMs, o, h, l, c) {
  return { time: Math.floor(timeMs / 1000), timeMs, open: o, high: h, low: l, close: c, volume: 100 + Math.random() * 50 };
}
function wig(i, amp) { return Math.sin(i / 6.3) * amp + Math.sin(i / 17.7) * amp * 0.6; }

function gen1d(now, cfg) {
  const out = [], n = 400;
  for (let i = 0; i < n; i++) {
    const t = now - (n - 1 - i) * D1;
    let p, o;
    if (cfg.trend === 'down') {
      p = cfg.anchor * 2.1 * Math.pow(0.9982, i) + wig(i, cfg.anchor * 0.013);
      o = cfg.anchor * 2.1 * Math.pow(0.9982, i - 1) + wig(i - 1, cfg.anchor * 0.013);
    } else {
      p = cfg.anchor * (1 + Math.sin(i / 31) * 0.05) + wig(i, cfg.anchor * 0.01);
      o = cfg.anchor * (1 + Math.sin((i - 1) / 31) * 0.05) + wig(i - 1, cfg.anchor * 0.01);
    }
    out.push(bar(t, o, Math.max(o, p) * 1.004, Math.min(o, p) * 0.996, p));
  }
  return out;
}

function gen4h(now, cfg) {
  const out = [], n = 400;
  const a = cfg.trend === 'down' ? cfg.anchor - 400 * (cfg.anchor / 60000) * 9 : cfg.anchor;
  for (let i = 0; i < n; i++) {
    const t = now - (n - 1 - i) * H4;
    const drift = cfg.trend === 'down' ? (n - 1 - i) * (cfg.anchor / 60000) * 9 : Math.sin(i / 40) * cfg.anchor * 0.02;
    const c = a + drift + wig(i, cfg.anchor * 0.0043);
    const o = a + (cfg.trend === 'down' ? (n - i) * (cfg.anchor / 60000) * 9 : Math.sin((i - 1) / 40) * cfg.anchor * 0.02) + wig(i - 1, cfg.anchor * 0.0043);
    out.push(bar(t, o, Math.max(o, c) + cfg.anchor * 0.0015, Math.min(o, c) - cfg.anchor * 0.0015, c));
  }
  return out;
}

function gen1h(now, cfg) {
  const out = [], n = 400;
  for (let i = 0; i < n; i++) {
    const t = now - (n - 1 - i) * H1;
    const c = cfg.anchor + Math.sin(i / 7) * cfg.anchor * 0.003;
    const o = cfg.anchor + Math.sin((i - 1) / 7) * cfg.anchor * 0.003;
    out.push(bar(t, o, Math.max(o, c) + cfg.anchor * 0.00217, Math.min(o, c) - cfg.anchor * 0.00217, c));
  }
  return out;
}

function gen15m(now, cfg) {
  const out = [], n = 400;
  const a = cfg.anchor, u = a / 60000; // scale unit
  for (let i = 0; i < n; i++) {
    const t = now - (n - 1 - i) * M15;
    let o = a + wig(i, a * 0.002), c = a + wig(i + 1, a * 0.002);
    let h = Math.max(o, c) + a * 0.00117, l = Math.min(o, c) - a * 0.00117;
    if (cfg.trap) {
      const fromEnd = n - 1 - i;
      if (fromEnd === 10) { h = a + 600 * u; c = a + 180 * u; o = a + 50 * u; }
      if (fromEnd >= 7 && fromEnd <= 13 && fromEnd !== 10) { h = Math.min(h, a + 160 * u); }
      if (fromEnd === 4) { o = a + 250 * u; h = a + 760 * u; l = a + 160 * u; c = a + 300 * u; }
      if (fromEnd <= 3) { o = a + 290 * u; h = a + 340 * u; l = a + 140 * u; c = a + 240 * u; }
    }
    out.push(bar(t, o, h, l, c));
  }
  return out;
}

function fundingHist(now, cfg) {
  const out = [];
  for (let i = 0; i < 1000; i++) {
    out.push({ timeMs: now - (1000 - i) * 8 * H1, rate: 0.00002 + Math.abs(wig(i, 0.00002)) });
  }
  return out;
}

function deriv(now, cfg, price) {
  return {
    funding: cfg.funding,
    markPrice: price + price * 0.00075,
    indexPrice: price,
    nextFundingTime: now + 2.6 * H1,
    oi: cfg.anchor === 60000 ? 82000 : 1450000,
    longShort: cfg.ls
  };
}

function fullState(symbol, now = Date.now()) {
  const cfg = CFG[symbol] || CFG.BTCUSDT;
  const k15m = gen15m(now, cfg);
  const price = k15m[k15m.length - 1].close;
  return { cfg, price, k15m, k1h: gen1h(now, cfg), k4h: gen4h(now, cfg), k1d: gen1d(now, cfg) };
}

async function bootstrap(symbol) {
  const now = Date.now();
  const s = fullState(symbol, now);
  return {
    k15m: s.k15m, k1h: s.k1h, k4h: s.k4h, k1d: s.k1d,
    fundingHist: fundingHist(now, s.cfg),
    oiHist5m: Array.from({ length: 500 }, (_, i) => ({ timeMs: now - (500 - i) * 3e5, oi: (s.cfg.anchor === 60000 ? 82600 : 1460000) - i * 1.2, oiUsd: 0 })),
    lsHist: Array.from({ length: 180 }, (_, i) => ({ timeMs: now - (180 - i) * H4, ratio: 1.2 + Math.abs(wig(i, 0.25)) })),
    takerHist: Array.from({ length: 500 }, (_, i) => ({ timeMs: now - (500 - i) * 3e5, buySellRatio: (s.cfg.trap && i > 492) ? 0.78 : 0.96 + Math.abs(wig(i, 0.1)), buyVol: 0, sellVol: 0 })),
    deriv: deriv(now, s.cfg, s.price),
    errors: {}
  };
}

async function tickRefresh(symbol) {
  const now = Date.now();
  const s = fullState(symbol, now);
  return { k15m: s.k15m, k1h: s.k1h, k4h: s.k4h, k1d: s.k1d, deriv: deriv(now, s.cfg, s.price), errors: {} };
}

// 1m bars for the tracker: BTC drifts down (demo short wins); ETH just wiggles.
async function getKlines1mSince(symbol, startMs, limit = 60) {
  const cfg = CFG[symbol] || CFG.BTCUSDT;
  const out = [];
  const now = Date.now();
  const t0 = Math.floor(startMs / 60000) * 60000 + 60000;
  const base = cfg.anchor + 240 * (cfg.anchor / 60000);
  for (let t = t0, i = 0; t <= now && i < limit; t += 60000, i++) {
    const ageMin = (t - startMs) / 60000;
    const drift = cfg.trap ? -7 * (cfg.anchor / 60000) * ageMin : 0;
    const c = base + drift + wig(ageMin, cfg.anchor * 0.0004);
    const o = base + (cfg.trap ? -7 * (cfg.anchor / 60000) * (ageMin - 1) : 0) + wig(ageMin - 1, cfg.anchor * 0.0004);
    out.push({ timeMs: t, open: o, high: Math.max(o, c) + cfg.anchor * 0.00033, low: Math.min(o, c) - cfg.anchor * 0.00033, close: c });
  }
  return out;
}

async function getDerivativesSnapshot(symbol) {
  const cfg = CFG[symbol] || CFG.BTCUSDT;
  return deriv(Date.now(), cfg, cfg.anchor);
}

async function getKlines(symbol, interval, limit = 300) {
  const s = fullState(symbol, Date.now());
  const map = { '15m': s.k15m, '1h': s.k1h, '4h': s.k4h, '1d': s.k1d };
  return (map[interval] || s.k15m).slice(-limit);
}

module.exports = { bootstrap, tickRefresh, getKlines, getKlines1mSince, getDerivativesSnapshot };
