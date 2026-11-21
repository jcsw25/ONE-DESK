// signalEngine.js v2 — Regime-aware BTC signal generation, in plain English.
//
// Changes from v1:
//   - Every component note is written for a human first, numbers in parentheses.
//   - Two new live inputs: real-time liquidations (forced closures) and futures
//     premium (perp mark vs index — a greed/fear gauge).
//   - Composite "lean" is computed EVERY tick, even in no-trade conditions, so
//     the Bot Mind can always say which way it's leaning and why.
//   - backtestMode: components with no free historical data are excluded and
//     family weights renormalize over what IS testable — honestly labeled.

// ============================================================
// Math helpers
// ============================================================
function ema(values, period) {
  if (!values || values.length < period) return [];
  const k = 2 / (period + 1);
  const out = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < period; i++) sum += values[i];
  out[period - 1] = sum / period;
  for (let i = period; i < values.length; i++) out[i] = values[i] * k + out[i - 1] * (1 - k);
  return out;
}

function rsi(values, period = 14) {
  if (!values || values.length < period + 1) return [];
  const out = new Array(values.length).fill(null);
  let gain = 0, loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = values[i] - values[i - 1];
    if (d >= 0) gain += d; else loss -= d;
  }
  gain /= period; loss /= period;
  out[period] = 100 - 100 / (1 + (loss === 0 ? 100 : gain / loss));
  for (let i = period + 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    gain = (gain * (period - 1) + Math.max(d, 0)) / period;
    loss = (loss * (period - 1) + Math.max(-d, 0)) / period;
    out[i] = 100 - 100 / (1 + (loss === 0 ? 100 : gain / loss));
  }
  return out;
}

function percentileRank(arr, value) {
  if (!arr || !arr.length) return null;
  let below = 0;
  for (let i = 0; i < arr.length; i++) if (arr[i] < value) below++;
  return (below / arr.length) * 100;
}

function stdev(arr) {
  if (!arr || arr.length < 2) return 0;
  const m = arr.reduce((a, b) => a + b, 0) / arr.length;
  return Math.sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / (arr.length - 1));
}

function findSwings(klines, lookback = 3) {
  const highs = [], lows = [];
  for (let i = lookback; i < klines.length - lookback; i++) {
    let isHigh = true, isLow = true;
    for (let j = 1; j <= lookback; j++) {
      if (klines[i].high <= klines[i - j].high || klines[i].high <= klines[i + j].high) isHigh = false;
      if (klines[i].low >= klines[i - j].low || klines[i].low >= klines[i + j].low) isLow = false;
    }
    if (isHigh) highs.push({ i, price: klines[i].high, timeMs: klines[i].timeMs });
    if (isLow) lows.push({ i, price: klines[i].low, timeMs: klines[i].timeMs });
  }
  return { highs, lows };
}

function atr(klines, period = 14) {
  if (!klines || klines.length < period + 1) return null;
  const trs = [];
  for (let i = 1; i < klines.length; i++) {
    trs.push(Math.max(
      klines[i].high - klines[i].low,
      Math.abs(klines[i].high - klines[i - 1].close),
      Math.abs(klines[i].low - klines[i - 1].close)
    ));
  }
  return trs.slice(-period).reduce((a, b) => a + b, 0) / period;
}

function fmt(n, d = 0) { return n == null ? '—' : Number(n).toLocaleString(undefined, { maximumFractionDigits: d }); }

// ============================================================
// SESSION (plain names)
// ============================================================
function sessionOf(timeMs) {
  const h = new Date(timeMs).getUTCHours();
  if (h < 8) return 'Asia hours';
  if (h < 13) return 'Europe hours';
  if (h < 21) return 'US hours';
  return 'Off-hours';
}

