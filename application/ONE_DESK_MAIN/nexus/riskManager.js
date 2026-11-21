// riskManager.js — position sizing and liquidation math for manual execution.
// The single most valuable discipline tool for a human trading off signals.

// Given account, risk%, leverage, entry, stop → exact sizing + liq distance check.
function computePosition({ accountUsd, riskPct, leverage, entry, stopLoss, dir }) {
  const riskUsd = accountUsd * (riskPct / 100);
  const slDist = Math.abs(entry - stopLoss);
  const slDistPct = slDist / entry * 100;
  if (slDist <= 0) return { error: 'Stop equals entry' };

  // Position size in BTC such that a stop-out loses exactly riskUsd
  const sizeBtc = riskUsd / slDist;
  const notionalUsd = sizeBtc * entry;
  const marginUsd = notionalUsd / leverage;

  // Approximate liquidation price (isolated, ignoring maintenance margin tiers ~0.4%):
  // long liq ≈ entry × (1 − 1/lev + mmr) ; short liq ≈ entry × (1 + 1/lev − mmr)
  const mmr = 0.004;
  const liqPrice = dir === 'long'
    ? entry * (1 - 1 / leverage + mmr)
    : entry * (1 + 1 / leverage - mmr);
  const liqDistPct = Math.abs(liqPrice - entry) / entry * 100;

  // CRITICAL SAFETY CHECK: liquidation must be strictly farther than the stop.
  const liqBeforeStop = dir === 'long' ? liqPrice >= stopLoss : liqPrice <= stopLoss;

  const warnings = [];
  if (liqBeforeStop) warnings.push(`LIQUIDATION (${liqPrice.toFixed(0)}) is CLOSER than your stop (${stopLoss.toFixed(0)}). At ${leverage}x you would be liquidated before the stop triggers — the trade plan is impossible at this leverage. Reduce leverage.`);
  if (riskPct > 2) warnings.push(`Risking ${riskPct}% per signal is aggressive. At ${riskPct}%, seven consecutive losses cost ${(100 * (1 - Math.pow(1 - riskPct / 100, 7))).toFixed(0)}% of the account. 1% is the standard professional default.`);
  if (leverage > 5) warnings.push(`${leverage}x leverage on BTC leaves ${liqDistPct.toFixed(1)}% to liquidation. BTC routinely moves that much in hours. High leverage adds liquidation risk without improving the trade's edge.`);
  if (marginUsd > accountUsd) warnings.push(`Required margin ($${marginUsd.toFixed(0)}) exceeds the account. Trade not possible as specified.`);

  return {
    riskUsd,
    sizeBtc,
    notionalUsd,
    marginUsd,
    slDistPct,
    liqPrice,
    liqDistPct,
    liqBeforeStop,
    lossAtStop: -riskUsd,
    gainAtTp1: riskUsd * 1.5,
    gainAtTp2: riskUsd * 3.0,
    warnings
  };
}

module.exports = { computePosition };
