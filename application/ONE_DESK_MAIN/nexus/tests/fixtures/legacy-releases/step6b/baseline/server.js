// server.js — Luna Desk (multi-asset: BTC + ETH)
// One engine, run per asset every 30s. Per-asset narratives, breakers,
// scoreboards, liquidation feeds. Shared tracker with asset-tagged signals.

const express = require('express');
const path = require('path');
const marketData = require('./dataSource');
const engine = require('./signalEngine');
const narrator = require('./narrator');
const liqFactory = require('./liquidationStream');
const { SignalTracker } = require('./signalTracker');
const { computePosition } = require('./riskManager');
const { runBacktest } = require('./backtester');
const storage = require('./storage');
const publicQuotes = require('./publicQuotes');

const app = express();
app.use(express.json());
require('./governanceRuntime').attach(app);
app.get('/', (_request, response) => response.redirect(302, '/mission-control.html')); 
app.use(express.static(path.join(__dirname, 'public')));
require('./runtimeReadiness').attach(app);
// Read-only Hermes gateway discovery (disabled by default; no agent execution).
require('./hermesGatewayProbe').attach(app);
require('./hermesMessaging').attach(app);
// v1.4 STAGING — read-only local preflight only. NO dispatch/approval routes.
require('./institution/step5Readiness').attach(app);

