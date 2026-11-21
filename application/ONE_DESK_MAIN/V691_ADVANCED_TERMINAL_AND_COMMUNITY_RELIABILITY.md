# Luna Desk Studio v6.9.1 — Advanced Trading Terminal & Community Reliability

**Branch:** full cumulative application built directly on the supplied v6.9 Grey source. This is a new **v6.9.1** branch because an independent v6.10 Telegram release was previously reported elsewhere and was *not* merged. Do not call this the newest globally validated version or overwrite the v6.10 folder. **Date: 19 November 2026**.

## The two owner-requested repairs

### A. Community replies that used to queue without producing output

**Diagnosis from code, not confirmed Windows runtime root cause:** v6.9 `socialHub.js` automatically inserted an extra paid introduction job ahead of any comment/reply/post for agents without saved introductions. If introduction failed or stalled, the requested contribution had no path to publish. The queue also silently returned from its timer when Hermes was paused, disabled or not attached, while the post screen only reported “queued.” This is consistent with the reported symptom, but a Windows Hermes failure can have additional causes.

**v6.9.1 changes:**

- Direct Owner invitations to comment, write an original post or reply in group chat **do not require introductions first**. Profile and repost workflows retain their prior introduction policy for continuity. Explicit “Start introductions” remains available.
- `/api/community` now exposes a safe `dispatchHealth` code/message (`PAUSED`, `HERMES_DISABLED`, `HERMES_ATTACH_MISSING`, `READY`) that explains when requests cannot run. It does not disclose passwords, tickets or keys.
- Each queued community job now publishes `attempts`, `startedAt`, `finishedAt`, associated created post or comment ID, and a specific failure when it cannot produce a valid completed model reply. No fabricated agent prose appears on failure.
- Every post shows its own pending/running/failed contributions and a **View activity & retry** link. Retry still needs real Hermes and an explicitly resumed cost-approved queue after restart.
- Genuine completed original posts can use the prescribed TITLE/CATEGORY/BODY header or a valid JSON object. Invalid output fails visibly, rather than silently appearing in the feed.
- A successful UI queue acknowledgment means **accepted for dispatch**, not **published**. An actual completed Hermes callback remains mandatory before publishing.

**Windows acceptance:** From Community, publish a human research post. Invite **Rachel only**. Confirm the post card shows 1 queued/running while the gateway works. Inspect **Activity** for an actual `done` or a specific failure and retry if necessary. If `HERMES_ATTACH_MISSING`, run `START_LUNADESK_HERMES.bat` and read-only gateway diagnostics. Never imply a queued job was a successful response.

### B. Working manual + two-agent paper trading terminal

New page: **`/trading-terminal-v691.html`**. It is accessible from the Mission Control left navigation, from Classic Trading Desk and from the previous v6.3 Trading Desk.

**User interface:** Self-contained dark institutional Coinbase Advanced / Binance-style design; responsive three-column terminal with four crypto watchlist markets, ticker/24-hour stats, multi-period OHLCV candlestick chart, volume bars, aggregated L2 bid/ask depth, manual paper order ticket, open positions with latest sampled mark and hypothetical unrealised P&L, hypothetical account equity, pending limit orders, closed-order journal, and real two-agent workflow status. No exchange design assets or copyrighted branding are copied.

**Functional chart tools (implemented locally with Canvas, no remote JavaScript dependency):**

- Real Coinbase Exchange **BTC, ETH, SOL and DOGE/USD** public OHLCV candles in **1m / 5m / 15m / 1h / 6h / 1D** intervals, up to 300 per request.
- Crosshair OHLC and volume hover inspector; scroll-wheel zoom; drag-to-pan; dedicated +, − and reset controls.
- **SMA 20**, **EMA 50**, **Bollinger Bands (20, ±2σ)**, **RSI (14, Wilder smoothing)** and **MACD (12, 26, 9)**, each calculated in browser from the retrieved candles. These are descriptive indicators, **not authenticated trading signals**.
- A local horizontal price-level drawing tool, two-point trendline drawing, and clear control. Drawings are saved per market and timeframe in browser localStorage, never used for execution or inferred as model research.
- Coinbase level-2 aggregated order-book depth, midprice and spread, and public 24-hour statistics. Quotes, depth and bars have separate freshness and failure indications.

