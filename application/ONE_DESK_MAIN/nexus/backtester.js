// backtester.js — historical validation of the signal engine.
//
// Runs the SAME evaluate() the live terminal uses, bar-by-bar over real
// Binance history, with backtestMode=true:
//   - Testable ingredients: price structure (entry area, stop-hunt traps),
//     crowd funding fees (full multi-year history via free API), momentum fade.
//   - NOT testable (no free history): open-interest flow, buy/sell urgency,
//     retail positioning, futures premium, liquidations. Weights renormalize
//     over what IS testable, and results are labeled accordingly.
//
// Conventions (conservative, same as the live tracker):
//   - Fill at NEXT 15m bar open with 2bps adverse slippage.
//   - If a bar touches both stop and target, it counts as a LOSS.
//   - A win = first target (1.5R) touched before the stop. Fees included.
//   - 48h without resolution or sample end closes the position at market.
//   - Circuit breaker simulated: 3 consecutive losses pauses signals 12h.

const engine = require('./signalEngine');

const SPOT = 'https://api.binance.com';
const FAPI = 'https://fapi.binance.com';
const DEFAULT_SYMBOL = 'BTCUSDT';

const IV_MS = { '15m': 900000, '1h': 3600000, '4h': 14400000, '1d': 86400000 };

async function defaultFetchKlines(interval, startMs, endMs, symbol = DEFAULT_SYMBOL) {
  const out = [];
  let cursor = startMs;
  let guard = 400;
  while (cursor < endMs && guard-- > 0) {
    const url = `${SPOT}/api/v3/klines?symbol=${symbol}&interval=${interval}&startTime=${cursor}&endTime=${endMs}&limit=1000`;
    const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(`klines ${interval} HTTP ${r.status}`);
    const arr = await r.json();
    if (!arr.length) break;
    for (const k of arr) {
      out.push({ time: Math.floor(k[0] / 1000), timeMs: k[0], open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] });
    }
    cursor = arr[arr.length - 1][6] + 1;
    if (arr.length < 1000) break;
  }
  return out;
}

async function defaultFetchFunding(startMs, endMs, symbol = DEFAULT_SYMBOL) {
  const out = [];
  let cursor = startMs;
  let guard = 40;
  while (cursor < endMs && guard-- > 0) {
    const url = `${FAPI}/fapi/v1/fundingRate?symbol=${symbol}&startTime=${cursor}&endTime=${endMs}&limit=1000`;
    const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
    if (!r.ok) throw new Error(`funding HTTP ${r.status}`);
    const arr = await r.json();
    if (!arr.length) break;
    for (const f of arr) out.push({ timeMs: f.fundingTime, rate: +f.fundingRate });
    cursor = arr[arr.length - 1].fundingTime + 1;
    if (arr.length < 1000) break;
  }
  return out;
}

function wilsonCI(wins, n) {
  if (!n) return null;
  const z = 1.96, p = wins / n;
  const denom = 1 + z * z / n;
  const center = (p + z * z / (2 * n)) / denom;
  const margin = z * Math.sqrt((p * (1 - p) / n) + (z * z / (4 * n * n))) / denom;
  return { low: Math.max(0, (center - margin) * 100), high: Math.min(100, (center + margin) * 100) };
}

function bucketTable(trades, keyFn) {
  const map = {};
  for (const t of trades) {
    const k = keyFn(t);
    if (!map[k]) map[k] = { key: k, n: 0, wins: 0, cumR: 0 };
    map[k].n++;
    if (t.outcome === 'WIN') map[k].wins++;
    map[k].cumR += t.r;
  }
  return Object.values(map)
    .map(b => ({ ...b, wr: b.n ? b.wins / b.n * 100 : 0 }))
    .sort((a, b) => b.cumR - a.cumR);
}

function plainVerdict(stats, rangeLabel) {
  const n = stats.resolvedCount;
  const total = stats.cumR.toFixed(2);
  return [`${n} simulated round trips over ${rangeLabel}, totaling ${total}R after modeled fees and slippage.`,
    'This replay is exploratory. Trade outcomes can be dependent and data coverage differs from the live engine.'];
}