// ============================================================
// REGIME — "what kind of market is this?"
// ============================================================
function classifyRegime(data, nowMs) {
  const reasons = [];
  const out = { trend: 'NEUTRAL', vol: 'MID', compression: false, mode: 'NO_TRADE', session: sessionOf(nowMs), reasons };

  // Trend: 1D EMA200 slope + price position + EMA50 alignment
  if (data.k1d && data.k1d.length >= 220) {
    const c1d = data.k1d.map(k => k.close);
    const e200 = ema(c1d, 200);
    const e50 = ema(c1d, 50);
    const last = c1d[c1d.length - 1];
    const e200Now = e200[e200.length - 1];
    const e200Then = e200[e200.length - 11];
    const e50Now = e50[e50.length - 1];
    if (e200Now && e200Then) {
      const slope = (e200Now - e200Then) / e200Then;
      const above200 = last > e200Now;
      const above50 = e50Now ? last > e50Now : null;
      const distPct = (last - e200Now) / e200Now * 100;
      out.ema200_1d = e200Now;
      out.trendDistPct = distPct;
      if (above200 && slope > 0.001 && above50 !== false) {
        out.trend = 'BULL';
        reasons.push(`Big picture: UPTREND. Price is ${distPct.toFixed(1)}% above its long-term average (the 200-day line at $${fmt(e200Now)}), and that average is rising.`);
      } else if (!above200 && slope < -0.001 && above50 !== true) {
        out.trend = 'BEAR';
        reasons.push(`Big picture: DOWNTREND. Price is ${Math.abs(distPct).toFixed(1)}% below its long-term average (the 200-day line at $${fmt(e200Now)}), and that average is falling.`);
      } else {
        out.trend = 'NEUTRAL';
        reasons.push(`Big picture: NO CLEAR TREND. Price is ${distPct >= 0 ? 'above' : 'below'} the 200-day line but the signals are mixed — the market hasn't picked a direction.`);
      }
    }
  } else {
    reasons.push(`Not enough daily history yet to judge the big-picture trend — treating it as neutral.`);
  }

  // Volatility: how jumpy is the market vs its own recent history?
  if (data.k1h && data.k1h.length >= 200) {
    const closes = data.k1h.map(k => k.close);
    const rets = [];
    for (let i = 1; i < closes.length; i++) rets.push(Math.log(closes[i] / closes[i - 1]));
    const win = 168;
    const volSeries = [];
    for (let i = win; i < rets.length; i++) volSeries.push(stdev(rets.slice(i - win, i)));
    if (volSeries.length >= 30) {
      const cur = volSeries[volSeries.length - 1];
      const pct = percentileRank(volSeries, cur);
      out.volPercentile = pct;
      if (pct < 25) { out.vol = 'LOW'; reasons.push(`The market is unusually calm right now (quieter than ${(100 - pct).toFixed(0)}% of recent history).`); }
      else if (pct < 70) { out.vol = 'MID'; reasons.push(`Volatility is normal — nothing unusual about the size of the moves.`); }
      else if (pct < 92) { out.vol = 'HIGH'; reasons.push(`The market is jumpier than usual (bigger swings than ${pct.toFixed(0)}% of recent history). Signals need extra confirmation.`); }
      else { out.vol = 'EXTREME'; reasons.push(`The market is WILD right now — swings this big happen less than 8% of the time. I don't trust any setup in these conditions.`); }
    }
  }

  // Compression: is price coiled in a tight range?
  if (data.k4h && data.k4h.length >= 120) {
    const ranges = [];
    for (let i = 20; i < data.k4h.length; i++) {
      const slice = data.k4h.slice(i - 20, i);
      const hi = Math.max(...slice.map(k => k.high));
      const lo = Math.min(...slice.map(k => k.low));
      ranges.push((hi - lo) / lo);
    }
    const cur = ranges[ranges.length - 1];
    const pct = percentileRank(ranges.slice(-90), cur);
    out.compressionPercentile = pct;
    if (pct != null && pct < 30) {
      out.compression = true;
      reasons.push(`Price has squeezed into an unusually tight range — these coils usually resolve with a bigger move, direction unknown until it breaks.`);
    }
  }

  // Mode decision
  if (out.vol === 'EXTREME') {
    out.mode = 'NO_TRADE';
    reasons.push(`My mode: STANDING ASIDE. When the market is this wild, edges stop working and stops get run over. Flat is a position.`);
  } else if (out.trend !== 'NEUTRAL' && !out.compression) {
    out.mode = 'MOMENTUM';
    reasons.push(`My mode: TREND MODE. I'll only look for ${out.trend === 'BULL' ? 'buying opportunities (longs)' : 'selling opportunities (shorts)'} — trading with the current, not against it.`);
  } else {
    out.mode = 'MEAN_REVERT';
    reasons.push(`My mode: RANGE MODE. No trend to ride, so I only care about extremes — when the crowd leans too far one way, I look to fade it.`);
  }

  return out;
}

// ============================================================
// COMPONENTS — each returns { score 0-100, direction, note (plain English) }
// ============================================================

