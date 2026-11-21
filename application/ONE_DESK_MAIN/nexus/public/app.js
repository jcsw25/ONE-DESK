// app.js — Luna Desk v3 dashboard.
// Zero external dependencies: the chart is drawn by hand on <canvas>.
// Math helpers are exported so they can be unit-tested in Node.

// ============================================================
// Pure helpers (node-testable)
// ============================================================
function chartEma(values, period) {
  if (!values || values.length < period) return new Array(values ? values.length : 0).fill(null);
  const k = 2 / (period + 1);
  const out = new Array(values.length).fill(null);
  let sum = 0;
  for (let i = 0; i < period; i++) sum += values[i];
  out[period - 1] = sum / period;
  for (let i = period; i < values.length; i++) out[i] = values[i] * k + out[i - 1] * (1 - k);
  return out;
}

// Price range for the visible window, including overlay lines and signal levels.
function computeRange(slice, extraLevels) {
  let min = Infinity, max = -Infinity;
  for (const b of slice) { if (b.low < min) min = b.low; if (b.high > max) max = b.high; }
  for (const v of (extraLevels || [])) {
    if (v == null || !isFinite(v)) continue;
    if (v < min) min = v; if (v > max) max = v;
  }
  if (!isFinite(min) || !isFinite(max) || max <= min) return null;
  const pad = (max - min) * 0.06;
  return { min: min - pad, max: max + pad };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { chartEma, computeRange };
}

// ============================================================
// Everything below only runs in the browser
// ============================================================
if (typeof document !== 'undefined') (function () {

const $ = id => document.getElementById(id);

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
const MODE_WORD = { MOMENTUM: 'Trend', MEAN_REVERT: 'Range', NO_TRADE: 'Aside' };
const ASSET_META = {
  BTC: { name: 'Bitcoin', icon: '₿', tv: 'BINANCE:BTCUSDT' },
  ETH: { name: 'Ethereum', icon: 'Ξ', tv: 'BINANCE:ETHUSDT' }
};

const TIER_WORD = { HIGH: 'Strong setup', MEDIUM: 'Decent setup' };


const money = n => (n < 0 ? '−$' : '+$') + Math.abs(n).toLocaleString(undefined, { maximumFractionDigits: 2, minimumFractionDigits: 2 });
const usd0 = n => '$' + Math.round(n).toLocaleString();
const px = n => n == null ? '—' : '$' + Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 });

const ui = {
  alertsOn: false,
  asset: 'BTC',
  lastSignalIds: { BTC: null, ETH: null },
  iv: '15m',
  settingsDebounce: null,
  lastState: null,
  bars: []
};

