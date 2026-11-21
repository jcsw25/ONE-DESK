// narrator.js — the Bot Mind. Converts the engine's raw evaluation into the
// kind of explanation a trader would give a friend: which way I'm leaning,
// how strongly, what's driving it, what argues against it, and what I'm
// waiting for. No jargon without a translation.

const FRIENDLY = {
  pullback: 'Entry area',
  sweep: 'Stop-hunt trap',
  funding: 'Crowd funding fees',
  oiDivergence: 'New-money flow',
  takerFlow: 'Buy/sell urgency',
  rsiDivergence: 'Momentum fade',
  longShort: 'Retail crowd lean',
  basis: 'Futures premium',
  liquidation: 'Forced liquidations'
};

function fmt(n, d = 0) { return n == null ? '—' : Number(n).toLocaleString(undefined, { maximumFractionDigits: d }); }

function leanLabelOf(lean) {
  const a = Math.abs(lean);
  if (a < 8) return { label: 'NEUTRAL', phrase: 'no real lean either way' };
  const dir = lean > 0 ? 'LONG' : 'SHORT';
  if (a < 20) return { label: `SLIGHT ${dir}`, phrase: `leaning ${dir.toLowerCase()}, but only slightly` };
  if (a < 40) return { label: `${dir}`, phrase: `leaning ${dir.toLowerCase()} — moderately` };
  return { label: `STRONG ${dir}`, phrase: `leaning ${dir.toLowerCase()} strongly` };
}

function topComponents(comps, minScore, limit) {
  return Object.entries(comps || {})
    .filter(([, v]) => (v?.score || 0) >= minScore)
    .sort((a, b) => b[1].score - a[1].score)
    .slice(0, limit)
    .map(([k, v]) => ({ key: k, name: FRIENDLY[k] || k, score: v.score, note: v.note }));
}