const VERSION = 'UI rebuild 2.0 — Luna Desk · research only';
const SCAN_SECONDS = Number(process.env.SOLAR_SCAN_SECONDS ?? 30);
if (!Number.isInteger(SCAN_SECONDS) || SCAN_SECONDS < 30 || SCAN_SECONDS > 3600) {
  throw new Error('SOLAR_SCAN_SECONDS must be an integer between 30 and 3600');
}
const TICK_MS = 1000 * SCAN_SECONDS;
const PERSIST_EVERY_TICKS = 4;
const FORWARD_TRADING_ENABLED = false;
const deskCache = new Map();
async function getDesk(product, force = false) {
  const base = 'https://api.exchange.coinbase.com/products/' + product;
  const read = async suffix => {
    const result = await require('./dataPipeline').cachedRequest(base + suffix, { signal: AbortSignal.timeout(8000) });
    if (!result.ok) throw new Error('Coinbase feed unavailable');
    return result.json();
  };
  const cached = deskCache.get(product);
  const history = !force && cached && Date.now() - cached.at < 60000 ? Promise.resolve(cached.bars) :
    read('/candles?granularity=86400').then(bars => {
      deskCache.set(product, { at: Date.now(), bars });
      return bars;
    });
  const [bars, quote] = await Promise.all([history, read('/ticker')]);
  if (!Array.isArray(bars) || !quote) throw Error('Invalid Coinbase response');
  return { bars, quote };
}
const deskMonitor = require('./deskMonitor').build(getDesk);
app.get('/api/desk-monitor', (_request,response) => response.json(deskMonitor.status()));
app.get('/api/desk', async (request, response) => {
  const product = request.query.product;
  if (!publicQuotes.PRODUCTS.includes(product)) return response.status(400).json({ error: 'Unknown product' });
  try { response.json(await getDesk(product)); }
  catch { response.status(502).json({ error: 'Coinbase feed unavailable' }); }
});
const mandate = require('./boardMandate').create(getDesk);
const meetings = require('./meetings').attach(app, deskMonitor, getDesk, undefined, mandate);
// Read-only status projection; same derived state drives Mission Control and illustrated office dots.
// Credentials, private transcripts and monitoring schedules are never exposed by this endpoint.
app.get('/api/agent-presence',(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(!require('./runtimeReadiness').local(req))return res.sendStatus(403);
  const now=Date.now();
  const result=require('./agentPresence').project({agents:meetings.state().agents,activity:require('./agentActivityLedger').get().snapshot(),now});
  res.json({generatedAt:now,refreshAfterMs:5000,agents:result});
});
const pipeline=require('./pipelineRuntime').attach(app,meetings);
require('./investmentWorkbench').attach(app,meetings,pipeline);
require('./missionControl').attach(app,{meetings,pipeline,investments:require('./investmentWorkbench').current(),governance:require('./governance').current()});
// Owner-authenticated source-only Chairman oversight and check-in request queue.
require('./leadershipCouncil').attach(app,{meetings});
const knowledge=require('./knowledgeHub').get();
app.use('/api/knowledge',(req,res,next)=>{res.setHeader('Cache-Control','no-store');if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||!['localhost','127.0.0.1','[::1]'].includes(req.hostname))return res.sendStatus(403);if(req.headers.origin&&req.headers.origin!==`${req.protocol}://${req.headers.host}`)return res.sendStatus(403);next();});
app.get('/api/knowledge',(_req,res)=>res.json(knowledge.snapshot()));
app.post('/api/knowledge/run',async(req,res)=>{try{if(!['macro_data','official_news','read_official','knowledge_search','leverage_stress'].includes(req.body.tool)||typeof req.body.argument!=='string'||req.body.argument.length>1200)throw Error('Invalid research request');res.json(await knowledge.run(req.body.tool,req.body.argument));}catch(e){res.status(400).json({error:e.message});}});
app.post('/api/knowledge/feedback',(req,res)=>{try{res.json(knowledge.feedback(req.body.id,req.body));}catch(e){res.status(400).json({error:e.message});}});
const chatResearch=require('./privateResearch').create({getState:meetings.state,getProfile:meetings.agentProfile});
require('./privateChat').attach(app,{research:chatResearch});
app.post('/api/macro-scenarios',(req,res)=>{try{res.json(require('./macroScenarios').analyse(req.body));}catch(e){res.status(400).json({error:e.message});}});
const groupForum=require('./forum').attach(app,{research:chatResearch,exclusive:meetings.forumExclusive,onPriority:meetings.setInteractivePending,humanRequests:meetings.humanRequests,assignTask:meetings.assignTask,taskSnapshot:meetings.taskSnapshot});
groupForum.open({title:'Interest-rate shocks: evidence and portfolio sensitivity',goal:'Human-requested follow-up to Dalio: compare hypothetical +100, +200 and +300 basis-point yield shocks. Use /macro.html and project_context macro_scenarios. Separate immediate bond-duration sensitivity from uncertain stock, commodity, credit and economic effects; specify country, currency, shock cause and horizon. Keep missing holdings blocked. Produce a clear rationale, alternative explanation and observable invalidation for days-to-weeks investment research.',owners:['Dalio','Omar','Sana'],acceptance:'Supply dated sources and assumptions; compare all three shocks; document missing holdings/duration and yield curves; explain risks, countercase and invalidation. No invented forecasts, return calibration or fills.'},'Human');
meetings.setForumContext(()=>groupForum.snapshot().threads.slice(-5).map(t=>({id:t.id,title:t.title,goal:t.goal,owners:t.owners,acceptance:t.acceptance,assignments:t.assignments,messages:t.messages.slice(-2).map(m=>({speaker:m.speaker,to:m.to,text:m.text.slice(0,700),at:m.at}))})));
app.get('/api/board-research', (_request, response) => response.json(mandate.status()));
app.post('/api/board-research/alerts/:id/acknowledge', (request, response) => {
  if (!mandate.acknowledge(request.params.id)) return response.sendStatus(404);
  response.json({ reviewed: true, trading: 'OFF', orderPlaced: false });
});
const QUOTE_INTERVAL_MS = 30000;
const quoteMonitorEnabled = process.env.SOLAR_PUBLIC_QUOTES === '1';
app.get('/api/market-monitor', (_request, response) =>
  response.json({ enabled: quoteMonitorEnabled, venue: 'Coinbase Exchange',
                  markets: quoteMonitorEnabled ? publicQuotes.read(QUOTE_INTERVAL_MS) : [] }));