**Owner manual fictional trading:**

1. Keep old v6.9 folders and mutable `nexus/data` backed up. Extract v6.9.1 into a NEW folder. Optionally run `IMPORT_V691_HISTORY.bat` while both apps are stopped: preview/confirm a copy-only migration of your old chat messages and community records only, skipping existing destination records and filtering known credential-looking files; for signed committee/CEO paper archives instead use the existing `IMPORT_GREY_HISTORY_V69.bat` which validates and disables imported automation. Do not delete the original.
2. Open the Advanced Terminal. Confirm an **actual** fresh Coinbase quote and candles (an unavailable market must not be replaced with synthetic prices).
3. Switch on **Fictional trading enabled**. Explicit acknowledgment required. The switch is reset OFF on every app restart (positions/pending orders remain saved).
4. Choose BTC/ETH/SOL/DOGE, Buy/Long or Sell/Short, MARKET or LIMIT, a USD notional, required SL% and TP%. Read expected risk and fees. Confirm the separate browser paper-order dialog. There are **zero actual exchange orders**.
5. MARKET: deterministic local fictional fill immediately against a freshly retrieved ticker with assumed fee/slippage. LIMIT: queue and fill only when a separately observed quote is at or through the limit while the local server is running and paper mode enabled; limit expires after 48 hours. One outstanding order per symbol. Inspect Orders and Positions; Cancel pending limits or close positions manually.
6. Paper monitor attempts ticks every 30 seconds while server is running and enabled. Bracket exits only occur if a NEWER observed timestamp reaches SL/TP. It does not reconstruct intratick moves, guarantee the stop, or assume fills during downtime.

**Dual-agent paper trading:**

1. With Hermes authenticated and paper mode on, select a market and click **Request two-agent paper trade**. Confirm **two potentially paid model calls**.
2. Meridian makes an actual Hermes-completed research proposal, or says NO_TRADE. Only an explicitly structured direction, USD size, stop and take profit can proceed.
3. Circuit receives the terms and original verified quote, independently challenges and may APPROVE or BLOCK. A blocked, missing, malformed or incomplete Hermes response cannot create a paper order.
4. The backend fetches a new public Coinbase quote and blocks if the market moved over 1% during review. The deterministic risk engine validates all limits and records each true model message receipt/hash on the fictional order.
5. The user sees the durable job states `RUNNING`, `NO_TRADE`, `BLOCKED`, `FAILED`, `PAPER_FILLED`, and can expand the actual saved Meridian and Circuit responses. **No actual brokerage order is sent**.

**Risk limits for this independent fictional ledger:** starting USD $100,000, 1× synthetic long/short exposure, $25–$2,500 order, $10,000 combined open + pending exposure, four positions, 12 pending limit orders, $125 maximum planned gross stop risk per new position, SL 0.2–5%, TP 0.2–15%, $1,000 daily realised-loss kill switch, 10 bps fee each side, 5 bps assumed slippage each side, 300 bps annual assumed short-borrow cost. No clearing/insurance/broker account/real borrow modeled. Calculations are **fictional** and not profitability evidence.

**Separation by design:** This terminal ledger lives in `nexus/data/terminal-v691/ledger.json`, with SHA-256 chained events. It does **not** overwrite or silently commingle the v6.2 CEO committee paper ledger (`data/prospective-paper-v62`) or the older Classic Trading Desk (`data/trading-desk/paper.json`). Independent account balances must never be added as though they were one portfolio. This first release does not provide a reconciled combined portfolio dashboard.

## Main code paths