function scorePullback(data, trendDir) {
  const k4h = data.k4h;
  if (!k4h || k4h.length < 60) return { score: 0, note: 'Not enough 4-hour history yet.' };
  const closes = k4h.map(k => k.close);
  const e50 = ema(closes, 50);
  const price = closes[closes.length - 1];
  const e50Now = e50[e50.length - 1];
  if (!e50Now) return { score: 0, note: 'Averages still warming up.' };
  const distPct = (price - e50Now) / e50Now * 100;

  if (trendDir === 'long') {
    if (distPct >= -1.5 && distPct <= 0.5) {
      const score = Math.round(70 + Math.min(25, Math.abs(distPct) * 15));
      return { score, direction: 'long', note: `Price has dipped back to the "value area" of this uptrend — the 4-hour average around $${fmt(e50Now)}. In an uptrend, this is where buyers historically step back in. (${distPct.toFixed(2)}% from the average)` };
    }
    if (distPct > 0.5 && distPct < 3) return { score: 30, direction: 'long', note: `Price is stretched ${distPct.toFixed(1)}% above its 4-hour average — chasing here is buying high. I'd rather wait for a dip toward $${fmt(e50Now)}.` };
    return { score: 5, note: `Price isn't near a good entry area right now (${distPct.toFixed(1)}% from the 4-hour average).` };
  } else {
    if (distPct <= 1.5 && distPct >= -0.5) {
      const score = Math.round(70 + Math.min(25, Math.abs(distPct) * 15));
      return { score, direction: 'short', note: `Price has rallied back up to the "resistance area" of this downtrend — the 4-hour average around $${fmt(e50Now)}. In a downtrend, this is where sellers historically show up. (${distPct.toFixed(2)}% from the average)` };
    }
    if (distPct < -0.5 && distPct > -3) return { score: 30, direction: 'short', note: `Price is stretched ${Math.abs(distPct).toFixed(1)}% below its 4-hour average — shorting here is selling low. I'd rather wait for a bounce toward $${fmt(e50Now)}.` };
    return { score: 5, note: `Price isn't near a good entry area right now (${distPct.toFixed(1)}% from the 4-hour average).` };
  }
}

function scoreSweep(data, dir) {
  const k15 = data.k15m;
  if (!k15 || k15.length < 60) return { score: 0, note: 'Not enough 15-minute history yet.' };
  const swings = findSwings(k15.slice(0, -1), 3);
  const recent = k15.slice(-6);
  const live = k15[k15.length - 1];

  if (dir === 'long') {
    const lows = swings.lows.filter(s => s.i >= k15.length - 60);
    if (!lows.length) return { score: 10, note: 'No obvious support level nearby to watch for a stop-hunt.' };
    const lastLow = lows[lows.length - 1];
    const swept = recent.some(b => b.low < lastLow.price);
    const reclaimed = live.close > lastLow.price;
    if (swept && reclaimed) {
      const wickDepth = (lastLow.price - Math.min(...recent.map(b => b.low))) / lastLow.price * 100;
      return { score: Math.round(75 + Math.min(20, wickDepth * 20)), direction: 'long', note: `Classic stop-hunt just happened: price briefly broke below the recent low at $${fmt(lastLow.price)} — knocking out sellers' stops — then snapped back above it. The traders who sold that break are now trapped, and their buying-back tends to fuel a bounce. (wick ${wickDepth.toFixed(2)}% below)` };
    }
    if (swept && !reclaimed) return { score: 25, direction: 'long', note: `Price broke below the recent low at $${fmt(lastLow.price)} but hasn't recovered it. Could be a stop-hunt in progress — or a real breakdown. Not touching it until price climbs back above.` };
    return { score: 10, note: `No stop-hunt of the lows yet. Watching $${fmt(lastLow.price)}.` };
  } else {
    const highs = swings.highs.filter(s => s.i >= k15.length - 60);
    if (!highs.length) return { score: 10, note: 'No obvious resistance level nearby to watch for a stop-hunt.' };
    const lastHigh = highs[highs.length - 1];
    const swept = recent.some(b => b.high > lastHigh.price);
    const rejected = live.close < lastHigh.price;
    if (swept && rejected) {
      const wickDepth = (Math.max(...recent.map(b => b.high)) - lastHigh.price) / lastHigh.price * 100;
      return { score: Math.round(75 + Math.min(20, wickDepth * 20)), direction: 'short', note: `Classic bull-trap just happened: price briefly poked above the recent high at $${fmt(lastHigh.price)} — sucking in breakout buyers — then fell back below it. Those buyers are now trapped, and their selling-out tends to push price down. (wick ${wickDepth.toFixed(2)}% above)` };
    }
    if (swept && !rejected) return { score: 25, direction: 'short', note: `Price broke above the recent high at $${fmt(lastHigh.price)} and is holding — that's strength, not a trap. No short unless it falls back below.` };
    return { score: 10, note: `No fake-breakout of the highs yet. Watching $${fmt(lastHigh.price)}.` };
  }
}