const ASSETS = {
  BTC: { key: 'BTC', symbol: 'BTCUSDT', name: 'Bitcoin', liqSpikeFloorUsd: 250000 },
  ETH: { key: 'ETH', symbol: 'ETHUSDT', name: 'Ethereum', liqSpikeFloorUsd: 120000 }
};
const ASSET_KEYS = Object.keys(ASSETS);

// ---------------- State ----------------
const persisted = storage.load();
const tracker = new SignalTracker(persisted?.tracker);

const state = {
  bootAt: Date.now(),
  tickCount: 0,
  lastTickAt: null,
  events: persisted?.events || [],
  settings: persisted?.settings || { accountUsd: 1000, riskPct: 1, leverage: 2 },
  assets: {}
};
for (const k of ASSET_KEYS) {
  state.assets[k] = {
    data: null, bootErrors: null, dataStale: true, feedReceivedAt: null,
    evaluation: null, narrative: null, breaker: { active: false },
    evalHistory: [], breakerLoggedUntil: 0,
    liq: liqFactory.create(ASSETS[k].symbol)
  };
}

function logEvent(type, detail) {
  state.events.unshift({ time: Date.now(), type, detail });
  if (state.events.length > 200) state.events.length = 200;
}

// ---------------- Boot ----------------
async function boot() {
  console.log('=== LUNA DESK ' + VERSION + ' ===');
  if (process.env.MOCK !== '1') {
    for (const k of ASSET_KEYS) state.assets[k].liq.connect();
  }
  console.log('Seeding history for both assets (funding ~1yr each, OI/positioning/flow)…');
  await Promise.all(ASSET_KEYS.map(async (k) => {
    const A = state.assets[k];
    try {
      A.data = await marketData.bootstrap(ASSETS[k].symbol);
      A.bootErrors = A.data.errors && Object.keys(A.data.errors).length ? A.data.errors : null;
      if (A.bootErrors) console.warn(`[${k}] partial boot:`, JSON.stringify(A.bootErrors));
      else console.log(`[${k}] seeded: ${A.data.fundingHist?.length || 0} funding, ${A.data.oiHist5m?.length || 0} OI, ${A.data.lsHist?.length || 0} positioning, ${A.data.takerHist?.length || 0} flow.`);
    } catch (e) {
      console.error(`[${k}] boot failed:`, e.message);
      A.bootErrors = { all: e.message };
    }
  }));
  async function schedule() {
    try { await tick(); } catch (error) { console.error('Analysis cycle failed:', error.message); }
    setTimeout(schedule, TICK_MS);
  }
  await schedule();
}