// ============================================================
// CHART — hand-drawn candles, no libraries
// ============================================================
const Chart = {
  canvas: null, ctx: null, tip: null,
  hoverIdx: null,
  slice: [], e50: [], e200: [],
  geom: null,

  init() {
    this.canvas = $('chartCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.tip = $('chartTip');
    const onMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.onHover(e.clientX - rect.left, e.clientY - rect.top);
    };
    this.canvas.addEventListener('mousemove', onMove);
    this.canvas.addEventListener('mouseleave', () => { this.hoverIdx = null; this.tip.style.display = 'none'; this.draw(); });
    window.addEventListener('resize', () => this.draw());
  },

  setData(bars) {
    ui.bars = bars || [];
    this.draw();
  },

  activeSignal() {
    const s = ui.lastState;
    if (!s) return null;
    const sig = (s.activeSignals && s.activeSignals[0]) || s.signal;
    if (!sig) return null;
    if (ui.iv !== '15m' && ui.iv !== '1h') return null; // levels only meaningful up close
    return sig;
  },

  draw() {
    const c = this.canvas, ctx = this.ctx;
    if (!c || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const cssW = c.clientWidth, cssH = c.clientHeight;
    if (!cssW || !cssH) return;
    if (c.width !== Math.round(cssW * dpr) || c.height !== Math.round(cssH * dpr)) {
      c.width = Math.round(cssW * dpr);
      c.height = Math.round(cssH * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const bars = ui.bars;
    ctx.font = '11px ui-monospace, Consolas, monospace';
    if (!bars || bars.length < 10) {
      ctx.fillStyle = '#626b78';
      ctx.fillText('Waiting for price data…', 16, 24);
      return;
    }

    // Layout
    const padL = 8, padR = 62, padT = 12, padB = 26;
    const plotW = cssW - padL - padR, plotH = cssH - padT - padB;
    const visible = Math.max(60, Math.min(bars.length, Math.floor(plotW / 7)));
    const slice = bars.slice(-visible);
    this.slice = slice;

    // Overlays computed on full data, aligned to slice
    const closes = bars.map(b => b.close);
    const e50full = chartEma(closes, 50), e200full = chartEma(closes, 200);
    const off = bars.length - visible;
    this.e50 = e50full.slice(off);
    this.e200 = e200full.slice(off);

    const sig = this.activeSignal();
    const extra = [];
    for (const v of this.e50) if (v != null) extra.push(v);
    for (const v of this.e200) if (v != null) extra.push(v);
    if (sig) extra.push(sig.entry, sig.stopLoss, sig.tp1, sig.tp2);
    const range = computeRange(slice, extra);
    if (!range) return;
    const y = p => padT + (range.max - p) / (range.max - range.min) * plotH;
    const step = plotW / visible;
    const x = i => padL + i * step + step / 2;
    this.geom = { padL, padR, padT, padB, plotW, plotH, step, y, x, range, visible };

    // Grid + price labels
    ctx.strokeStyle = 'rgba(41,48,59,0.7)';
    ctx.fillStyle = '#626b78';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const p = range.max - (range.max - range.min) * g / 4;
      const yy = Math.round(y(p)) + 0.5;
      ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + plotW, yy); ctx.stroke();
      ctx.fillText(Math.round(p).toLocaleString(), padL + plotW + 6, yy + 4);
    }

    // Time labels (~5)
    const tEvery = Math.ceil(visible / 5);
    ctx.fillStyle = '#626b78';
    for (let i = 0; i < visible; i += tEvery) {
      const d = new Date(slice[i].timeMs);
      const lbl = (ui.iv === '15m' || ui.iv === '1h')
        ? d.toTimeString().slice(0, 5)
        : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
      ctx.fillText(lbl, x(i) - 14, cssH - 8);
    }

    // EMA lines
    const drawLine = (arr, color) => {
      ctx.strokeStyle = color; ctx.lineWidth = 1.4;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < visible; i++) {
        if (arr[i] == null) continue;
        const xx = x(i), yy = y(arr[i]);
        if (!started) { ctx.moveTo(xx, yy); started = true; } else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
    };
    drawLine(this.e200, '#ff2e88');
    drawLine(this.e50, '#5cc8de');

    // Candles
    const bodyW = Math.max(2, step * 0.62);
    for (let i = 0; i < visible; i++) {
      const b = slice[i];
      const up = b.close >= b.open;
      const col = up ? '#3ddc84' : '#ff5d6e';
      const cx = x(i);
      ctx.strokeStyle = col; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx, y(b.high)); ctx.lineTo(cx, y(b.low)); ctx.stroke();
      ctx.fillStyle = col;
      const yo = y(b.open), yc = y(b.close);
      ctx.fillRect(cx - bodyW / 2, Math.min(yo, yc), bodyW, Math.max(1, Math.abs(yc - yo)));
    }

    // Signal level lines
    if (sig) {
      const lvl = (p, color, label) => {
        if (p < range.min || p > range.max) return;
        const yy = Math.round(y(p)) + 0.5;
        ctx.strokeStyle = color; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + plotW, yy); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = color;
        ctx.fillText(label, padL + 4, yy - 4);
      };
      lvl(sig.entry, '#f5b352', 'entry ' + Math.round(sig.entry).toLocaleString());
      lvl(sig.stopLoss, '#ff5d6e', 'get out ' + Math.round(sig.stopLoss).toLocaleString());
      lvl(sig.tp1, '#3ddc84', 'target 1');
      lvl(sig.tp2, '#3ddc84', 'target 2');
    }

    // Last price marker
    const last = slice[visible - 1];
    const lp = last.close;
    const yy = Math.round(y(lp)) + 0.5;
    ctx.strokeStyle = 'rgba(233,231,226,0.45)'; ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.moveTo(padL, yy); ctx.lineTo(padL + plotW, yy); ctx.stroke();
    ctx.setLineDash([]);
    const chipCol = last.close >= last.open ? '#3ddc84' : '#ff5d6e';
    ctx.fillStyle = chipCol;
    ctx.fillRect(padL + plotW + 2, yy - 9, padR - 4, 18);
    ctx.fillStyle = '#0e1116';
    ctx.fillText(Math.round(lp).toLocaleString(), padL + plotW + 7, yy + 4);

    // Crosshair
    if (this.hoverIdx != null && this.hoverIdx >= 0 && this.hoverIdx < visible) {
      const i = this.hoverIdx;
      ctx.strokeStyle = 'rgba(154,162,173,0.4)';
      ctx.beginPath(); ctx.moveTo(x(i), padT); ctx.lineTo(x(i), padT + plotH); ctx.stroke();
    }
  },

  onHover(mx, my) {
    if (!this.geom || !this.slice.length) return;
    const { padL, plotW, step, visible } = this.geom;
    if (mx < padL || mx > padL + plotW) { this.hoverIdx = null; this.tip.style.display = 'none'; this.draw(); return; }
    const i = Math.max(0, Math.min(visible - 1, Math.floor((mx - padL) / step)));
    this.hoverIdx = i;
    const b = this.slice[i];
    const d = new Date(b.timeMs);
    const when = d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' ' + d.toTimeString().slice(0, 5);
    this.tip.innerHTML = `<b>${when}</b><br>Open ${Math.round(b.open).toLocaleString()} · High ${Math.round(b.high).toLocaleString()}<br>Low ${Math.round(b.low).toLocaleString()} · Close ${Math.round(b.close).toLocaleString()}`;
    this.tip.style.display = 'block';
    const rect = this.canvas.getBoundingClientRect();
    const tipW = this.tip.offsetWidth || 150;
    this.tip.style.left = Math.min(mx + 14, rect.width - tipW - 6) + 'px';
    this.tip.style.top = Math.max(6, my - 20) + 'px';
    this.draw();
  }
};


// ============================================================
// TradingView (primary) with automatic fallback to built-in chart
// ============================================================
const TV_IV = { '15m': '15', '1h': '60', '4h': '240', '1d': 'D' };
ui.chartMode = 'tv';
ui.tvLoaded = false;
ui.tvFailed = false;

function setChartMode(mode) {
  ui.chartMode = mode;
  document.querySelectorAll('.cmode').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
  $('tvChart').style.display = mode === 'tv' ? '' : 'none';
  $('levelsWrap').style.display = mode === 'levels' ? '' : 'none';
  $('levelsLegend').style.display = mode === 'levels' ? '' : 'none';
  if (mode === 'levels') { loadChart(); }
  else mountTradingView();
}

