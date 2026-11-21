// signalTracker.js — forward validation of emitted signals.
//
// Every signal the engine emits gets tracked against real 1m price data until
// it resolves: WIN (TP1 touched before SL), LOSS (SL touched first), or
// EXPIRED (48h without either). Same-bar ambiguity resolves as LOSS —
// conservative by design, same convention as the backtester.
//
// This is the product's honesty core. The rolling stats it produces are the
// ONLY evidence the engine works. The kill criteria are computed here and
// displayed prominently: if they trip, the dashboard tells the user to stop.

const { getKlines1mSince } = require('./dataSource');

const KILL_CRITERIA = {
  minResolved: 20,
  minWinRatePct: 40,
  minCumulativeR: 0
};

class SignalTracker {
  constructor(persisted) {
    this.active = [];    // signals still being monitored
    this.resolved = [];  // { ...signal, outcome, resolvedAt, exitPrice, rMultiple, maxFavorablePct, maxAdversePct }
    if (persisted) {
      this.active = persisted.active || [];
      this.resolved = persisted.resolved || [];
    }
  }

  addSignal(sig) {
    // Don't track duplicates: if an active signal in the same direction exists
    // within 0.5% entry distance, skip (the engine re-emits on consecutive ticks).
    const dup = this.active.find(a =>
      a.dir === sig.dir && Math.abs(a.entry - sig.entry) / sig.entry < 0.005
    );
    if (dup) return { added: false, reason: 'duplicate of active signal ' + dup.id };
    this.active.push({
      ...sig,
      lastCheckedMs: sig.time,
      maxFavorablePct: 0,
      maxAdversePct: 0
    });
    return { added: true };
  }

  // Called each tick. Fetches 1m bars since last check per active signal and
  // tests TP/SL touches. Network errors are tolerated (retry next tick).
  async checkActive() {
    const now = Date.now();
    const events = [];
    for (const sig of [...this.active]) {
      try {
        const bars = await getKlines1mSince(sig.symbol || 'BTCUSDT', sig.lastCheckedMs, 120);
        if (!bars.length) continue;
        for (const bar of bars) {
          if (bar.timeMs <= sig.lastCheckedMs) continue;
          const dir = sig.dir === 'long' ? 1 : -1;
          // MFE/MAE tracking
          const fav = sig.dir === 'long' ? bar.high : bar.low;
          const adv = sig.dir === 'long' ? bar.low : bar.high;
          const favPct = (fav - sig.entry) / sig.entry * 100 * dir;
          const advPct = (adv - sig.entry) / sig.entry * 100 * dir;
          if (favPct > sig.maxFavorablePct) sig.maxFavorablePct = favPct;
          if (advPct < sig.maxAdversePct) sig.maxAdversePct = advPct;

          const slTouched = sig.dir === 'long' ? bar.low <= sig.stopLoss : bar.high >= sig.stopLoss;
          const tpTouched = sig.dir === 'long' ? bar.high >= sig.tp1 : bar.low <= sig.tp1;
          // Conservative: same-bar both-touch = LOSS
          if (slTouched) {
            this._resolve(sig, 'LOSS', sig.stopLoss, bar.timeMs, -1.0);
            events.push({ type: 'SIGNAL_LOSS', sig });
            break;
          }
          if (tpTouched) {
            this._resolve(sig, 'WIN', sig.tp1, bar.timeMs, sig.rr1);
            events.push({ type: 'SIGNAL_WIN', sig });
            break;
          }
          sig.lastCheckedMs = bar.timeMs;
        }
        // Expiry check
        if (!sig._resolved && now > sig.expiryMs) {
          // Expired: score by where price sat relative to entry using MFE (informational R = 0)
          this._resolve(sig, 'EXPIRED', null, now, 0);
          events.push({ type: 'SIGNAL_EXPIRED', sig });
        }
      } catch (e) {
        // network hiccup — leave for next tick
      }
    }
    return events;
  }

  _resolve(sig, outcome, exitPrice, atMs, rMultiple) {
    sig._resolved = true;
    this.active = this.active.filter(a => a.id !== sig.id);
    this.resolved.unshift({
      ...sig,
      outcome,
      exitPrice,
      resolvedAt: atMs,
      rMultiple,
      durationH: (atMs - sig.time) / 3600000
    });
    if (this.resolved.length > 500) this.resolved.length = 500;
  }

  _matches(r, assetKey) {
    if (!assetKey) return true;
    return (r.asset || 'BTC') === assetKey;
  }