// ---------------- Per-asset tick ----------------
async function tickAsset(k) {
  const A = state.assets[k];
  const meta = ASSETS[k];
  try {
    const fresh = await marketData.tickRefresh(meta.symbol);
    if (A.data) {
      for (const key of ['k15m', 'k1h', 'k4h', 'k1d', 'deriv']) if (fresh[key]) A.data[key] = fresh[key];
      A.data.errors = fresh.errors;
      const d = fresh.deriv;
      const now = Date.now();
      if (d) {
        if (d.funding != null && A.data.fundingHist) {
          const last = A.data.fundingHist[A.data.fundingHist.length - 1];
          if (!last || (d.nextFundingTime && d.nextFundingTime - 8 * 3600 * 1000 > last.timeMs)) {
            A.data.fundingHist.push({ timeMs: d.nextFundingTime - 8 * 3600 * 1000, rate: d.funding });
            if (A.data.fundingHist.length > 1100) A.data.fundingHist.shift();
          }
        }
        if (d.oi != null && A.data.oiHist5m) {
          const last = A.data.oiHist5m[A.data.oiHist5m.length - 1];
          if (!last || now - last.timeMs >= 5 * 60 * 1000) {
            A.data.oiHist5m.push({ timeMs: now, oi: d.oi, oiUsd: d.oi * (d.markPrice || 0) });
            if (A.data.oiHist5m.length > 600) A.data.oiHist5m.shift();
          }
        }
        if (d.longShort != null && A.data.lsHist) {
          const last = A.data.lsHist[A.data.lsHist.length - 1];
          if (!last || now - last.timeMs >= 4 * 3600 * 1000) {
            A.data.lsHist.push({ timeMs: now, ratio: d.longShort });
            if (A.data.lsHist.length > 200) A.data.lsHist.shift();
          }
        }
      }
    } else {
      A.data = fresh;
    }

    if (A.data) {
      A.data.liqBuckets = A.liq.getBuckets();
      A.data.liqStatus = A.liq.status;
      A.data.liqSpikeFloorUsd = meta.liqSpikeFloorUsd;
    }

    const required = [['k15m', 900], ['k1h', 3600], ['k4h', 14400], ['k1d', 86400]];
    const now = Date.now();
    A.dataStale = required.some(([key, seconds]) => {
      const latest = fresh[key]?.at(-1)?.timeMs;
      return !Number.isFinite(latest) || latest > now || now - latest > 1000 * (2 * seconds + 60);
    });
    if (!A.dataStale) A.feedReceivedAt = now;

    if (!A.dataStale && A.data?.k15m?.length) {
      const evaluation = engine.evaluate(A.data, { symbol: meta.symbol, assetKey: k, assetName: meta.name });
      A.evaluation = evaluation;
      A.breaker = tracker.circuitBreaker(k);

      A.evalHistory.unshift({
        time: evaluation.time,
        price: evaluation.price,
        mode: evaluation.regime?.mode,
        trend: evaluation.regime?.trend,
        vol: evaluation.regime?.vol,
        lean: (evaluation.composite?.long?.score ?? 0) - (evaluation.composite?.short?.score ?? 0),
        signalTier: evaluation.signal?.tier || null,
        signalDir: evaluation.signal?.dir || null,
        watching: evaluation.watching?.note || null,
        noTradeReason: evaluation.noTradeReason || null,
        breakerActive: A.breaker.active
      });
      if (A.evalHistory.length > 200) A.evalHistory.length = 200;

      if (FORWARD_TRADING_ENABLED && evaluation.signal) {
        if (A.breaker.active) {
          if (Date.now() > A.breakerLoggedUntil) {
            logEvent('SIGNAL_SUPPRESSED', { asset: k, reason: 'cooling off', dir: evaluation.signal.dir, tier: evaluation.signal.tier });
            A.breakerLoggedUntil = A.breaker.until || (Date.now() + 3600_000);
          }
        } else {
          const res = tracker.addSignal(evaluation.signal);
          if (res.added) {
            logEvent('SIGNAL_EMITTED', {
              asset: k, id: evaluation.signal.id, dir: evaluation.signal.dir, tier: evaluation.signal.tier,
              score: evaluation.signal.score, entry: evaluation.signal.entry
            });
            console.log(`[${k} SIGNAL] ${evaluation.signal.tier} ${evaluation.signal.dir.toUpperCase()} @ ${evaluation.signal.entry.toFixed(0)}`);
          }
        }
      }

      A.narrative = narrator.buildNarrative(evaluation, { stats: tracker.stats(k), breaker: A.breaker, assetName: meta.name });
    } else {
      A.evaluation = null;
      A.breaker = tracker.circuitBreaker(k);
      A.narrative = narrator.buildNarrative(null, { stats: tracker.stats(k), breaker: A.breaker, assetName: meta.name });
    }
  } catch (e) {
    console.warn(`[${k}] tick error:`, e.message);
    A.dataStale = true;
    A.evaluation = null;
    A.narrative = null;
  }
}

async function tick() {
  state.tickCount++;
  await Promise.all(ASSET_KEYS.map(tickAsset));
  state.lastTickAt = Date.now();

  // Resolve tracked signals (both assets — tracker routes 1m fetches per symbol)
  const events = FORWARD_TRADING_ENABLED ? await tracker.checkActive() : [];
  for (const ev of events) {
    logEvent(ev.type, { asset: ev.sig.asset, id: ev.sig.id, dir: ev.sig.dir, tier: ev.sig.tier, entry: ev.sig.entry, outcome: ev.sig.outcome });
    console.log(`[${ev.sig.asset || 'BTC'} ${ev.type}] ${ev.sig.dir} from ${ev.sig.entry.toFixed(0)}`);
  }

  if (state.tickCount % PERSIST_EVERY_TICKS === 0) {
    storage.save({ tracker: tracker.toJSON(), events: state.events, settings: state.settings });
  }
}