function tvFail(msg) {
  if (ui.tvFailed) return;
  ui.tvFailed = true;
  $('tvNote').style.display = '';
  $('tvNote').textContent = msg || "TradingView couldn't load on this network — showing the built-in chart instead (it has your signal lines anyway).";
  setChartMode('levels');
}

function mountTradingView() {
  const holder = $('tvChart');
  if (ui.tvFailed) { setChartMode('levels'); return; }
  holder.innerHTML = '';
  const build = () => {
    try {
      new TradingView.widget({
        container_id: 'tvChart',
        symbol: ASSET_META[ui.asset].tv,
        interval: TV_IV[ui.iv] || '15',
        theme: 'dark',
        style: '1',
        autosize: true,
        timezone: 'Etc/UTC',
        allow_symbol_change: false,
        hide_top_toolbar: false,
        withdateranges: true
      });
      ui.tvLoaded = true;
    } catch (e) { tvFail(); }
  };
  if (window.TradingView && window.TradingView.widget) { build(); return; }
  const s = document.createElement('script');
  s.src = 'https://s3.tradingview.com/tv.js';
  s.onload = () => { build(); };
  s.onerror = () => tvFail();
  document.head.appendChild(s);
  setTimeout(() => { if (!ui.tvLoaded && !ui.tvFailed) tvFail(); }, 5000);
}

document.querySelectorAll('.cmode').forEach(b => b.addEventListener('click', () => {
  ui.tvFailed = false; $('tvNote').style.display = 'none';
  setChartMode(b.dataset.mode);
}));

async function loadChart() {
  try {
    const r = await fetch('/api/klines/' + ui.asset + '/' + ui.iv);
    const k = await r.json();
    if (Array.isArray(k) && k.length) Chart.setData(k);
  } catch (e) { /* retry next cycle */ }
}

document.querySelectorAll('.tf').forEach(t => t.addEventListener('click', () => {
  document.querySelectorAll('.tf').forEach(x => x.classList.remove('active'));
  t.classList.add('active');
  ui.iv = t.dataset.iv;
  if (ui.chartMode === 'tv' && !ui.tvFailed) mountTradingView();
  else loadChart();
}));

// ============================================================
// Alerts
// ============================================================
$('alertToggle').addEventListener('click', async () => {
  if (!ui.alertsOn) {
    if ('Notification' in window && Notification.permission !== 'granted') await Notification.requestPermission();
    ui.alertsOn = true;
    $('alertToggle').textContent = '🔔 Alerts on';
    $('alertToggle').classList.add('on');
  } else {
    ui.alertsOn = false;
    $('alertToggle').textContent = '🔔 Alerts off';
    $('alertToggle').classList.remove('on');
  }
});

function fireAlert(sig) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.frequency.value = sig.dir === 'long' ? 880 : 440;
    g.gain.setValueAtTime(0.15, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    o.start(); o.stop(ctx.currentTime + 0.6);
  } catch (e) {}
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(`${TIER_WORD[sig.tier] || sig.tier}: ${sig.dir === 'long' ? 'BUY' : 'SELL'} — ${sig.assetName || ASSET_META[ui.asset].name}`, {
      body: `Around ${px(sig.entry)} · get out at ${px(sig.stopLoss)} · target ${px(sig.tp1)}`
    });
  }
}

// ============================================================
// Settings + calculator
// ============================================================
['rAccount', 'rRisk', 'rLev'].forEach(id => {
  $(id).addEventListener('input', () => {
    clearTimeout(ui.settingsDebounce);
    ui.settingsDebounce = setTimeout(async () => {
      await fetch('/api/settings', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ accountUsd: +$('rAccount').value, riskPct: +$('rRisk').value, leverage: +$('rLev').value })
      });
      refresh();
    }, 400);
  });
});

async function renderRisk(signal) {
  const host = $('riskOutput');
  if (!signal) {
    host.innerHTML = '<div class="empty">Sizing appears here when a signal is live.</div>';
    return;
  }
  try {
    const r = await fetch('/api/position-size', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entry: signal.entry, stopLoss: signal.stopLoss, dir: signal.dir })
    });
    const p = await r.json();
    if (p.error) { host.innerHTML = `<div class="warn">${p.error}</div>`; return; }
    host.innerHTML = `
      <div class="co"><span>Trade size</span><b class="num">${p.sizeBtc.toFixed(5)} BTC (~${usd0(p.notionalUsd)})</b></div>
      <div class="co"><span>Money set aside (margin)</span><b class="num">${usd0(p.marginUsd)}</b></div>
      <div class="co"><span>If the stop hits, you lose</span><b class="num" style="color:var(--red)">−$${p.riskUsd.toFixed(2)}</b></div>
      <div class="co"><span>If Target 1 / Target 2 hits</span><b class="num" style="color:var(--green)">+$${p.gainAtTp1.toFixed(2)} / +$${p.gainAtTp2.toFixed(2)}</b></div>
      <div class="co"><span>Forced-close price ≈</span><b class="num" style="color:${p.liqBeforeStop ? 'var(--red)' : 'var(--text)'}">${px(p.liqPrice)} (${p.liqDistPct.toFixed(1)}% away)</b></div>
      ${(p.warnings || []).map(w => `<div class="warn">⚠ ${w}</div>`).join('')}
    `;
  } catch (e) {
    host.innerHTML = '<div class="empty">Sizing unavailable right now.</div>';
  }
}