function scoreFunding(data, dir) {
  const hist = data.fundingHist;
  const cur = data.deriv?.funding;
  if (!hist || hist.length < 90 || cur == null) return { score: 0, note: 'Funding data not available.' };
  const rates = hist.map(h => h.rate);
  const pct = percentileRank(rates, cur);
  const aprPct = cur * 3 * 365 * 100;

  if (dir === 'short') {
    if (pct >= 92) return { score: Math.round(70 + (pct - 92) * 3), direction: 'short', note: `Long traders are paying unusually high fees to stay in — higher than ${pct.toFixed(0)}% of the past year. When the crowd pays this much to be long, it's crowded, and crowded trades tend to snap back. (funding ${(cur * 100).toFixed(4)}%/8h ≈ ${aprPct.toFixed(0)}%/yr)` };
    if (pct >= 80) return { score: 45, direction: 'short', note: `Longs are paying elevated fees to hold (top ${(100 - pct).toFixed(0)}% of the year) — the crowd is leaning long, but not at an extreme yet.` };
    return { score: 10, note: `Funding fees are unremarkable — the crowd isn't leaning hard enough to fade. (${pct.toFixed(0)}th percentile)` };
  } else {
    if (pct <= 8) return { score: Math.round(70 + (8 - pct) * 3), direction: 'long', note: `Short sellers are paying unusually high fees to stay short — more extreme than ${(100 - pct).toFixed(0)}% of the past year. When the crowd pays this much to be short, squeezes happen. (funding ${(cur * 100).toFixed(4)}%/8h)` };
    if (pct <= 20) return { score: 45, direction: 'long', note: `Shorts are paying elevated fees to hold (bottom ${pct.toFixed(0)}% of the year) — bearish crowding building, not extreme yet.` };
    return { score: 10, note: `Funding fees are unremarkable — the crowd isn't leaning hard enough to fade. (${pct.toFixed(0)}th percentile)` };
  }
}

function scoreOiDivergence(data, dir) {
  const oiHist = data.oiHist5m;
  const k15 = data.k15m;
  if (!oiHist || oiHist.length < 48 || !k15 || k15.length < 20) return { score: 0, note: 'Open-interest data not available.' };
  const oiNow = oiHist[oiHist.length - 1].oi;
  const oiThen = oiHist[oiHist.length - 48].oi;
  const priceNow = k15[k15.length - 1].close;
  const priceThenBar = k15[k15.length - 17];
  if (!priceThenBar) return { score: 0, note: 'Price history alignment failed.' };
  const oiDelta = (oiNow - oiThen) / oiThen * 100;
  const priceDelta = (priceNow - priceThenBar.close) / priceThenBar.close * 100;
  if (Math.abs(priceDelta) < 0.25) return { score: 10, note: `Price has been flat the last 4 hours — can't read anything into the flow of new money yet.` };

  const priceUp = priceDelta > 0;
  const oiUp = oiDelta > 0.4;
  const oiDown = oiDelta < -0.4;

  if (dir === 'long') {
    if (priceUp && oiUp) return { score: 62, direction: 'long', note: `Price is rising AND new money is entering the market (open positions +${oiDelta.toFixed(1)}% in 4h) — this looks like real buying, not just short-covering. Fuel for continuation.` };
    if (!priceUp && oiDown) return { score: 68, direction: 'long', note: `Price fell but open positions are shrinking (${oiDelta.toFixed(1)}% in 4h) — that means longs are giving up and closing out, not new sellers attacking. Sell-offs driven by capitulation often exhaust themselves.` };
    return { score: 12, note: `The flow of new money doesn't support a long right now. (positions ${oiDelta >= 0 ? '+' : ''}${oiDelta.toFixed(1)}%, price ${priceDelta >= 0 ? '+' : ''}${priceDelta.toFixed(1)}% over 4h)` };
  } else {
    if (!priceUp && oiUp) return { score: 62, direction: 'short', note: `Price is falling AND new money is entering (open positions +${oiDelta.toFixed(1)}% in 4h) — fresh sellers are pressing, not just longs bailing. Fuel for continuation down.` };
    if (priceUp && oiDown) return { score: 68, direction: 'short', note: `Price rose but open positions are shrinking (${oiDelta.toFixed(1)}% in 4h) — this rally is mostly shorts buying back to exit, not new believers. Rallies like that tend to fade once the covering finishes.` };
    return { score: 12, note: `The flow of new money doesn't support a short right now. (positions ${oiDelta >= 0 ? '+' : ''}${oiDelta.toFixed(1)}%, price ${priceDelta >= 0 ? '+' : ''}${priceDelta.toFixed(1)}% over 4h)` };
  }
}