function buildNarrative(evaluation, extras = {}) {
  const { stats, breaker } = extras;
  const assetName = extras.assetName || 'Bitcoin';

  // No data yet
  if (!evaluation || !evaluation.price || !evaluation.regime) {
    return {
      lean: 0,
      leanLabel: 'WAITING',
      headline: 'Waiting for market data…',
      story: ['I can\'t see the market yet — either the data feeds are still connecting, or the exchange isn\'t reachable. Nothing to say until I can see prices.'],
      waitingFor: null,
      plan: null,
      bottomLine: 'No data, no opinion.'
    };
  }

  const reg = evaluation.regime;
  const ctx = evaluation.context || {};
  const comp = evaluation.composite || {};
  const longScore = comp.long?.score ?? 0;
  const shortScore = comp.short?.score ?? 0;
  const lean = Math.max(-100, Math.min(100, longScore - shortScore));
  const { label: leanLabel, phrase: leanPhrase } = leanLabelOf(lean);
  const leanDir = lean > 0 ? 'long' : 'short';
  const leanComps = lean >= 0 ? evaluation.componentsLong : evaluation.componentsShort;
  const otherComps = lean >= 0 ? evaluation.componentsShort : evaluation.componentsLong;

  const story = [];

  // ---- Paragraph 1: the big picture ----
  const trendWord = reg.trend === 'BULL' ? 'an UPTREND' : reg.trend === 'BEAR' ? 'a DOWNTREND' : 'no clear trend';
  let p1 = `${assetName} is at $${fmt(evaluation.price)} during ${reg.session}. The big picture is ${trendWord}`;
  if (reg.trend !== 'NEUTRAL' && reg.trendDistPct != null && ctx.ema200_1d) {
    p1 += ` — price sits ${Math.abs(reg.trendDistPct).toFixed(1)}% ${reg.trendDistPct >= 0 ? 'above' : 'below'} its long-term average (the 200-day line at $${fmt(ctx.ema200_1d)})`;
  }
  p1 += '. ';
  p1 += reg.vol === 'EXTREME' ? 'The market is wild right now — swings this violent are rare, and I don\'t trust setups in these conditions.'
    : reg.vol === 'HIGH' ? 'The market is jumpier than usual, so I\'m demanding extra confirmation before acting.'
    : reg.vol === 'LOW' ? 'The market is unusually quiet.'
    : 'Volatility is normal.';
  if (reg.compression) p1 += ' Price has also coiled into a tight range — these squeezes usually end with a bigger move, direction unknown until it breaks.';
  p1 += ` Bottom line on conditions: ${reg.mode === 'MOMENTUM' ? (reg.trend === 'BULL' ? 'the market is in an uptrend, so I only look for chances to buy' : 'the market is in a downtrend, so I only look for chances to bet on more downside') : reg.mode === 'MEAN_REVERT' ? 'the market is moving sideways, so I only act when the crowd leans too far one way' : 'the market is too wild right now, so I am standing aside'}.`;
  story.push(p1);

  // ---- Paragraph 2: what's pushing the lean ----
  const drivers = topComponents(leanComps, 50, 3);
  if (Math.abs(lean) < 8 || !drivers.length) {
    story.push(`Right now I have ${leanPhrase}. Long side scores ${longScore}/100, short side ${shortScore}/100 — neither side has assembled real evidence. Most of my gauges are reading "nothing unusual."`);
  } else {
    let p2 = `I'm ${leanPhrase} (${leanDir === 'long' ? 'long' : 'short'} ${Math.max(longScore, shortScore)}/100 vs ${Math.min(longScore, shortScore)}/100). What's driving it: `;
    p2 += drivers.map((d, i) => `${i + 1}) ${d.name} (${d.score}/100): ${d.note}`).join(' ');
    story.push(p2);
  }

  // ---- Paragraph 3: the other side ----
  const counter = topComponents(otherComps, 45, 1);
  if (counter.length && Math.abs(lean) >= 8) {
    story.push(`To be fair, one thing argues the other way — ${counter[0].name} (${counter[0].score}/100): ${counter[0].note}`);
  } else if (Math.abs(lean) >= 8) {
    story.push(`Nothing strong argues against this lean right now — but "nothing against it" isn't the same as "enough for it."`);
  }

  // ---- Waiting for ----
  let waitingFor = null;
  if (!evaluation.signal) {
    if (reg.mode === 'MOMENTUM') {
      const isBear = reg.trend === 'BEAR';
      const structHot = Math.max(leanComps?.pullback?.score || 0, leanComps?.sweep?.score || 0) >= 50;
      if (!structHot) {
        waitingFor = isBear
          ? `What would get me interested in a short: a bounce toward $${fmt(ctx.ema50_4h)} (the area where sellers have been stepping in), or a fake breakout above $${fmt(ctx.recentSwingHigh)} that fails and traps buyers.`
          : `What would get me interested in a long: a dip toward $${fmt(ctx.ema50_4h)} (the area where buyers have been stepping in), or a fake breakdown below $${fmt(ctx.recentSwingLow)} that fails and traps sellers.`;
      } else {
        waitingFor = `The price setup is there — I need one more independent kind of evidence (crowd positioning, money flow, or fading momentum) to call it a signal.`;
      }
    } else if (reg.mode === 'MEAN_REVERT') {
      waitingFor = `In range mode I need the crowd to lean too far: extreme funding fees, maxed-out positioning, or a burst of forced liquidations near the edge of the range ($${fmt(ctx.recentSwingLow)} – $${fmt(ctx.recentSwingHigh)}).`;
    } else {
      waitingFor = `I'm waiting for the storm to pass — when volatility drops back to normal, I'll start evaluating setups again.`;
    }
  }

  // ---- Signal plan ----
  let plan = null;
  if (evaluation.signal) {
    const s = evaluation.signal;
    plan = {
      title: `${s.tier === 'HIGH' ? 'Strong' : 'Decent'} setup: ${s.dir === 'long' ? 'BUY' : 'SELL SHORT'} (confidence ${s.score} out of 100)`,
      lines: [
        `The idea: ${s.dir === 'long' ? 'buy' : 'sell short'} around $${fmt(s.entry)}.`,
        `Where I'm wrong: $${fmt(s.stopLoss)} (${s.slPct.toFixed(2)}% away). If price gets there, the idea failed — take the small loss, no arguing with it.`,
        `First target: $${fmt(s.tp1)} — that's risking $1 to make $1.50. Second target: $${fmt(s.tp2)} (risk $1 to make $3).`,
        `Use the calculator below the signal for the exact position size at your account settings.`
      ]
    };
  }

  // ---- Status / breaker ----
  if (breaker?.active) {
    story.push(`⏸ ${breaker.note}`);
  } else if (evaluation.watching) {
    story.push(`👁 ${evaluation.watching.note}`);
  } else if (evaluation.noTradeReason && !evaluation.signal) {
    story.push(evaluation.noTradeReason);
  }

  // ---- Bottom line ----
  let bottomLine;
  if (breaker?.active) bottomLine = 'Cooling off. The scoreboard says pause — so we pause.';
  else if (evaluation.signal) bottomLine = evaluation.signal.tier === 'HIGH'
    ? 'A strong setup — as good as they get here. Still only worth normal, small size; no setup deserves your whole account.'
    : 'A decent setup, not a great one. Take it small or skip it — both are fine.';
  else if (reg.mode === 'NO_TRADE') bottomLine = 'Standing aside is a position. The goal is to still be here next month.';
  else bottomLine = 'Flat is fine — I\'d rather miss a move than force a bad trade.';

  // Track record one-liner (plain)
  let recordLine = null;
  if (stats) {
    if (stats.resolvedCount === 0) recordLine = 'My track record so far: nothing yet — every signal I give gets scored automatically, and that scoreboard is the only proof I work.';
    else recordLine = `My track record so far: ${stats.wins} wins, ${stats.losses} losses out of ${stats.resolvedCount} scored signals` + (stats.winRate != null ? ` (${stats.winRate.toFixed(0)}% — I need 40% to break even at my targets).` : '.');
  }

  return { lean, leanLabel, headline: leanHeadline(evaluation, leanLabel, breaker), story, waitingFor, plan, bottomLine, recordLine };
}

function leanHeadline(evaluation, leanLabel, breaker) {
  if (breaker?.active) return 'PAUSED — cooling off after a losing streak';
  if (evaluation.signal) return `Signal: ${evaluation.signal.dir === 'long' ? 'BUY' : 'SELL'} — ${evaluation.signal.tier === 'HIGH' ? 'strong' : 'decent'} setup`;
  if (evaluation.regime?.mode === 'NO_TRADE') return 'Waiting — market too wild right now';
  if (leanLabel === 'NEUTRAL') return 'No lean yet — just watching';
  return `Leaning ${leanLabel.toLowerCase().replace('slight ', '').replace('strong ', 'strongly ')}${leanLabel.startsWith('SLIGHT') ? ' (slightly)' : ''}`;
}

module.exports = { buildNarrative, FRIENDLY };