// ============================================================
// Renderers
// ============================================================
function renderHeader(s) {
  $('hdrPrice').textContent = s.price ? '$' + s.price.toLocaleString(undefined, { maximumFractionDigits: 0 }) : '—';
  const el = $('hdrStatus');
  const healthy = !s.dataStale && s.lastTickAt && (Date.now() - s.lastTickAt < (s.scanSeconds + 60) * 1000);
  let dot, txt;
  if (s.mock) { dot = 'var(--amber)'; txt = 'Demo data (practice mode)'; }
  else if (s.bootErrors && Object.keys(s.bootErrors).length && !s.price) { dot = 'var(--red)'; txt = 'Trouble reaching the exchange'; }
  else if (healthy && s.bootErrors && Object.keys(s.bootErrors).length) { dot = 'var(--amber)'; txt = 'Live — some feeds down'; }
  else if (healthy) { dot = 'var(--green)'; txt = 'Live'; }
  else { dot = 'var(--red)'; txt = 'Trouble reaching the exchange'; }
  el.innerHTML = `<span class="sdot" style="background:${dot}"></span>${txt}`;
  $('hdrChecked').textContent = s.lastTickAt ? `last check ${Math.max(0, Math.round((Date.now() - s.lastTickAt) / 1000))}s ago` : 'last check —';
}

function renderNarrative(n) {
  if (!n) return;
  $('mindHeadline').textContent = n.headline || '—';
  const lean = n.lean || 0;
  $('leanNeedle').style.left = ((lean + 100) / 2) + '%';
  $('leanNeedle').style.background = Math.abs(lean) < 8 ? 'var(--dim)' : lean > 0 ? 'var(--green)' : 'var(--red)';
  const a = Math.abs(lean);
  const txt = a < 8 ? 'Not leaning either way' : `Leaning ${lean > 0 ? 'UP' : 'DOWN'} — ${a < 20 ? 'slightly' : a < 40 ? 'moderately' : 'strongly'}`;
  $('leanText').textContent = txt;
  $('leanText').style.color = a < 8 ? 'var(--dim)' : lean > 0 ? 'var(--green)' : 'var(--red)';

  $('mindStory').innerHTML = (n.story || []).map(p => `<p>${p}</p>`).join('');

  const w = $('mindWaiting');
  if (n.waitingFor) { w.style.display = ''; w.innerHTML = `<b>WHAT I'M WAITING FOR</b><div>${n.waitingFor}</div>`; }
  else w.style.display = 'none';

  const plan = $('mindPlan');
  if (n.plan) {
    plan.style.display = '';
    plan.innerHTML = `<b>${n.plan.title}</b>` + n.plan.lines.map(l => `<div class="plan-line">▸ ${l}</div>`).join('');
  } else plan.style.display = 'none';

  const rec = $('mindRecord');
  if (n.recordLine) { rec.style.display = ''; rec.textContent = n.recordLine; } else rec.style.display = 'none';
  $('mindBottom').textContent = n.bottomLine || '';
}

function renderBreaker(b) {
  const el = $('breakerBanner');
  if (b?.active) { el.style.display = ''; el.textContent = '⏸ ' + b.note; }
  else if (b?.note) { el.style.display = ''; el.textContent = '⚠ ' + b.note; }
  else el.style.display = 'none';
}

function renderBoard(s) {
  const v = $('boardVerdict'), tierEl = $('boardTier'), body = $('boardBody');
  const sig = s.signal;
  const rUsd = riskUsdOf(s);

  // lean one-liner
  const lean = s.narrative?.lean || 0;
  const la = Math.abs(lean);
  $('boardLean').textContent = la < 8 ? 'Not leaning either way yet'
    : `Leaning ${lean > 0 ? 'UP' : 'DOWN'} — ${la < 20 ? 'slightly' : la < 40 ? 'moderately' : 'strongly'}`;
  $('boardLean').style.color = la < 8 ? 'var(--dim)' : lean > 0 ? 'var(--green)' : 'var(--red)';

  if (s.breaker?.active) {
    v.textContent = 'PAUSED';
    v.className = 'board-verdict wait';
    tierEl.innerHTML = '';
    body.innerHTML = `<div class="board-wait">${s.breaker.note}</div>`;
    renderRisk(null);
    return;
  }

  if (sig) {
    const isBuy = sig.dir === 'long';
    v.textContent = isBuy ? 'BUY' : 'SELL';
    v.className = 'board-verdict ' + (isBuy ? 'buy' : 'sell');
    tierEl.innerHTML = `<span class="tier-chip ${sig.tier}">${TIER_WORD[sig.tier] || sig.tier}</span>`;
    const rowsHtml = `
      <div class="board-rows">
        <div class="brow"><span>Get in around</span><b class="num">${px(sig.entry)}</b></div>
        <div class="brow"><span>Get out if it reaches</span><b class="num" style="color:var(--red)">${px(sig.stopLoss)}</b></div>
        <div class="brow"><span>Take profit at</span><b class="num" style="color:var(--green)">${px(sig.tp1)}</b><span class="dim">then ${px(sig.tp2)}</span></div>
      </div>
      <div class="board-money">At your settings: risk <b class="num">$${rUsd.toFixed(2)}</b> to make <b class="num" style="color:var(--green)">$${(rUsd * 1.5).toFixed(2)}</b> at the first target.</div>
      <div class="board-why">${(sig.components || []).slice(0, 2).map(c => `<span class="whychip">${FRIENDLY[c.name] || c.name}</span>`).join('')}<span class="dim" style="font-size:12.5px">— full reasons below</span></div>
      <div class="dies" style="margin-top:10px"><b>WHERE THIS IDEA DIES</b><br>${sig.invalidation}</div>
      <div class="honesty">${sig.honesty}</div>
    `;
    body.innerHTML = rowsHtml;
    if (sig.id !== ui.lastSignalIds[ui.asset]) {
      ui.lastSignalIds[ui.asset] = sig.id;
      if (ui.alertsOn) fireAlert(sig);
    }
    renderRisk(sig);
  } else {
    v.textContent = 'WAIT';
    v.className = 'board-verdict wait';
    tierEl.innerHTML = '';
    let reason = '';
    if (s.watching) reason = s.watching.note;
    else if (s.noTradeReason) reason = s.noTradeReason;
    else reason = 'Nothing worth acting on right now.';
    body.innerHTML = `<div class="board-wait">${reason}</div><div class="dim" style="font-size:13px;margin-top:8px">Doing nothing is a decision too — most of the time it's the right one.</div>`;
    renderRisk(null);
  }
}