function scoreTakerFlow(data, dir) {
  const hist = data.takerHist;
  if (!hist || hist.length < 100) return { score: 0, note: 'Buy/sell aggression data not available.' };
  const ratios = hist.map(h => h.buySellRatio);
  const recent = ratios.slice(-6).reduce((a, b) => a + b, 0) / 6;
  const pct = percentileRank(ratios, recent);

  if (dir === 'long') {
    if (pct >= 80) return { score: 55, direction: 'long', note: `Buyers are hitting the market aggressively right now — more urgent buying than ${pct.toFixed(0)}% of the last two days. Someone wants in.` };
    if (pct <= 15) return { score: 40, direction: 'long', note: `Selling aggression is maxed out (bottom ${pct.toFixed(0)}% of two days) — when everyone who wants to panic-sell already has, bounces often follow.` };
    return { score: 10, note: `Buying vs selling pressure is balanced — no urgency either way.` };
  } else {
    if (pct <= 20) return { score: 55, direction: 'short', note: `Sellers are hitting the market aggressively right now — more urgent selling than ${(100 - pct).toFixed(0)}% of the last two days. Someone wants out.` };
    if (pct >= 85) return { score: 40, direction: 'short', note: `Buying aggression is maxed out (top ${(100 - pct).toFixed(0)}% of two days) — peak-urgency buying often marks short-term tops.` };
    return { score: 10, note: `Buying vs selling pressure is balanced — no urgency either way.` };
  }
}

function scoreRsiDivergence(data, dir) {
  const k1h = data.k1h;
  if (!k1h || k1h.length < 60) return { score: 0, note: 'Not enough hourly history yet.' };
  const closes = k1h.map(k => k.close);
  const r = rsi(closes, 14);
  const swings = findSwings(k1h.slice(0, -1), 3);

  if (dir === 'long') {
    const lows = swings.lows.slice(-2);
    if (lows.length === 2 && r[lows[1].i] != null && r[lows[0].i] != null) {
      const priceLower = lows[1].price < lows[0].price;
      const rsiHigher = r[lows[1].i] > r[lows[0].i] + 2;
      if (priceLower && rsiHigher) {
        return { score: 65, direction: 'long', note: `The selling is losing steam: price made a lower low ($${fmt(lows[1].price)} vs $${fmt(lows[0].price)}) but momentum didn't confirm it — the second push down was weaker than the first. Often an early sign a bottom is forming.` };
      }
    }
    return { score: 8, note: `No sign of the selling losing steam yet.` };
  } else {
    const highs = swings.highs.slice(-2);
    if (highs.length === 2 && r[highs[1].i] != null && r[highs[0].i] != null) {
      const priceHigher = highs[1].price > highs[0].price;
      const rsiLower = r[highs[1].i] < r[highs[0].i] - 2;
      if (priceHigher && rsiLower) {
        return { score: 65, direction: 'short', note: `The buying is losing steam: price made a higher high ($${fmt(highs[1].price)} vs $${fmt(highs[0].price)}) but momentum didn't confirm it — the second push up was weaker than the first. Often an early sign a top is forming.` };
      }
    }
    return { score: 8, note: `No sign of the buying losing steam yet.` };
  }
}

function scoreLongShort(data, dir) {
  const hist = data.lsHist;
  const cur = data.deriv?.longShort;
  if (!hist || hist.length < 60 || cur == null) return { score: 0, note: 'Crowd-positioning data not available.' };
  const ratios = hist.map(h => h.ratio);
  const pct = percentileRank(ratios, cur);
  if (dir === 'short') {
    if (pct >= 88) return { score: 50, direction: 'short', note: `Retail traders are more long-heavy than ${pct.toFixed(0)}% of the past month (${cur.toFixed(2)} longs per short). A maxed-out long crowd is fuel for a move down — their stops become the target.` };
    return { score: 10, note: `Retail positioning is unremarkable (${cur.toFixed(2)} longs per short, ${pct.toFixed(0)}th percentile).` };
  } else {
    if (pct <= 12) return { score: 50, direction: 'long', note: `Retail traders are more short-heavy than ${(100 - pct).toFixed(0)}% of the past month (${cur.toFixed(2)} longs per short). A maxed-out short crowd is fuel for a squeeze up.` };
    return { score: 10, note: `Retail positioning is unremarkable (${cur.toFixed(2)} longs per short, ${pct.toFixed(0)}th percentile).` };
  }
}