// ---------------- Helpers ----------------
function assetOf(req) {
  const k = String(req.query.asset || req.body?.asset || 'BTC').toUpperCase();
  return ASSETS[k] ? k : 'BTC';
}

function verdictOf(A) {
  if (A.breaker?.active) return { verdict: 'PAUSED' };
  const sig = A.evaluation?.signal;
  if (sig) return { verdict: sig.dir === 'long' ? 'BUY' : 'SELL', dir: sig.dir, tier: sig.tier, signalId: sig.id, entry: sig.entry, stopLoss: sig.stopLoss, tp1: sig.tp1 };
  return { verdict: 'WAIT' };
}

// ---------------- API ----------------
app.get('/api/state', (req, res) => {
  const k = assetOf(req);
  const A = state.assets[k];
  const ev = A.evaluation;
  const others = ASSET_KEYS.filter(x => x !== k).map(x => {
    const O = state.assets[x];
    return {
      key: x, name: ASSETS[x].name,
      price: O.evaluation?.price ?? null,
      lean: O.narrative?.lean ?? 0,
      ...verdictOf(O)
    };
  });
  res.json({
    version: VERSION,
    asset: { key: k, name: ASSETS[k].name, symbol: ASSETS[k].symbol },
    bootAt: state.bootAt,
    bootErrors: A.bootErrors,
    lastTickAt: state.lastTickAt,
    tickCount: state.tickCount,
    dataStale: A.dataStale,
    feedReceivedAt: A.feedReceivedAt,
    scanSeconds: SCAN_SECONDS,
    mock: process.env.MOCK === '1',
    price: ev?.price ?? null,
    regime: ev?.regime ?? null,
    composite: ev?.composite ?? null,
    componentsLong: ev?.componentsLong ?? null,
    componentsShort: ev?.componentsShort ?? null,
    signal: ev?.signal ?? null,
    watching: ev?.watching ?? null,
    noTradeReason: ev?.noTradeReason ?? null,
    narrative: A.narrative,
    breaker: A.breaker,
    liq: A.liq.summary(),
    others,
    activeSignals: tracker.active.filter(s => (s.asset || 'BTC') === k),
    recentResolved: tracker.resolved.filter(s => (s.asset || 'BTC') === k).slice(0, 30),
    stats: tracker.stats(k),
    events: state.events.slice(0, 50),
    evalHistory: A.evalHistory.slice(0, 60),
    settings: (({ anthropicKey, ...rest }) => rest)(state.settings),
    hasClaudeKey: !!(state.settings.anthropicKey && state.settings.anthropicKey.length >= 20),
    deriv: A.data?.deriv ?? null,
    seededContext: {
      fundingSamples: A.data?.fundingHist?.length || 0,
      oiSamples: A.data?.oiHist5m?.length || 0,
      lsSamples: A.data?.lsHist?.length || 0,
      takerSamples: A.data?.takerHist?.length || 0
    }
  });
});

app.get('/api/klines/:asset/:interval', (req, res) => {
  const k = ASSETS[String(req.params.asset).toUpperCase()] ? String(req.params.asset).toUpperCase() : 'BTC';
  const iv = ['15m', '1h', '4h', '1d'].includes(req.params.interval) ? req.params.interval : '15m';
  res.json(state.assets[k].data?.['k' + iv] || []);
});
// legacy path (defaults to BTC)
app.get('/api/klines/:interval', (req, res) => {
  const iv = ['15m', '1h', '4h', '1d'].includes(req.params.interval) ? req.params.interval : '15m';
  res.json(state.assets.BTC.data?.['k' + iv] || []);
});

