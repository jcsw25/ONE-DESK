// liquidationStream.js — per-symbol forced-liquidation feeds (BTC, ETH).
// SELL force-order = a long was liquidated; BUY = a short got squeezed.
// Degrades gracefully if 'ws' is missing or the socket can't connect.

let WebSocketImpl = null;
try { WebSocketImpl = require('ws'); } catch (e) { /* handled */ }

const BUCKET_MS = 5 * 60 * 1000;
const KEEP_BUCKETS = 156; // ~13 hours

class LiquidationStream {
  constructor(symbol) {
    this.symbol = symbol;
    this.url = `wss://fstream.binance.com/ws/${symbol.toLowerCase()}@forceOrder`;
    this.buckets = new Map();
    this.status = WebSocketImpl ? 'idle' : 'ws-missing';
    this.lastEventAt = null;
    this.ws = null;
    this._backoff = 5000;
    this._closedByUs = false;
  }

  connect() {
    if (!WebSocketImpl) { this.status = 'ws-missing'; return; }
    if (this.ws) return;
    this.status = 'connecting';
    try { this.ws = new WebSocketImpl(this.url); }
    catch (e) { this.status = 'offline'; this._scheduleReconnect(); return; }
    this.ws.on('open', () => { this.status = 'connected'; this._backoff = 5000; });
    this.ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        const o = msg.o;
        if (!o) return;
        const notional = (+o.q) * (+o.ap);
        if (!isFinite(notional) || notional <= 0) return;
        const ts = Math.floor((msg.E || Date.now()) / BUCKET_MS) * BUCKET_MS;
        const b = this.buckets.get(ts) || { longUsd: 0, shortUsd: 0, count: 0 };
        if (o.S === 'SELL') b.longUsd += notional; else b.shortUsd += notional;
        b.count++;
        this.buckets.set(ts, b);
        this.lastEventAt = Date.now();
        this._prune();
      } catch (e) {}
    });
    const onDown = () => {
      this.ws = null;
      if (this._closedByUs) return;
      this.status = 'offline';
      this._scheduleReconnect();
    };
    this.ws.on('close', onDown);
    this.ws.on('error', onDown);
  }

  _scheduleReconnect() {
    setTimeout(() => this.connect(), this._backoff);
    this._backoff = Math.min(this._backoff * 2, 60000);
  }

  _prune() {
    const cutoff = Date.now() - KEEP_BUCKETS * BUCKET_MS;
    for (const ts of this.buckets.keys()) if (ts < cutoff) this.buckets.delete(ts);
  }

  getBuckets() {
    if (this.status !== 'connected' && this.buckets.size === 0) return [];
    const now = Math.floor(Date.now() / BUCKET_MS) * BUCKET_MS;
    const start = now - (KEEP_BUCKETS - 1) * BUCKET_MS;
    const firstSeen = this.buckets.size ? Math.min(...this.buckets.keys()) : now;
    const from = Math.max(start, Math.min(firstSeen, now));
    const out = [];
    for (let ts = from; ts <= now; ts += BUCKET_MS) {
      const b = this.buckets.get(ts);
      out.push({ timeMs: ts, longUsd: b ? b.longUsd : 0, shortUsd: b ? b.shortUsd : 0 });
    }
    return out;
  }

  summary() {
    const buckets = this.getBuckets();
    const recent = buckets.slice(-3);
    return {
      status: this.status,
      lastEventAt: this.lastEventAt,
      bucketCount: buckets.length,
      last15m: {
        longUsd: recent.reduce((a, b) => a + b.longUsd, 0),
        shortUsd: recent.reduce((a, b) => a + b.shortUsd, 0)
      }
    };
  }

  close() { this._closedByUs = true; try { this.ws?.close(); } catch (e) {} }
}

module.exports = { LiquidationStream, create: (symbol) => new LiquidationStream(symbol) };