// NEW: futures premium — perp mark vs index. A live greed/fear gauge.
function scoreBasis(data, dir) {
  const d = data.deriv;
  if (!d || d.markPrice == null || d.indexPrice == null) return { score: 0, note: 'Futures premium data not available.' };
  const basisPct = (d.markPrice - d.indexPrice) / d.indexPrice * 100;
  if (dir === 'short') {
    if (basisPct >= 0.12) return { score: 58, direction: 'short', note: `Futures are trading rich — ${basisPct.toFixed(3)}% above fair value. Traders are paying a real premium to be long RIGHT NOW. That kind of eagerness usually gets punished. (rough gauge — no long history to compare)` };
    if (basisPct >= 0.06) return { score: 40, direction: 'short', note: `Futures are trading a bit above fair value (+${basisPct.toFixed(3)}%) — mild greed, worth watching.` };
    return { score: 8, note: `Futures premium is normal (${basisPct >= 0 ? '+' : ''}${basisPct.toFixed(3)}% vs fair value).` };
  } else {
    if (basisPct <= -0.12) return { score: 58, direction: 'long', note: `Futures are trading at a discount — ${Math.abs(basisPct).toFixed(3)}% BELOW fair value. Traders are dumping futures faster than spot. That kind of fear often overshoots. (rough gauge — no long history to compare)` };
    if (basisPct <= -0.06) return { score: 40, direction: 'long', note: `Futures are trading slightly below fair value (${basisPct.toFixed(3)}%) — mild fear, worth watching.` };
    return { score: 8, note: `Futures premium is normal (${basisPct >= 0 ? '+' : ''}${basisPct.toFixed(3)}% vs fair value).` };
  }
}

// NEW: real-time liquidations — forced closures from the exchange's live feed.
function scoreLiquidations(data, dir) {
  const buckets = data.liqBuckets;
  if (!buckets || buckets.length < 30) {
    return { score: 0, note: data.liqStatus === 'connected' ? 'Liquidation feed connected — building history (need ~2.5h).' : 'Liquidation feed offline.' };
  }
  const recent = buckets.slice(-3);
  const prior = buckets.slice(0, -3);
  const recentLong = recent.reduce((a, b) => a + b.longUsd, 0);
  const recentShort = recent.reduce((a, b) => a + b.shortUsd, 0);
  const priorLong3 = [];
  const priorShort3 = [];
  for (let i = 2; i < prior.length; i++) {
    priorLong3.push(prior[i].longUsd + prior[i - 1].longUsd + prior[i - 2].longUsd);
    priorShort3.push(prior[i].shortUsd + prior[i - 1].shortUsd + prior[i - 2].shortUsd);
  }
  const p90Long = priorLong3.length ? [...priorLong3].sort((a, b) => a - b)[Math.floor(priorLong3.length * 0.9)] : Infinity;
  const p90Short = priorShort3.length ? [...priorShort3].sort((a, b) => a - b)[Math.floor(priorShort3.length * 0.9)] : Infinity;

  if (dir === 'long') {
    if (recentLong > p90Long && recentLong > (data.liqSpikeFloorUsd || 250000)) {
      return { score: 62, direction: 'long', note: `A wave of forced sell-outs just hit — about $${fmt(recentLong / 1000)}k of leveraged longs were liquidated in the last 15 minutes (a top-10% burst). Flush-outs like this often mark short-term bottoms, because the forced selling is done.` };
    }
    return { score: 8, note: `No unusual forced selling right now ($${fmt(recentLong / 1000)}k in 15m).` };
  } else {
    if (recentShort > p90Short && recentShort > (data.liqSpikeFloorUsd || 250000)) {
      return { score: 62, direction: 'short', note: `A wave of short-squeezes just hit — about $${fmt(recentShort / 1000)}k of leveraged shorts were force-closed in the last 15 minutes (a top-10% burst). Pops fueled by forced buying often fade once the squeeze finishes.` };
    }
    return { score: 8, note: `No unusual short-squeezing right now ($${fmt(recentShort / 1000)}k in 15m).` };
  }
}