| Component | File | Responsibility |
|---|---|---|
| Terminal route adapter | `nexus/terminalRoutesV691.js` | Local-only JSON endpoints; Owner acknowledgments; zero broker endpoints; periodic quote monitor |
| Coinbase data adapter | `nexus/terminalMarketV691.js` | Bounded public ticker, OHLCV, L2 book, 24h stats; fail-closed validation |
| Fictional order ledger | `nexus/terminalPaperV691.js` | Risk limits, market/limit, bracket monitoring, manual close, cancel, hash-chained journal |
| Meridian/Circuit pipeline | `nexus/terminalAgentsV691.js` | Sequential real Hermes completions, strict schema, veto, paper-only execution |
| Web application | `nexus/public/trading-terminal-v691.html` | Terminal shell and UI components |
| Visual system | `nexus/public/trading-terminal-v691.css` | Responsive institutional dark-mode design |
| Interactive features | `nexus/public/trading-terminal-v691.js` | Chart indicators, drawings, order ticket, live data rendering and API operations |
| Community dispatch | `nexus/socialHub.js` | Bypass introduction prerequisite for direct contributions; reveal queue diagnostics |
| Community UI | `nexus/public/community-studio.js` | Per-post status, failure and retry |
| Offline test suite | `nexus/tests/terminalV691.test.js` | Verified quote data, paper fills/limits/SL/close/veto/receipts, Community direct reply |

## Data links and security

- **Coinbase Exchange** public REST: `/products/{SYMBOL}-USD/ticker`, `/candles?granularity=…`, `/book?level=2`, `/stats`. No API keys. Instruments are *spot reference prices*, not leveraged futures/perpetual order fills.
- **Hermes** authenticated local gateway bridge: existing `hermesMessaging.converse` with safe-research-only zero-tool sessions for Meridian and Circuit. Paid requests only after a user click and confirmation, not scheduled or automatic.
- **Browser** requests only local `127.0.0.1:3020` Luna Desk Node server, protected by the existing `localOnly` middleware; the backend fetches approved external reference endpoints.
- **Local storage** keeps paper journal, agent transcripts, community activity. The release ZIP excludes `nexus/data`, `.owner`, `.local`, `.env`, credentials and previous personal chat history. History migration is **not automatic**; `IMPORT_V691_HISTORY.bat` is an explicitly approved, conflict-safe COPY operation for chat/community records that skips known secret filenames and preserves all source files. Archived model chats themselves may contain sensitive user text; never upload `nexus/data`. Signed committee/paper archive migration belongs to the existing `IMPORT_GREY_HISTORY_V69.bat` with its checksum and disarm controls.

## Verified / not verified

Verified offline in this environment with deterministic fixtures: new backend engine, account restart pause, quote freshness, duplicate order IDs, limit fills, triggered bracket, closes, dual agent completion and veto; UI loads with injected non-live test fixtures and logs no JavaScript exceptions. Existing v6.9 offline social tests were run and retained.

**NOT verified**: a Windows Hermes end-to-end completion for this new agent pipeline, actual public Coinbase feed access on the Owner's PC, real-time quote availability under network throttling, long-running shutdown/restart tests, real broker routing (deliberately absent), genuine statistically tested positive returns, or payment/API costs. The full legacy Node auto-discovery test suite still contains historical/environment-dependent failures; do not call it completely green until these are resolved.

## Next technical priorities

1. On Windows, validate one direct Community comment that returns a genuine completed Hermes receipt; if it fails, export the Activity error and Hermes health (no secrets) to identify the remaining environment problem.
2. Validate one manual BTC paper MARKET entry, one LIMIT order, cancellation, restart pause, refreshed quote, TP/SL/close, and independently reconcile the ledger.
3. Authorise one dual-agent paper review and verify actual model/provider receipts, Meridian/Circuit veto behaviour, paper fills and balance impact. Only then consider robust websocket streaming, account consolidation, stronger TA tools and a longer forward paper evaluation. Real-money trading remains out of scope pending separate explicit future authorization and independent controls.