app.post('/api/settings', (req, res) => {
  const { accountUsd, riskPct, leverage } = req.body || {};
  if (accountUsd != null) state.settings.accountUsd = Math.max(10, +accountUsd);
  if (riskPct != null) state.settings.riskPct = Math.min(10, Math.max(0.1, +riskPct));
  if (leverage != null) state.settings.leverage = Math.min(50, Math.max(1, +leverage));
  if (req.body && 'anthropicKey' in req.body) {
    const kk = String(req.body.anthropicKey || '').trim();
    state.settings.anthropicKey = kk.length >= 20 ? kk : '';
  }
  storage.save({ tracker: tracker.toJSON(), events: state.events, settings: state.settings });
  const { anthropicKey, ...safeSettings } = state.settings;
  res.json({ ok: true, settings: safeSettings });
});

app.post('/api/position-size', (req, res) => {
  const { entry, stopLoss, dir } = req.body || {};
  if (!entry || !stopLoss || !dir) return res.status(400).json({ error: 'entry, stopLoss, dir required' });
  res.json(computePosition({
    accountUsd: state.settings.accountUsd,
    riskPct: state.settings.riskPct,
    leverage: state.settings.leverage,
    entry: +entry, stopLoss: +stopLoss, dir
  }));
});

app.post('/api/signal/:id/dismiss', (req, res) => {
  const sig = tracker.active.find(s => s.id === req.params.id);
  if (!sig) return res.status(404).json({ error: 'not found' });
  tracker._resolve(sig, 'EXPIRED', null, Date.now(), 0);
  logEvent('SIGNAL_DISMISSED', { id: sig.id, asset: sig.asset });
  res.json({ ok: true });
});

// ---------------- Ask Claude ----------------
function assetSnapshot(k, detailed) {
  const A = state.assets[k];
  const ev = A.evaluation;
  const lines = [];
  lines.push(`${ASSETS[k].name} price: ${ev?.price ? '$' + Math.round(ev.price).toLocaleString() : 'unknown'}`);
  if (!detailed) {
    const v = verdictOf(A);
    lines.push(`${ASSETS[k].name} status: ${v.verdict}${v.tier ? ` (${v.tier === 'HIGH' ? 'strong' : 'decent'} ${v.dir} setup)` : ''}, lean ${A.narrative?.lean ?? 0}.`);
    return lines.join('\n');
  }
  if (ev?.regime) lines.push(`Conditions: trend=${ev.regime.trend}, mode=${ev.regime.mode}, volatility=${ev.regime.vol}${ev.regime.compression ? ', price coiled in a tight range' : ''}`);
  if (A.narrative) lines.push(`Engine lean: ${A.narrative.lean} (−100 = max sell, +100 = max buy). Headline: ${A.narrative.headline}`);
  if (ev?.signal) {
    const s = ev.signal;
    lines.push(`LIVE SIGNAL: ${s.dir.toUpperCase()} (${s.tier === 'HIGH' ? 'strong' : 'decent'} setup, confidence ${s.score}/100). Entry ~$${Math.round(s.entry)}, get-out $${Math.round(s.stopLoss)} (${s.slPct.toFixed(2)}% away), target1 $${Math.round(s.tp1)}, target2 $${Math.round(s.tp2)}.`);
    lines.push('Reasons: ' + s.components.map(c => `${c.name}(${c.score}): ${c.note}`).join(' | '));
    lines.push('Invalidation: ' + s.invalidation);
  } else if (ev?.watching) lines.push('No live signal. Watching: ' + ev.watching.note);
  else if (ev?.noTradeReason) lines.push('No live signal. ' + ev.noTradeReason);
  const top = (comps) => Object.entries(comps || {}).filter(([, v]) => v.score >= 45).sort((a, b) => b[1].score - a[1].score).slice(0, 3).map(([kk, v]) => `${kk}(${v.score}): ${v.note}`).join(' | ') || 'nothing notable';
  lines.push('Strongest buy-side evidence: ' + top(ev?.componentsLong));
  lines.push('Strongest sell-side evidence: ' + top(ev?.componentsShort));
  const stats = tracker.stats(k);
  lines.push(`${ASSETS[k].name} track record: ${stats.resolvedCount} signals scored, ${stats.wins} won / ${stats.losses} lost${stats.winRate != null ? ` (${stats.winRate.toFixed(0)}% vs 40% breakeven)` : ''}. Kill status: ${stats.killStatus}.`);
  if (A.breaker?.active) lines.push('COOLING OFF: ' + A.breaker.note);
  return lines.join('\n');
}