function riskUsdOf(s) {
  const st = s.settings || { accountUsd: 1000, riskPct: 1 };
  return st.accountUsd * st.riskPct / 100;
}

function renderPerf(s) {
  const stats = s.stats;
  if (!stats) return;
  const kb = $('killBanner');
  kb.textContent = stats.killNote;
  kb.className = 'banner ' + (stats.killStatus === 'OK' ? 'ok' : stats.killStatus === 'WARNING' ? 'warning' : stats.killStatus === 'KILL' ? 'kill' : 'insufficient');

  const rUsd = riskUsdOf(s);
  const resultUsd = (stats.cumulativeR || 0) * rUsd;
  const wr = stats.winRate;
  $('perfTiles').innerHTML = `
    <div class="tile"><span>Signals scored</span><b class="num">${stats.resolvedCount}</b><small>${stats.wins} won · ${stats.losses} lost${stats.expiredCount ? ` · ${stats.expiredCount} timed out` : ''}</small></div>
    <div class="tile"><span>Win rate</span><b class="num" style="color:${wr == null ? 'var(--text)' : wr >= 40 ? 'var(--green)' : 'var(--red)'}">${wr != null ? wr.toFixed(0) + '%' : '—'}</b><small>needs 40%+ to profit</small></div>
    <div class="tile"><span>Result so far</span><b class="num" style="color:${resultUsd >= 0 ? 'var(--green)' : 'var(--red)'}">${stats.resolvedCount ? money(resultUsd) : '—'}</b><small>if you'd risked $${rUsd.toFixed(0)} each</small></div>
    <div class="tile"><span>Last 20 signals</span><b class="num">${stats.last20WR != null ? stats.last20WR.toFixed(0) + '%' : '—'}</b><small>recent form</small></div>
    <div class="tile"><span>Tracking now</span><b class="num">${stats.activeCount}</b><small>waiting on a result</small></div>
    <div class="tile"><span>Strong-setup record</span><b class="num">${stats.byTier.HIGH.n ? stats.byTier.HIGH.winRate.toFixed(0) + '%' : '—'}</b><small>${stats.byTier.HIGH.n} signal${stats.byTier.HIGH.n === 1 ? '' : 's'}</small></div>
  `;
}

function renderLists(s) {
  const rUsd = riskUsdOf(s);
  const active = s.activeSignals || [], resolved = s.recentResolved || [];
  $('activeCount').textContent = active.length ? `— ${active.length} live` : '';
  const a = $('activeSignals');
  a.innerHTML = active.length ? active.map(x => `
    <div class="sitem">
      <div class="sitem-top">
        <span class="sdir ${x.dir}">${x.dir === 'long' ? '▲ Buy' : '▼ Sell'}</span>
        <span class="stier">${TIER_WORD[x.tier] || x.tier}</span>
        <span class="sout TRACKING">watching…</span>
        <button class="sdismiss" data-dismiss="${x.id}" title="Remove — I didn't take this trade">✕</button>
      </div>
      <div class="smeta">in ${px(x.entry)} · out at ${px(x.stopLoss)} · target ${px(x.tp1)} · best so far ${(x.maxFavorablePct ?? 0).toFixed(2)}% / worst ${(x.maxAdversePct ?? 0).toFixed(2)}%</div>
    </div>`).join('') : '<div class="empty">None yet. New signals land here and get scored automatically at the target or the stop.</div>';

  a.querySelectorAll('[data-dismiss]').forEach(b => b.addEventListener('click', async () => {
    await fetch('/api/signal/' + b.dataset.dismiss + '/dismiss', { method: 'POST' });
    refresh();
  }));

  const r = $('resolvedSignals');
  r.innerHTML = resolved.length ? resolved.map(x => {
    const out = x.outcome === 'WIN' ? `Won ${money(x.rMultiple * rUsd)}` : x.outcome === 'LOSS' ? `Lost ${money(x.rMultiple * rUsd)}` : 'Timed out';
    return `
    <div class="sitem">
      <div class="sitem-top">
        <span class="sdir ${x.dir}">${x.dir === 'long' ? '▲ Buy' : '▼ Sell'}</span>
        <span class="stier">${TIER_WORD[x.tier] || x.tier}</span>
        <span class="sout ${x.outcome}">${out}</span>
      </div>
      <div class="smeta">${new Date(x.time).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} · in ${px(x.entry)} → ${x.exitPrice ? px(x.exitPrice) : '—'} · ${x.durationH?.toFixed(1)}h</div>
    </div>`;
  }).join('') : '<div class="empty">Nothing finished yet. The record builds here — wins AND losses.</div>';
}

