# Luna Desk Studio v7.0.4 — Directive 006 Implementation and Acceptance

**Date:** 19 November 2026 · **Baseline:** complete v7.0.3 · **Release class:** cumulative, local-only, simulation-only. **No exchange orders or wallet signing.**

## Executive verdict

**Implemented and offline-tested, NOT live/production accepted.** v7.0.4 retains the complete v7.0.3 application and its historical spot-referenced paper account, and adds a separate, opt-in derivatives-referenced paper account using public perpetual mark/order-book observations and explicit fill assumptions. An unreliable price path freezes the new account instead of booking an unverified profitable close.

The original `$100,000` synthetic spot-reference ledger at `nexus/data/terminal-v691/ledger.json` is **not modified, repriced or merged**. The new optional $100,000 derivatives-reference practice account lives separately at `nexus/data/v704-perp-paper/ledger.json` after first start. Both are *fictional*. Do not add their balances together or use either as proof of trading profitability.

## Source audit (completed BEFORE editing)

Read [`V704_BASELINE_MARKET_EXECUTION_AUDIT.md`](V704_BASELINE_MARKET_EXECUTION_AUDIT.md). It identifies actual v7.0.3 quote sources, polling intervals, risk thresholds, order assumptions, P&L accounting, restart behaviour, trade provenance and residual tests. The most important defects are unobserved price paths and spot-market references being treated like derivatives in the synthetic simulator.

## Feature-level evidence