function marketSnapshot(selected) {
  const parts = [assetSnapshot(selected, true)];
  for (const k of ASSET_KEYS) if (k !== selected) parts.push('--- OTHER ASSET ---\n' + assetSnapshot(k, false));
  return parts.join('\n\n');
}


// Compact candle digest so Claude can actually read the chart.
function chartDigest(k) {
  const A = state.assets[k];
  if (!A.data) return 'No candle data available yet.';
  const fmtP = p => p >= 1000 ? Math.round(p).toString() : (+p).toFixed(1);
  const line = b => {
    const d = new Date(b.timeMs);
    const ts = (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' ' + String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
    return ts + ' O' + fmtP(b.open) + ' H' + fmtP(b.high) + ' L' + fmtP(b.low) + ' C' + fmtP(b.close);
  };
  const take = (arr, n) => (arr || []).slice(-n).map(line).join('\n');
  const ev = A.evaluation;
  const ctx = ev?.context || {};
  const reg = ev?.regime || {};
  const lvl = [];
  if (ctx.ema50_4h) lvl.push('4h 50-bar average $' + Math.round(ctx.ema50_4h).toLocaleString());
  if (ctx.ema200_1d) lvl.push('200-day average $' + Math.round(ctx.ema200_1d).toLocaleString());
  if (ctx.recentSwingHigh) lvl.push('recent swing high $' + Math.round(ctx.recentSwingHigh).toLocaleString());
  if (ctx.recentSwingLow) lvl.push('recent swing low $' + Math.round(ctx.recentSwingLow).toLocaleString());
  if (ctx.atr1h) lvl.push('typical 1h range $' + Math.round(ctx.atr1h).toLocaleString());
  return [
    'Computed levels: ' + (lvl.join(' | ') || 'n/a') + (reg.vol ? ' | volatility: ' + reg.vol : ''),
    '--- Daily candles, last 20 (times UTC) ---', take(A.data.k1d, 20),
    '--- 4-hour candles, last 30 ---', take(A.data.k4h, 30),
    '--- 1-hour candles, last 36 ---', take(A.data.k1h, 36),
    '--- 15-minute candles, last 40 ---', take(A.data.k15m, 40)
  ].join('\n');
}

const ASK_SYSTEM = `You are the built-in analyst inside "Nexus", a Bitcoin + Ethereum signal terminal that a beginner is using. You receive:
1) A live snapshot of what the terminal's rule-based engine currently sees (its lean, ingredients, any live signal, and its track record).
2) Recent price candles for the asset the user is viewing, on four timeframes (daily / 4h / 1h / 15m), plus computed levels. Use these to actually READ the chart when asked: trend on each timeframe, the price levels that matter (support, resistance, the averages), any traps or fake breakouts visible in the candles, and where price sits relative to it all. Be specific with prices, and say when your read agrees or clashes with the engine's.
3) A web search tool. Use it whenever the user asks about news, catalysts, upcoming events, "why is it moving", or anything that needs current information — then weave what you find into the market read. Mention source names and dates briefly. Don't search for things the snapshot already answers.

Style: plain, simple English in short paragraphs; translate any jargon in one phrase; no markdown headers. Be honest: this engine has no proven track record until its live scoreboard says otherwise, and nothing here is financial advice. Never tell the user to definitely take a trade and never promise profits — explain what you see, the risks, and let them decide. If something can't be answered from the data or a search, say so plainly. Keep answers under ~250 words unless the user asks for depth.`;

app.post('/api/ask', async (req, res) => {
  try {
    const key = state.settings.anthropicKey;
    if (!key) return res.json({ error: 'No API key saved yet. Paste your Anthropic API key above (get one at console.anthropic.com) — the key is held in memory until restart.' });
    const { question, history } = req.body || {};
    const k = assetOf(req);
    const q = String(question || '').slice(0, 2000).trim();
    if (!q) return res.json({ error: 'Type a question first.' });
    const hist = Array.isArray(history)
      ? history.slice(-8).filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
          .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }))
      : [];
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1500,
        system: ASK_SYSTEM + '\n\n=== LIVE TERMINAL SNAPSHOT (user is viewing ' + ASSETS[k].name + ') ===\n' + marketSnapshot(k) + '\n\n=== RECENT CANDLES: ' + ASSETS[k].name.toUpperCase() + ' (selected asset only) ===\n' + chartDigest(k),
        tools: [{ type: 'web_search_20250305', name: 'web_search' }],
        messages: [...hist, { role: 'user', content: q }]
      })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = j?.error?.message || `The API returned an error (${r.status}).`;
      return res.json({ error: r.status === 401 ? 'That API key was rejected — double-check it and save again.' : msg });
    }
    const text = (j.content || []).map(c => c.type === 'text' ? c.text : '').join('').trim();
    res.json({ text: text || 'The API returned an empty answer — try again.' });
  } catch (e) {
    res.json({ error: 'Could not reach the Claude API: ' + e.message });
  }
});

