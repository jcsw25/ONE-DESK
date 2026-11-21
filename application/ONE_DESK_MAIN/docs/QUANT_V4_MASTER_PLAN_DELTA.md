# LD-MASTER-001 v1.2 — v4.0 research and paper desk implementation review

**Status: DEVELOPMENT RELEASE CANDIDATE — NOT A TRADING DESK ACCEPTANCE.**

Points 4–6 from the Owner's development-priority list are: (4) Professional Quantitative Research Engine, (5) Professional Trading Desk Market Terminal, (6) Controlled Autonomous Paper-Trading Desk. These must not be confused with H4/H5/H6 *gate numbers* in LD-MASTER-001 v1.2.

## 4 — Empirical quantitative research: implemented in v4

- `quantDataV4.js`: versioned immutable SHA-256-content-addressed dataset snapshots, strict date/OHLC/volume validation, source claims labelled; 5 watchlist assets and market-session calendars. Synthetic demo unambiguously flagged.
- `POST /api/quant-v4/datasets/btc-public`: explicit Owner request to fetch official Hyperliquid read-only BTC daily **perpetual** candles via public `/info` `candleSnapshot`. No authentication and no exchange order API. Excludes the currently open candle. Provider freshness, outage, data licence and economic equivalence remain separate questions.
- Other four markets: CSV import with manual source declaration. No universal paid data pipeline or corporate-action-adjusted point-in-time dataset.
- `quantResearchV4.js`: three **pre-specified, fixed** research rules (moving average trend, 20-day mean reversion, 50-day breakout), one-bar signal delay, 60/40 chronology, three consecutive held-out slices, one-unit long/flat signals, net returns with configurable flat transaction cost assumptions, buy & hold / inverse and flat controls, deterministic 5-bar bootstrap and cost grid. No parameter optimising against holdout.
- Immutable experiment fingerprints, available JSON export and self-checking local archive. v3 Strategy Lab/quant validation remains available.

**Missing:** real rights-verified long-term historical vendor feeds for all five assets, cash dividends and split adjustments, futures contract rolls, intraday order books, statistically powered cross-regime walk-forward refitting, rigorous multiple testing controls, options/funding/borrow/carry and independent actual execution simulator. Bootstrap is only a diagnostic; there is no acceptance of profitable predictions.

## 5 — Five-market institutional terminal: implemented in v4

- A new primary `/quant-terminal.html` combines SPX, BTC, gold, WTI and NVIDIA with source-labelled public reference price, indicators, Google News search headlines, independent Meridian/Circuit report receipts, interactive external TradingView widget and source-dated research.
- Other pre-existing deep dossiers and manual quote-based paper tools are preserved under `/trading-desk.html` (classic market dossier). `mission-control.html` links to the new desk; no historical feature silently removed.
- Third-party chart data may be delayed or inaccessible. Google RSS headlines are not independently verified. A price for an index, a futures contract, a perpetual, an ETF and spot are not economically interchangeable.

**Missing:** live consolidated real-time licensed trading data, depth/order flow for all five products, complete institutional fundamental/consensus feeds, dynamic quantitative agent evidence linked automatically to every experiment, verified TradingView external licensing/entitlements. No claim of those integrations being live.

## 6 — Controlled autonomous paper desk: partial, bounded implementation

- `quantPaperV4.js` is a deterministic long/flat **historical bar replay**. It autonomously decides hypothetical entries/exits from previously configured fixed rules on imported dated bars, never executes real orders.
- Fictional USD 100k, max 10% single position, drawdown 5%, bar loss 2%, fixed fees/slippage, explicit per-batch Owner permission, 1–30 bars/request, append-only hash-chain journal, persisted stop/restart and risk-circuit stop. It NEVER implies execution liquidity, testnet fill or funding.
- The existing manual paper simulator remains separate and is not merged automatically with this historical replay ledger.

**Missing to satisfy H6 fully:** genuine prospective paper trading driven by *new* timestamped market events, clock-safe market calendar and session handling, live-fee/funding/tick-size execution simulator, deterministic exchange order state emulation with idempotency, testnet reconciliation, periodic unattended opt-in cycles with hard budget/resource caps, broker/exchange-qualified credentials isolation, governance-approved risk policy, kill-switch end-to-end recovery, independent risk/portfolio audit, and long out-of-sample paper track record. Live real-money execution is explicitly outside this master-plan authority and this release.

## Quality controls and acceptance

- Focused v4 regression tests cover provenance rejection, real-source allowed fetch shape, no lookahead, deterministic repeats, data and paper hash integrity, risk caps, chronological advancement and no privileged order API.
- Static browser tests exercised desktop and mobile layouts and **script interactions using fixtures**. They did NOT call real TradingView, market providers, OpenAI/Hermes, brokerages or Windows OS.
- `VERIFY_RELEASE.bat` verifies the release manifest, runs existing static integration audit and selected v4 and legacy tests. `RUN_WINDOWS_V4_ACCEPTANCE.bat` performs read-only localhost HTTP and archive checks, requiring a running server. A passed local test alone is not live Hermes qualification.
- Do not migrate `.owner`, user credentials, past chat SQLite or personal research records without a separately authorised backup / migration. Prefer preserving old folder untouched and promoting only after live acceptance.

## Current next gates after v4

1. **H1C/H2**: verify actual GPT upstream tool transport and a signed, authenticated Luna Desk↔Hermes task including persisted artifact, idempotent receipts and handled provider outage.
2. **H3/H4**: pre-register objective multi-agent evals, then roll out specialist identities one by one with permissions, chat and delegation tests.
3. **H5/H6**: expand validated data/research standards and move from historical paper replay to prospective paper monitoring only when timestamps, fees, risk events, data permissions and independent reconciliation are qualified.

**Explicit real-money trading prohibition:** No private keys, orders to an exchange, derivatives routing, gas signing, MetaMask connection or brokerage account connection is authorised here.