| Requirement | Implementation | State and limitations |
|---|---|---|
| Source review | Inspected v703 original `terminalPaperV691`, `terminalMarketV691`, `terminalRoutesV691`, `terminalAgentsV691`, research bridge, ledger verification, tests, migration and UI. | IMPLEMENTED audit; no access to user's private Windows ledger. |
| Public derivatives feed | `nexus/derivativesMarketV704.js` calls read-only Hyperliquid `/info` with `metaAndAssetCtxs`, `l2Book`, `candleSnapshot`. Returns mark, oracle/index reference, BBO, bounded book depth, OI, indicative funding, volume, contract decimals, venue leverage metadata, completed candles. | TESTED with actual-shaped fixture responses; LIVE PROVIDER PENDING (runtime DNS unavailable). Mark context lacks an independent exchange timestamp; only book time and local retrieval time are known. |
| Data validation | Reject unsupported coins, stale books, invalid funding/mark, empty depth, crossed/inverted book, irregular book order, mark–book divergence, excessive spread, out-of-order and conflicting same-time observations. No silent fallback to Coinbase spot. | TESTED offline. No exchange-guaranteed market continuity. |
| Preserve legacy | Existing original paper engine, $100K balance, 50×, Meridian/Circuit and v703 committee bridge are unchanged. New `derivativesRoutesV704.js` uses `nexus/data/v704-perp-paper/ledger.json`. | TESTED separate ledgers; Owner's *actual* private history requires migration/validation. |
| Simulation Mode B | Distinct `DERIVATIVES_REFERENCED_PAPER`, explicitly labelled; supports LONG/SHORT, 1–50×, market orders, *marketable* limit fills, resting limit queue, cancelling, bracket stops/targets, cross-margin, equity, order history, restart audit. | IMPLEMENTED/TESTED offline. **This is NOT a real perpetual venue simulator**; venue margin tiers and funding settlements are not verified. New account is independent, not a transfer. |
| Fill realism | Walk public L2 levels for the requested size, refuse insufficient public-book liquidity, apply adverse 5-bps model and 10-bps assumed fee, label every fill `SYNTHETIC_BOOK_WALK_FULL_FILL`. Reject if marketable limit cannot fill within its price limit. Passive limit touches DO NOT create fills merely from a sampled trade price. | TESTED offline. No queue priority or partial fill model; insufficient depth means no claimed fill. Public book may disappear before real execution. |
| Funding | Exposes observed indicative funding rate and one-hour funding sensitivity for open paper positions; no settlement is invented. | **Funding cash adjustments are NOT posted**, because hourly actual settlement timing and achieved account funding have not been independently established. All paper trading performance remains provisional; do not call net P&L after actual venue funding. |
| Mark/time risk | Eight-second background sample while paper mode is enabled, no fabricated intrapoll prices. A gap >30 seconds, prolonged feed outage or restart with open position flags `EXECUTION_OUTCOME_UNCERTAIN` and halts new execution. Multiple correlated cross-margin liquidation sequence is flagged uncertain. | TESTED offline. Even 8-second samples cannot reproduce every tick, liquidation or first-touch event. Owner may explicitly close an uncertain position at a fresh book with an unverified flag; its result remains excluded from *verified* performance claims. |
| Cross margin and stress | Separate $100K model with shared margin, estimated 0.5% maintenance requirement, assumed 15-bps liquidation buffer. Tests cover leverage 1×,5×,10×,25×,50×, insufficient equity, combined correlated positions, sharp movements, stale feed, account continuity. | TESTED model arithmetic, not exchange-equivalent thresholds. Venue max leverage metadata is recorded, but not used to claim the venue supports every synthetic setting. |
| Financial audit | Append-only logical SHA-256 chained events with last-state digest and cash reconstruction; reuses read-only `ledgerIntegrityV703` reconciliation and independent replay of opening and closing synthetic prices using immutable sampled order-book evidence; nonreconciliation blocks new activity. No hidden balancing transaction. | TESTED local-only; not independent external account attestation or cryptographic signature. |
| Manual UI | `derivatives-terminal-v704.html` with source/mark/funding/OI, multi-period OHLCV candles, interactive zoom/crosshair, SMA20, EMA20, RSI14, volume, simulated order ticket, positions, order cancellation, margin and audit. Accessible from Mission Control, old terminal and intelligence rail. | Frontend syntax, static IDs and 2/2 JavaScript DOM/canvas harness fixture tests verified. Browser screenshot/interaction acceptance **PENDING** because Chromium navigation was blocked by the sandbox administrator. No actual Windows UI validation yet. |
| Research / Meridian / Circuit | Original v703 research-to-paper trade bridge, Meridian/Circuit review, and manual v691 spot terminal are retained unmodified. | New Mode B currently supports manual fictional trading; it is **not automatically enrolled** in Meridian/Circuit execution. No silent research-to-perp routing. Future extension requires separate Owner-approved trade-source and venue-risk analysis. |
| Trading model status | New journal and audit mark all closes `PROVISIONAL_FUNDING_UNSETTLED` or `EXECUTION_OUTCOME_UNCERTAIN`. Audit does not output a verified win-rate or verified net P&L. | Does **not** prove agent alpha or actual exchange profitability. |

## Tests and unresolved failures

- New tests: `nexus/tests/derivativesV704.test.js`: **22/22 passing**. They cover provider schema and source metadata, candles, spot isolation, order-book depth, limits, margin stress, stops, correlated liquidation ambiguity, outage, tampering, restart and API guards.
- Additional JS/DOM/canvas harness: `nexus/tests/derivativesUiV704.test.js` **2/2 passed**, exercising real UI scripts against **fixture REST data**. This is not Chrome browser visual acceptance.
- Selected regression suite: **76/76 passed**, including derivatives, DOM canvas harness, legacy terminal, v7 bridge and recovery. Run `VERIFY_V704_RELEASE.bat`. No real model calls.
- Full `node --test tests/*.test.js` should be run without exclusions. **Full v7.0.4 suite: 803/808 passed, 5 failed**. Failures exactly: `liveDesktopReadiness.test.js`, `messaging.test.js`, `researchHandoffsViewer.v14.test.js`, `step5ServerPatch.v14.test.js`, `step6bInstaller.v14.test.js`. They relate to missing historical installers/fixtures and the installed dependency, not necessarily new market-mode defects. Do not invent files or remove tests to force green.
- `scripts/integration-audit.js` covers structural wiring; it is not a browser or provider acceptance test.
- **LIVE PROVIDER NOT VERIFIED:** container cannot resolve `api.hyperliquid.xyz`; direct HTTP test returned DNS resolution failure.
- **BROWSER NOT VERIFIED:** sandbox Chromium denies navigation with `net::ERR_BLOCKED_BY_ADMINISTRATOR`, even on localhost and file URLs; static JS syntax and DOM IDs are not proof of functioning browser interaction.
- **REAL HERMES NOT VERIFIED:** 32-call meeting and Meridian/Circuit live runs remain out of scope of offline fixtures.