// ============================================================
// FAMILIES + SYNTHESIS
// ============================================================
const COMPONENT_FAMILIES = {
  structure: ['pullback', 'sweep'],
  positioning: ['funding', 'longShort', 'basis'],
  flow: ['oiDivergence', 'takerFlow', 'liquidation'],
  momentum: ['rsiDivergence']
};

// Components with NO free multi-year history (excluded in backtest mode)
const LIVE_ONLY_COMPONENTS = new Set(['oiDivergence', 'takerFlow', 'longShort', 'basis', 'liquidation']);

const SCORERS = {
  pullback: scorePullback,
  sweep: scoreSweep,
  funding: scoreFunding,
  oiDivergence: scoreOiDivergence,
  takerFlow: scoreTakerFlow,
  rsiDivergence: scoreRsiDivergence,
  longShort: scoreLongShort,
  basis: scoreBasis,
  liquidation: scoreLiquidations
};

function evaluate(data, opts = {}) {
  const backtestMode = !!opts.backtestMode;
  const lastBar = data.k15m?.length ? data.k15m[data.k15m.length - 1] : null;
  const nowMs = backtestMode && lastBar ? lastBar.timeMs : Date.now();
  const price = lastBar ? lastBar.close : null;
  const regime = price ? classifyRegime(data, nowMs) : null;

  const result = {
    time: nowMs,
    price,
    regime,
    componentsLong: {},
    componentsShort: {},
    composite: null,
    signal: null,
    watching: null,
    noTradeReason: null,
    backtestMode,
    context: null,
    dataHealth: data.errors && Object.keys(data.errors).length ? data.errors : null
  };

  if (!price || !regime) {
    result.noTradeReason = 'Waiting for market data.';
    return result;
  }

  // Context for the narrator (concrete levels to talk about)
  const swings15 = findSwings(data.k15m.slice(0, -1), 3);
  const c4hCloses = data.k4h?.map(k => k.close) || [];
  const e50_4hArr = ema(c4hCloses, 50);
  result.context = {
    ema50_4h: e50_4hArr.length ? e50_4hArr[e50_4hArr.length - 1] : null,
    ema200_1d: regime.ema200_1d || null,
    recentSwingHigh: swings15.highs.length ? swings15.highs[swings15.highs.length - 1].price : null,
    recentSwingLow: swings15.lows.length ? swings15.lows[swings15.lows.length - 1].price : null
  };

  // Score everything, both directions, always.
  for (const [name, fn] of Object.entries(SCORERS)) {
    if (backtestMode && LIVE_ONLY_COMPONENTS.has(name)) {
      result.componentsLong[name] = { score: 0, note: 'Not testable historically — live only.' };
      result.componentsShort[name] = { score: 0, note: 'Not testable historically — live only.' };
      continue;
    }
    if (name === 'pullback') {
      result.componentsLong[name] = regime.trend === 'BULL' ? fn(data, 'long') : { score: 0, note: 'Only scored when the big-picture trend is UP.' };
      result.componentsShort[name] = regime.trend === 'BEAR' ? fn(data, 'short') : { score: 0, note: 'Only scored when the big-picture trend is DOWN.' };
    } else {
      result.componentsLong[name] = fn(data, 'long');
      result.componentsShort[name] = fn(data, 'short');
    }
  }

  // Family weights (renormalized in backtest mode over available families)
  let weights;
  const modeForWeights = regime.mode !== 'NO_TRADE' ? regime.mode
    : (regime.trend !== 'NEUTRAL' ? 'MOMENTUM' : 'MEAN_REVERT');
  if (modeForWeights === 'MOMENTUM') {
    weights = { structure: 0.40, flow: 0.25, positioning: 0.20, momentum: 0.15 };
  } else {
    weights = { positioning: 0.40, structure: 0.25, momentum: 0.20, flow: 0.15 };
  }
  if (backtestMode) {
    const available = {};
    let sum = 0;
    for (const [fam, comps] of Object.entries(COMPONENT_FAMILIES)) {
      const famAvailable = comps.some(c => !LIVE_ONLY_COMPONENTS.has(c));
      if (famAvailable) { available[fam] = weights[fam]; sum += weights[fam]; }
    }
    weights = {};
    for (const [fam, w] of Object.entries(available)) weights[fam] = w / sum;
  }
  result.weightsUsed = weights;

  const composite = {};
  for (const dir of ['long', 'short']) {
    const comps = dir === 'long' ? result.componentsLong : result.componentsShort;
    const familyScores = {};
    for (const [fam, names] of Object.entries(COMPONENT_FAMILIES)) {
      familyScores[fam] = Math.max(...names.map(n => comps[n]?.score || 0));
    }
    let score = 0;
    for (const [fam, w] of Object.entries(weights)) score += (familyScores[fam] || 0) * w;
    const activeFamilies = Object.entries(weights).filter(([fam]) => (familyScores[fam] || 0) >= 50).length;
    composite[dir] = { score: Math.round(score), familyScores, activeFamilies };
  }
  result.composite = composite;

  // Mode gating
  if (regime.mode === 'NO_TRADE') {
    result.noTradeReason = `Standing aside — the market is too wild for any setup to be trustworthy right now.`;
    return result;
  }
  const allowedDirs = regime.mode === 'MOMENTUM'
    ? (regime.trend === 'BULL' ? ['long'] : ['short'])
    : ['long', 'short'];

  const candidates = allowedDirs
    .map(d => ({ dir: d, ...composite[d] }))
    .sort((a, b) => b.score - a.score);
  const best = candidates[0];

  let tier = null;
  if (best.score >= 72 && best.activeFamilies >= 2) tier = 'HIGH';
  else if (best.score >= 60 && best.activeFamilies >= 2) tier = 'MEDIUM';

  if (!tier) {
    if (best.score >= 45) {
      result.watching = {
        dir: best.dir,
        score: best.score,
        note: best.activeFamilies < 2
          ? `A ${best.dir} idea is forming (confidence ${best.score} out of 100), but only one kind of evidence supports it so far. I need a second, independent confirmation before it becomes a real signal.`
          : `A ${best.dir} idea is forming (confidence ${best.score} out of 100) — close, but below my bar of 60. Waiting for it to strengthen.`
      };
    } else {
      result.noTradeReason = `Nothing worth acting on. Best idea: ${best.dir} at confidence ${best.score} out of 100 — well below my bar of 60. Waiting.`;
    }
    return result;
  }

  // Construct the signal
  const a = atr(data.k1h, 14);
  if (!a) { result.noTradeReason = 'Volatility gauge not ready.'; return result; }
  const dir = best.dir;
  const entry = price;
  const stopDist = 1.3 * a;
  const stopLoss = dir === 'long' ? entry - stopDist : entry + stopDist;
  const slPct = stopDist / entry * 100;
  if (slPct > 2.2) {
    result.noTradeReason = `A ${dir} setup qualified, but the stop would need to be ${slPct.toFixed(2)}% away in this volatility — too wide for a sensible risk/reward. Passing.`;
    return result;
  }
  const tp1 = dir === 'long' ? entry + stopDist * 1.5 : entry - stopDist * 1.5;
  const tp2 = dir === 'long' ? entry + stopDist * 3.0 : entry - stopDist * 3.0;

  const comps = dir === 'long' ? result.componentsLong : result.componentsShort;
  const activeComponents = Object.entries(comps)
    .filter(([, v]) => v.score >= 50)
    .map(([k, v]) => ({ name: k, score: v.score, note: v.note }))
    .sort((x, y) => y.score - x.score);

  result.signal = {
    symbol: opts.symbol || 'BTCUSDT',
    asset: opts.assetKey || 'BTC',
    assetName: opts.assetName || 'Bitcoin',
    id: 'sig_' + nowMs.toString(36) + '_' + Math.random().toString(36).slice(2, 6),
    time: nowMs,
    dir,
    tier,
    score: best.score,
    entry,
    stopLoss,
    slPct,
    tp1,
    tp2,
    rr1: 1.5,
    rr2: 3.0,
    atr1h: a,
    regimeMode: regime.mode,
    regimeTrend: regime.trend,
    session: regime.session,
    expiryMs: nowMs + 48 * 3600 * 1000,
    components: activeComponents,
    familyScores: best.familyScores,
    invalidation: dir === 'long'
      ? `This idea is wrong if an hourly candle closes below $${fmt(stopLoss)} — take the loss and move on, no averaging down. It's also dead if the big-picture trend flips to DOWN before entry.`
      : `This idea is wrong if an hourly candle closes above $${fmt(stopLoss)} — take the loss and move on, no averaging down. It's also dead if the big-picture trend flips to UP before entry.`,
    honesty: `No proven track record yet — the Report card below is the only proof that counts. Keep size small until it earns trust.`
  };
  return result;
}

module.exports = {
  evaluate, classifyRegime, ema, rsi, atr, percentileRank, findSwings,
  COMPONENT_FAMILIES, LIVE_ONLY_COMPONENTS, sessionOf
};