  stats(assetKey) {
    const res = this.resolved.filter(r => r.outcome !== 'EXPIRED' && this._matches(r, assetKey));
    const wins = res.filter(r => r.outcome === 'WIN');
    const losses = res.filter(r => r.outcome === 'LOSS');
    const n = res.length;
    const winRate = n ? wins.length / n * 100 : null;
    const cumR = res.reduce((a, r) => a + (r.rMultiple || 0), 0);
    const last20 = res.slice(0, 20);
    const last20WR = last20.length ? last20.filter(r => r.outcome === 'WIN').length / last20.length * 100 : null;
    const last20R = last20.reduce((a, r) => a + (r.rMultiple || 0), 0);

    const byTier = {};
    for (const tier of ['HIGH', 'MEDIUM']) {
      const t = res.filter(r => r.tier === tier);
      const tw = t.filter(r => r.outcome === 'WIN');
      byTier[tier] = {
        n: t.length,
        winRate: t.length ? tw.length / t.length * 100 : null,
        cumR: t.reduce((a, r) => a + (r.rMultiple || 0), 0)
      };
    }

    // Breakeven WR at 1.5R targets and 1R risk = 1/(1+1.5) = 40%
    const breakEvenWR = 100 / (1 + 1.5);

    // Kill criteria evaluation
    let killStatus = 'INSUFFICIENT_DATA';
    let killNote = `Need ${KILL_CRITERIA.minResolved}+ resolved signals to judge (have ${n}). Until then, treat every signal as unproven.`;
    if (n >= KILL_CRITERIA.minResolved) {
      const failWR = last20WR != null && last20WR < KILL_CRITERIA.minWinRatePct;
      const failR = last20R < KILL_CRITERIA.minCumulativeR;
      if (failWR && failR) {
        killStatus = 'KILL';
        killNote = `STOP TRADING THESE SIGNALS. Last 20: ${last20WR.toFixed(0)}% WR (< ${KILL_CRITERIA.minWinRatePct}%) and ${last20R.toFixed(1)}R cumulative (< 0). The engine is not working. Do not rationalize; do not increase size to recover.`;
      } else if (failWR || failR) {
        killStatus = 'WARNING';
        killNote = `Deteriorating. Last 20: ${last20WR?.toFixed(0)}% WR, ${last20R.toFixed(1)}R. One more bad stretch trips the kill criteria. Reduce size.`;
      } else {
        killStatus = 'OK';
        killNote = `Last 20: ${last20WR?.toFixed(0)}% WR, ${last20R >= 0 ? '+' : ''}${last20R.toFixed(1)}R cumulative. Above breakeven (${breakEvenWR.toFixed(0)}% at 1.5R targets). Keep size small; ${n} signals is still a modest sample.`;
      }
    }

    return {
      totalEmitted: this.resolved.length + this.active.length,
      activeCount: this.active.length,
      resolvedCount: n,
      expiredCount: this.resolved.filter(r => r.outcome === 'EXPIRED').length,
      wins: wins.length,
      losses: losses.length,
      winRate,
      breakEvenWR,
      cumulativeR: cumR,
      last20WR,
      last20R,
      byTier,
      killStatus,
      killNote,
      killCriteria: KILL_CRITERIA
    };
  }

  // Circuit breaker: after 3 consecutive losses, pause new signals for 12h.
  // Plain rationale: losing streaks are when both engines and humans do their
  // worst — either the market regime shifted, or tilt is setting in. Pausing
  // costs little and prevents the classic "revenge trade" spiral.
  circuitBreaker(assetKey) {
    const nonExpired = this.resolved.filter(r => r.outcome !== 'EXPIRED' && this._matches(r, assetKey));
    let consec = 0;
    let lastLossAt = null;
    for (const r of nonExpired) {
      if (r.outcome === 'LOSS') {
        consec++;
        if (!lastLossAt) lastLossAt = r.resolvedAt;
      } else break;
    }
    const COOLDOWN_MS = 12 * 3600 * 1000;
    const active = consec >= 3 && lastLossAt && (Date.now() < lastLossAt + COOLDOWN_MS);
    const until = active ? lastLossAt + COOLDOWN_MS : null;
    let note = null;
    if (active) {
      const mins = Math.max(0, Math.round((until - Date.now()) / 60000));
      note = `Cooling off: the last ${consec} signals in a row lost. New signals are paused for ${Math.floor(mins / 60)}h ${mins % 60}m — after a losing streak, the best trade is usually no trade.`;
    } else if (consec === 2) {
      note = `Two losses in a row. One more triggers a 12-hour cooldown.`;
    }
    return { active, consecutiveLosses: consec, until, note };
  }

  toJSON() {
    return { active: this.active, resolved: this.resolved };
  }
}

module.exports = { SignalTracker, KILL_CRITERIA };