async function runBacktest(opts) {
  const {
    startMs, endMs,
    symbol = DEFAULT_SYMBOL,
    assetKey = 'BTC',
    assetName = 'Bitcoin',
    onProgress = () => {},
    fetchKlines: fkIn = defaultFetchKlines,
    fetchFunding: ffIn = defaultFetchFunding
  } = opts;
  const fetchKlines = (iv, s, e) => fkIn(iv, s, e, symbol);
  const fetchFunding = (s, e) => ffIn(s, e, symbol);

  const PAD = { k1d: 330 * 864e5, k4h: 80 * 864e5, k1h: 25 * 864e5, k15m: 6 * 864e5 };

  onProgress({ phase: 'fetching', message: 'Loading daily history (trend context)…' });
  const k1d = await fetchKlines('1d', startMs - PAD.k1d, endMs);
  onProgress({ phase: 'fetching', message: 'Loading 4-hour history…' });
  const k4h = await fetchKlines('4h', startMs - PAD.k4h, endMs);
  onProgress({ phase: 'fetching', message: 'Loading hourly history…' });
  const k1h = await fetchKlines('1h', startMs - PAD.k1h, endMs);
  onProgress({ phase: 'fetching', message: 'Loading 15-minute history (this is the big one)…' });
  const k15 = (await fetchKlines('15m', startMs - PAD.k15m, endMs))
    .filter(bar => bar.timeMs + IV_MS['15m'] <= endMs);
  if (k15.some((bar, i) => i > 0 && bar.timeMs - k15[i - 1].timeMs !== IV_MS['15m'])) {
    throw new Error('Missing or duplicate 15-minute bars');
  }
  onProgress({ phase: 'fetching', message: 'Loading a year of funding-fee history…' });
  const funding = await fetchFunding(startMs - 370 * 864e5, endMs);

  if (k15.length < 500) throw new Error(`Not enough 15m data (${k15.length} bars).`);
  if (k1d.length < 220) throw new Error(`Not enough daily data for trend context (${k1d.length} bars).`);

  // Indices
  let i1h = 0, i4h = 0, i1d = 0, fPtr = -1;
  const trades = [];
  let open = null;
  let breakerSkipUntilBar = -1;
  let consecLosses = 0;
  const equityR = [];
  let cumR = 0;
  let dollar = 10000; // illustrative: 1% risk per signal, compounding
  const dollarCurve = [];

  const startIdx = k15.findIndex(b => b.timeMs >= startMs);
  if (startIdx < 0) throw new Error('No complete bars in sample');
  const total = k15.length - startIdx;
  let evals = 0, emitted = 0;

  for (let i = Math.max(startIdx, 0); i < k15.length; i++) {
    const bar = k15[i];
    const barClose = bar.timeMs + IV_MS['15m'] - 1;

    while (i1h + 1 < k1h.length && k1h[i1h + 1].timeMs + IV_MS['1h'] <= barClose) i1h++;
    while (i4h + 1 < k4h.length && k4h[i4h + 1].timeMs + IV_MS['4h'] <= barClose) i4h++;
    while (i1d + 1 < k1d.length && k1d[i1d + 1].timeMs + IV_MS['1d'] <= barClose) i1d++;
    while (fPtr + 1 < funding.length && funding[fPtr + 1].timeMs <= barClose) fPtr++;

    // ---- Manage open trade first ----
    if (open) {
      open.holdBars++;
      const dir = open.dir === 'long' ? 1 : -1;
      const slTouched = open.dir === 'long' ? bar.low <= open.stop : bar.high >= open.stop;
      const tpTouched = open.dir === 'long' ? bar.high >= open.tp1 : bar.low <= open.tp1;
      const last = i === k15.length - 1;
      if (slTouched || tpTouched || open.holdBars >= 192 || last) {
        // Stops gap through to the open. Targets get no favorable gap credit.
        const stopFill = dir === 1 ? Math.min(bar.open, open.stop) : Math.max(bar.open, open.stop);
        const trigger = slTouched ? 'STOP' : tpTouched ? 'TARGET' : last ? 'END' : 'TIME';
        const rawExit = slTouched ? stopFill : tpTouched ? open.tp1 : bar.close;
        const exit = rawExit * (1 - dir * 0.0002);
        const r = (dir * (exit - open.entry) - 0.0005 * (open.entry + exit)) / open.stopDist;
        const outcome = r > 0 ? 'WIN' : 'LOSS';
        trades.push({ ...open, trigger, outcome, r, exit, exitTime: bar.timeMs });
        cumR += r;
        dollar = Math.max(0, dollar * (1 + 0.01 * r));
        equityR.push({ t: bar.timeMs, r: cumR });
        dollarCurve.push({ t: bar.timeMs, v: dollar });
        consecLosses = r <= 0 ? consecLosses + 1 : 0;
        if (consecLosses >= 3) breakerSkipUntilBar = i + 48;
        open = null;
      }
    }

    // ---- Evaluate for new signal ----
    if (!open && i > breakerSkipUntilBar && i + 1 < k15.length && dollar > 0) {
      const data = {
        k15m: k15.slice(Math.max(0, i - 399), i + 1),
        k1h: k1h.slice(Math.max(0, i1h - 399), i1h + 1),
        k4h: k4h.slice(Math.max(0, i4h - 399), i4h + 1),
        k1d: k1d.slice(Math.max(0, i1d - 399), i1d + 1),
        fundingHist: fPtr >= 0 ? funding.slice(Math.max(0, fPtr - 1094), fPtr + 1) : [],
        deriv: { funding: fPtr >= 0 ? funding[fPtr].rate : null, markPrice: null, indexPrice: null, longShort: null },
        oiHist5m: null, lsHist: null, takerHist: null, liqBuckets: null, liqStatus: 'offline'
      };
      let ev;
      ev = engine.evaluate(data, { backtestMode: true, symbol, assetKey, assetName });
      evals++;
      if (ev?.signal) {
        emitted++;
        const next = k15[i + 1];
        const slip = 0.0002;
        const fill = ev.signal.dir === 'long' ? next.open * (1 + slip) : next.open * (1 - slip);
        const stopDist = Math.abs(ev.signal.entry - ev.signal.stopLoss);
        const stop = ev.signal.dir === 'long' ? fill - stopDist : fill + stopDist;
        const tp1 = ev.signal.dir === 'long' ? fill + stopDist * 1.5 : fill - stopDist * 1.5;
        if (!Number.isFinite(stopDist) || stopDist <= 0 || stop <= 0 || tp1 <= 0) {
          throw new Error('Invalid simulated trade geometry');
        }
        open = {
          dir: ev.signal.dir,
          tier: ev.signal.tier,
          mode: ev.signal.regimeMode,
          session: ev.signal.session,
          month: new Date(bar.timeMs).toISOString().slice(0, 7),
          entry: fill, stop, tp1, stopDist,
          entryTime: next.timeMs,
          holdBars: 0
        };
      }
    }

    if ((i - startIdx) % 500 === 0) {
      onProgress({ phase: 'simulating', current: i - startIdx, total });
    }
  }

  onProgress({ phase: 'analyzing', message: 'Scoring the results…' });

  const resolvedTrades = trades;
  const wins = resolvedTrades.filter(t => t.outcome === 'WIN').length;
  const losses = resolvedTrades.filter(t => t.outcome === 'LOSS').length;
  const n = resolvedTrades.length;
  const stats = {
    emitted,
    tradesTaken: trades.length,
    resolvedCount: n,
    expiredCount: trades.length - n,
    wins, losses,
    winRate: n ? wins / n * 100 : null,
    winRateCI: n ? wilsonCI(wins, n) : null,
    breakEvenWR: null,
    cumR,
    avgR: n ? cumR / n : null,
    avgHoldH: n ? resolvedTrades.reduce((a, t) => a + t.holdBars, 0) / n * 0.25 : null,
    finalDollar: dollar,
    dollarReturnPct: (dollar - 10000) / 100
  };

  const rangeLabel = `${new Date(startMs).toISOString().slice(0, 10)} → ${new Date(endMs).toISOString().slice(0, 10)}`;

  return {
    range: { startMs, endMs, label: rangeLabel },
    stats,
    verdict: plainVerdict(stats, rangeLabel),
    byTier: bucketTable(resolvedTrades, t => t.tier),
    byDir: bucketTable(resolvedTrades, t => t.dir),
    byMode: bucketTable(resolvedTrades, t => t.mode === 'MOMENTUM' ? 'Trend mode' : 'Range mode'),
    bySession: bucketTable(resolvedTrades, t => t.session),
    byMonth: bucketTable(resolvedTrades, t => t.month).sort((a, b) => a.key.localeCompare(b.key)),
    equityR,
    dollarCurve,
    recentTrades: trades.slice(-30).reverse(),
    caveats: [
      'Only the historically-testable ingredients ran here: entry areas, stop-hunt traps, crowd funding fees, and momentum fade. The live engine ALSO uses five live-only gauges (money flow, buy/sell urgency, retail positioning, futures premium, forced liquidations) that could make live results better or worse than this.',
      'Ingredient weights were re-balanced over what was testable, so conviction scores here are comparable to — but not identical to — live scores.',
      'A win is a closed trade with positive net return. Same-bar stop and target touches use the stop.',
      'When one bar touched both the stop and the target, it counted as a LOSS (the cautious assumption).',
      'Realistic costs included: 0.05% fee per side plus 2 bps slippage on each side. Funding cashflows and impact are excluded.',
      'The 12-hour cooling-off rule after 3 straight losses was simulated, same as live.',
      'Historical results are exploratory and depend on input coverage and fill assumptions.'
    ]
  };
}

module.exports = { runBacktest, defaultFetchKlines, defaultFetchFunding };