// See exactly what gets sent to Claude (no key required)
app.get('/api/ask/context', (req, res) => {
  const k = assetOf(req);
  res.type('text/plain').send(
    '=== LIVE TERMINAL SNAPSHOT (' + ASSETS[k].name + ') ===\n' + marketSnapshot(k) +
    '\n\n=== RECENT CANDLES ===\n' + chartDigest(k)
  );
});

// ---------------- Backtest ----------------
const activeBacktests = new Map();

app.post('/api/backtest/start', (req, res) => {
  const { startDate, endDate } = req.body || {};
  const k = assetOf(req);
  const startMs = new Date(startDate).getTime();
  const endMs = new Date(endDate).getTime();
  if (!startMs || !endMs || endMs <= startMs) return res.status(400).json({ error: 'Invalid date range.' });
  if (endMs - startMs < 30 * 864e5) return res.status(400).json({ error: 'Pick at least 30 days — shorter ranges are pure noise.' });
  if (endMs - startMs > 730 * 864e5) return res.status(400).json({ error: 'Max 2 years per run.' });

  const jobId = 'bt_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  activeBacktests.set(jobId, { phase: 'starting', message: 'Warming up…' });

  (async () => {
    try {
      const result = await runBacktest({
        startMs, endMs,
        symbol: ASSETS[k].symbol, assetKey: k, assetName: ASSETS[k].name,
        onProgress: p => activeBacktests.set(jobId, { ...activeBacktests.get(jobId), ...p })
      });
      result.assetName = ASSETS[k].name;
      activeBacktests.set(jobId, { phase: 'done', result });
    } catch (e) {
      activeBacktests.set(jobId, { phase: 'error', error: e.message });
    }
  })();

  res.json({ jobId });
});

app.get('/api/backtest/status/:jobId', (req, res) => {
  const job = activeBacktests.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
});

app.delete('/api/backtest/:jobId', (req, res) => {
  activeBacktests.delete(req.params.jobId);
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3020;
app.listen(Number(PORT), '127.0.0.1', () => {
  console.log(`Dashboard: http://localhost:${PORT}`);
  pipeline.start();
  publicQuotes.start(QUOTE_INTERVAL_MS);
  deskMonitor.start();
  mandate.start();
  meetings.start();
  boot().catch(error => console.error('Terminal boot failed:', error.message));
});