function renderIngredients(cl, cs) {
  if (!cl || !cs) return;
  $('ingredients').innerHTML = Object.keys(FRIENDLY).map(key => {
    const L = cl[key] || { score: 0 }, S = cs[key] || { score: 0 };
    const pill = (v, side) => `<span class="pill ${side} ${v >= 60 ? 'hot' : v >= 40 ? 'warm' : ''}">${side === 'up' ? '↑' : '↓'} ${v}</span>`;
    const stronger = (S.score || 0) > (L.score || 0) ? S : L;
    const arrow = stronger === S && (S.score || 0) >= 40 ? '↓ ' : stronger === L && (L.score || 0) >= 40 ? '↑ ' : '';
    return `<div class="ing">
      <div class="ing-head"><span class="ing-name">${FRIENDLY[key]}</span><span class="pills">${pill(L.score || 0, 'up')}${pill(S.score || 0, 'down')}</span></div>
      <div class="ing-note">${arrow}${stronger.note || '—'}</div>
    </div>`;
  }).join('');
}

function renderGauges(deriv, seeded) {
  const host = $('gaugeBox');
  if (!deriv) { host.innerHTML = '<div class="empty">No data.</div>'; return; }
  const apr = deriv.funding != null ? (deriv.funding * 3 * 365 * 100) : null;
  const basis = (deriv.markPrice && deriv.indexPrice) ? ((deriv.markPrice - deriv.indexPrice) / deriv.indexPrice * 100) : null;
  const nextMin = deriv.nextFundingTime ? Math.max(0, Math.round((deriv.nextFundingTime - Date.now()) / 60000)) : null;
  host.innerHTML = `
    <div class="grow"><span>Crowd fee (funding, per 8h)</span><b class="num" style="color:${deriv.funding > 0 ? 'var(--green)' : 'var(--red)'}">${deriv.funding != null ? (deriv.funding * 100).toFixed(4) + '%' : '—'}${apr != null ? ` (≈${apr.toFixed(0)}%/yr)` : ''}</b></div>
    <div class="grow"><span>Next fee payment</span><b class="num">${nextMin != null ? 'in ' + nextMin + ' min' : '—'}</b></div>
    <div class="grow"><span>Futures vs fair value</span><b class="num">${basis != null ? (basis >= 0 ? '+' : '') + basis.toFixed(3) + '%' : '—'}</b></div>
    <div class="grow"><span>Open bets (open interest)</span><b class="num">${deriv.oi != null ? Math.round(deriv.oi).toLocaleString() + ' BTC' : '—'}</b></div>
    <div class="grow"><span>Retail longs per short</span><b class="num">${deriv.longShort != null ? deriv.longShort.toFixed(2) : '—'}</b></div>
  `;
  if (seeded) $('seedInfo').textContent = `· history loaded: ${seeded.fundingSamples} fee samples, ${seeded.oiSamples} open-interest, ${seeded.lsSamples} positioning`;
}

function renderLiq(liq) {
  const host = $('liqBox');
  if (!liq) { host.innerHTML = '<div class="empty">No data.</div>'; return; }
  const stTxt = liq.status === 'connected' ? '● Live' : liq.status === 'ws-missing' ? 'Module missing' : liq.status === 'offline' ? 'Offline (will keep retrying)' : liq.status;
  host.innerHTML = `
    <div class="grow"><span>Feed</span><b style="color:${liq.status === 'connected' ? 'var(--green)' : 'var(--mute)'}">${stTxt}</b></div>
    <div class="grow"><span>Longs force-closed (last 15 min)</span><b class="num" style="color:var(--red)">$${((liq.last15m?.longUsd || 0) / 1000).toFixed(0)}k</b></div>
    <div class="grow"><span>Shorts squeezed (last 15 min)</span><b class="num" style="color:var(--green)">$${((liq.last15m?.shortUsd || 0) / 1000).toFixed(0)}k</b></div>
    <div class="empty" style="margin-top:6px">Bursts of forced closures often mark short-term turning points — the engine watches for top-10% spikes.</div>
  `;
}

function renderLog(hist) {
  const host = $('actLog');
  if (!hist || !hist.length) { host.innerHTML = '<div class="empty">Waiting for the first check…</div>'; return; }
  host.innerHTML = hist.map(h => {
    const t = new Date(h.time).toTimeString().slice(0, 8);
    const mw = MODE_WORD[h.mode] || '—';
    const arrow = h.mode === 'MOMENTUM' ? (h.trend === 'BULL' ? ' ↑' : ' ↓') : '';
    const mc = h.mode === 'MOMENTUM' ? (h.trend === 'BULL' ? 'var(--green)' : 'var(--red)') : h.mode === 'MEAN_REVERT' ? 'var(--cyan)' : 'var(--mute)';
    const msg = h.signalTier
      ? `<span class="log-sig">${h.signalTier} ${h.signalDir === 'long' ? 'BUY' : 'SELL'} signal${h.breakerActive ? ' (held back — cooling off)' : ''}</span>`
      : (h.watching || h.noTradeReason || '');
    return `<div class="log-row">
      <span class="num mute">${t}</span>
      <span class="log-mode" style="color:${mc}">${mw}${arrow}</span>
      <span class="num dim">${h.price ? Math.round(h.price).toLocaleString() : '—'}</span>
      <span class="log-msg">${msg}</span>
    </div>`;
  }).join('');
}