## Data sources and exclusions

Provider info API: `https://api.hyperliquid.xyz/info`. Public read operations only (POST is necessary for this provider's read-only `/info` endpoint). No private account, no signed trade, no wallet, no `/exchange` route, no API key, no Coinbase/Binance account connection. The backend keeps a strict four-symbol allowlist BTC, ETH, SOL, DOGE.

Every market observation retains `at` (source book time), `retrievedAt` (local time), `markProviderSourceTimestamp:null` (absent), provider string, market type and `sourceDigest` (hash of provider payload). Perpetual book data is not proof of executable liquidity.

Execution outputs distinguish **observed market data**, **synthetic fill**, **uncertain path**, **funding estimate**, **paper account event**. Under uncertain paths, positive paper outcomes are not counted as verified profitable trades.

## Windows installation / migration

1. Download the complete ZIP and extract into a **new folder**. Do not overwrite v7.0.3. Make a private backup of your previous `LunaDesk_MAIN/nexus/data` before changing either installation.
2. Run `VERIFY_V704_RELEASE.bat`. This checks SHA-256 source hashes, integration code, and offline regression tests. If anything fails, do not import.
3. Stop **both** old and new servers. Run `IMPORT_V704_HISTORY.bat`, enter your actual old `LunaDesk_MAIN`, inspect the `--dry-run` report, then explicitly approve the copy-only nonsecret import. It does not overwrite existing destination files. Verify the original spot account's actual cash, positions and order count and the preserved meeting transcripts.
4. Run `START_LUNADESK_HERMES.bat` and open `http://127.0.0.1:3020/derivatives-terminal-v704.html`. This new Mode B begins with **a different $100,000 starting balance**, not your previous paper trading gains/losses; the legacy account remains available at `trading-terminal-v691.html`.
5. Run `RUN_WINDOWS_V704_ACCEPTANCE.bat` from the new installation. It makes read-only requests to the live local service, public BTC perpetual snapshot, completed candles and account reconciliation. **It does not certify actual exchange fills**, complete tick coverage, Hermes calls or Windows history reconciliation.
6. Start the new account only with explicit `SIMULATION ONLY` approval. First do a small modelled trade at 1×; review the opening price, book provenance, fees, margin and close records; run the ledger audit. If the provider fails or risk halts, do **not** use the trade's provisional P&L as proof of performance.
7. If migration, journal integrity or monitoring fails, close new instance and revert to the backed-up v7.0.3 installation. Never overwrite the original account to resolve a discrepancy.

## Acceptance status table

| Gate | Status |
|---|---|
| Source code implemented | IMPLEMENTED |
| Fixture-based data schema, risk, 50× stress, restart and separate account tests | TESTED |
| Original v703 research/agent/spot terminal preserved | TESTED (selected regression/source checks) |
| Real public Hyperliquid data retrieved from Owner's Windows installation | PENDING |
| Browser chart and controls observed working against the actual Node API | PENDING |
| Actual private history migrated and account balances compared | PENDING |
| 32 genuine Hermes research completions and two authenticated trading-agent completions | PENDING |
| Venue-equivalent funding, realized exchange order fills, actual liquidation path | NOT CLAIMED / NOT AVAILABLE |
| Real-money execution | DISABLED |

**Verdict:** Directive 006's market-integrity and conservative paper-simulation improvements are packaged as an offline-tested cumulative release; **operational acceptance remains pending**. Do not infer that this simulator proves a profitable or executable trading strategy.