// ============================================================
// Historical test
// ============================================================
document.querySelectorAll('.btp').forEach(b => b.addEventListener('click', () => {
  $('btStart').value = b.dataset.start;
  $('btEnd').value = b.dataset.end;
}));

$('btRun').addEventListener('click', async () => {
  $('btRun').disabled = true;
  $('btProgress').style.display = '';
  $('btResults').style.display = 'none';
  $('btProgressMsg').textContent = 'Starting…';
  $('btProgressFill').style.width = '0%';
  try {
    const r = await fetch('/api/backtest/start', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ startDate: $('btStart').value, endDate: $('btEnd').value, asset: (document.querySelector('.basset.active')?.dataset.basset) || 'BTC' })
    });
    const { jobId, error } = await r.json();
    if (error) throw new Error(error);
    while (true) {
      await new Promise(res => setTimeout(res, 700));
      const sr = await fetch('/api/backtest/status/' + jobId);
      const job = await sr.json();
      if (job.phase === 'fetching') { $('btProgressMsg').textContent = job.message; $('btProgressFill').style.width = '8%'; }
      else if (job.phase === 'simulating') {
        const pct = job.total ? job.current / job.total * 100 : 0;
        $('btProgressMsg').textContent = `Replaying history… ${pct.toFixed(0)}%`;
        $('btProgressFill').style.width = (8 + pct * 0.88) + '%';
      } else if (job.phase === 'analyzing') { $('btProgressMsg').textContent = job.message || 'Scoring…'; $('btProgressFill').style.width = '97%'; }
      else if (job.phase === 'done') { renderBacktest(job.result); fetch('/api/backtest/' + jobId, { method: 'DELETE' }); break; }
      else if (job.phase === 'error') throw new Error(job.error);
    }
  } catch (e) {
    $('btResults').style.display = '';
    $('btResults').innerHTML = `<div class="warn">The test hit a problem: ${e.message}</div>`;
  } finally {
    $('btRun').disabled = false;
    $('btProgress').style.display = 'none';
  }
});

function btTable(title, rows) {
  if (!rows || !rows.length) return '';
  return `<div><div class="bt-tbl-title">${title}</div>
    <table class="bt"><thead><tr><th></th><th>Signals</th><th>Win %</th><th>Result (R)</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${r.key}</td><td class="num">${r.n}</td><td class="num">${r.wr.toFixed(0)}%</td><td class="num" style="color:${r.cumR >= 0 ? 'var(--green)' : 'var(--red)'}">${r.cumR >= 0 ? '+' : ''}${r.cumR.toFixed(1)}</td></tr>`).join('')}
    </tbody></table></div>`;
}

function renderBacktest(res) {
  const host = $('btResults');
  host.style.display = '';
  const s = res.stats;
  const good = s.cumR > 0;
  host.innerHTML = `
    <div class="bt-headline" style="border-color:${good ? 'var(--green)' : 'var(--red)'}">
      <div class="bt-big num" style="color:${good ? 'var(--green)' : 'var(--red)'}">$10,000 → ${usd0(s.finalDollar)}</div>
      <div class="dim">${res.range.label} · risking 1% per signal · ${s.resolvedCount} signals scored (${s.wins} won / ${s.losses} lost${s.expiredCount ? ` / ${s.expiredCount} timed out` : ''}) · win rate ${s.winRate != null ? s.winRate.toFixed(0) + '%' : '—'} (needs 40%)</div>
      <div class="dim">Total: ${s.cumR >= 0 ? '+' : ''}${s.cumR.toFixed(1)}R — meaning: risking $100 per signal ≈ ${money(s.cumR * 100)}</div>
    </div>
    <div class="bt-verdict">${res.verdict.map(v => `<p>${v}</p>`).join('')}</div>
    <canvas id="btvEquity"></canvas>
    <div class="bt-tables">
      ${btTable('By confidence', res.byTier)}
      ${btTable('By direction', res.byDir)}
      ${btTable('By mode', res.byMode)}
      ${btTable('By time of day', res.bySession)}
    </div>
    ${btTable('Month by month', res.byMonth)}
    <div class="bt-caveats"><b>READ THIS PART</b><ul>${res.caveats.map(c => `<li>${c}</li>`).join('')}</ul></div>
  `;
  drawEquity(res.equityR);
}

function drawEquity(eq) {
  const c = document.getElementById('btvEquity');
  if (!c || !eq || eq.length < 2) { if (c) c.style.display = 'none'; return; }
  const dpr = window.devicePixelRatio || 1;
  const cssW = c.clientWidth, cssH = c.clientHeight || 150;
  c.width = cssW * dpr; c.height = cssH * dpr;
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);
  const vals = eq.map(e => e.r);
  const min = Math.min(0, ...vals), max = Math.max(0, ...vals);
  const range = max - min || 1;
  const yOf = v => cssH - 18 - ((v - min) / range) * (cssH - 32);
  ctx.strokeStyle = 'rgba(98,107,120,0.5)'; ctx.setLineDash([4, 4]);
  ctx.beginPath(); ctx.moveTo(34, yOf(0)); ctx.lineTo(cssW - 8, yOf(0)); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = vals[vals.length - 1] >= 0 ? '#3ddc84' : '#ff5d6e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  eq.forEach((e, i) => {
    const x = 34 + (i / (eq.length - 1)) * (cssW - 44);
    const y = yOf(e.r);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.fillStyle = '#626b78'; ctx.font = '11px ui-monospace, Consolas, monospace';
  ctx.fillText(max.toFixed(0) + 'R', 4, 14);
  ctx.fillText(min.toFixed(0) + 'R', 4, cssH - 6);
}



// ============================================================
// Asset switching + other-asset strip
// ============================================================
function setAsset(k) {
  if (!ASSET_META[k] || ui.asset === k) return;
  ui.asset = k;
  document.querySelectorAll('.asset').forEach(b => b.classList.toggle('active', b.dataset.asset === k));
  ui.tvFailed = false; $('tvNote').style.display = 'none';
  if (ui.chartMode === 'tv') mountTradingView(); else loadChart();
  ui.askHistory = [];
  refresh();
}
document.querySelectorAll('.asset').forEach(b => b.addEventListener('click', () => setAsset(b.dataset.asset)));
document.querySelectorAll('.basset').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('.basset').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
}));

function renderOthers(others) {
  const el = $('otherStrip');
  if (!others || !others.length) { el.style.display = 'none'; return; }
  const o = others[0];
  el.style.display = '';
  const meta = ASSET_META[o.key] || { icon: '', name: o.key };
  const leanTxt = Math.abs(o.lean || 0) < 8 ? 'no lean' : (o.lean > 0 ? 'leaning up' : 'leaning down');
  el.innerHTML = `<span class="dim">${meta.icon} ${meta.name}:</span>
    <span class="os-verdict ${o.verdict}">${o.verdict}</span>
    <span class="dim">${o.price ? '$' + Math.round(o.price).toLocaleString() : ''} · ${leanTxt}${o.tier ? ' · ' + (TIER_WORD[o.tier] || o.tier) : ''}</span>
    <span class="mute" style="margin-left:auto">tap to switch →</span>`;
  el.onclick = () => setAsset(o.key);
  // Cross-asset alert: a NEW signal on the asset you're not looking at
  if (o.signalId && o.signalId !== ui.lastSignalIds[o.key]) {
    ui.lastSignalIds[o.key] = o.signalId;
    if (ui.alertsOn) fireAlert({ dir: o.dir, tier: o.tier, entry: o.entry, stopLoss: o.stopLoss, tp1: o.tp1, assetName: meta.name });
  }
}

// ============================================================
// Ask Claude (user's own API key; stored server-side on their machine)
// ============================================================
ui.askHistory = [];

function askAppend(role, text) {
  const log = $('askLog');
  const div = document.createElement('div');
  div.className = 'ask-msg ' + role;
  div.textContent = text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}

$('askSaveKey').addEventListener('click', async () => {
  const k = $('askKey').value.trim();
  await fetch('/api/settings', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ anthropicKey: k })
  });
  $('askKey').value = '';
  refresh();
});

async function askClaude(q) {
  if (!q) return;
  askAppend('user', q);
  askAppend('assistant', '…thinking');
  const thinkingEl = $('askLog').lastChild;
  try {
    const r = await fetch('/api/ask', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: q, history: ui.askHistory, asset: ui.asset })
    });
    const j = await r.json();
    if (j.error) { thinkingEl.textContent = '⚠ ' + j.error; thinkingEl.classList.add('err'); return; }
    thinkingEl.textContent = j.text;
    ui.askHistory.push({ role: 'user', content: q }, { role: 'assistant', content: j.text });
    if (ui.askHistory.length > 12) ui.askHistory = ui.askHistory.slice(-12);
  } catch (e) {
    thinkingEl.textContent = '⚠ Could not reach the terminal server.';
    thinkingEl.classList.add('err');
  }
}

$('askBtn').addEventListener('click', () => { const q = $('askInput').value.trim(); $('askInput').value = ''; askClaude(q); });
$('askInput').addEventListener('keydown', e => { if (e.key === 'Enter') { const q = $('askInput').value.trim(); $('askInput').value = ''; askClaude(q); } });
document.querySelectorAll('.apreset').forEach(b => b.addEventListener('click', () => askClaude(b.textContent)));

// ============================================================
// Main poll
// ============================================================
async function refresh() {
  try {
    const r = await fetch('/api/state?asset=' + ui.asset);
    const s = await r.json();
    ui.lastState = s;
    renderHeader(s);
    renderNarrative(s.narrative);
    renderBreaker(s.breaker);
    renderBoard(s);
    renderOthers(s.others);
    renderPerf(s);
    renderLists(s);
    renderIngredients(s.componentsLong, s.componentsShort);
    renderGauges(s.deriv, s.seededContext);
    renderLiq(s.liq);
    renderLog(s.evalHistory);
    if (s.version) $('verTag').textContent = s.version;
    $('keyStatus').textContent = s.hasClaudeKey
      ? '✓ Key saved on this machine. Ask away — Claude sees the live terminal snapshot.'
      : 'No key saved yet. Paste one above to enable — it never leaves your computer.';
    Chart.draw(); // repaint (signal levels / latest bar)
    if (document.activeElement?.tagName !== 'INPUT' && s.settings) {
      $('rAccount').value = s.settings.accountUsd;
      $('rRisk').value = s.settings.riskPct;
      $('rLev').value = s.settings.leverage;
    }
  } catch (e) { /* server restarting; retry */ }
}

// ============================================================
// Boot
// ============================================================
Chart.init();
setChartMode('tv');
loadChart(); // pre-warm built-in data for instant fallback / levels tab
refresh();
setInterval(refresh, 5000);
setInterval(loadChart, 20000);

})();
