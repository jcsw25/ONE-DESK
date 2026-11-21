# Directive 005 — v7.0.2 baseline audit (source inspection)

This document records source-level problems identified before implementing v7.0.3. Inspection is of the actual bundled v7.0.2 `LunaDesk_MAIN` (not a hypothetical architecture). The file was compiled into the v7.0.3 release after implementation. No live Windows/Hermes system was accessed.

| Baseline component | Source evidence | Defect, limitation, or connection |
|---|---|---|
| Evidence collection | `nexus/institution/marketIntelligenceV70.js`, Coinbase quote/candle/books, external source reading | Verified/stale/unavailable evidence snapshots exist. Missing derivative metrics are not filled with invented values. Public spot price is **not** a venue perpetual mark. |
| Committee | `nexus/institution/committeeV70.js` | 8 participants × opening/challenge/response/final, completed Hermes turn receipts, restored/Owner-reviewed interrupted calls; final CEO research decision remains `tradeApproved:false`. **No v7 committee → v6.9.2 terminal link existed.** |
| Hermes & recovery | `nexus/hermesMessaging.js`, `committeeV70.js` | Paid calls are Owner-authorised. Uncertain in-flight calls require review; provider billing metadata is not guaranteed. Existing committee recovery retained. |
| Forecast journal | `nexus/institution/forecastJournalV70.js` | Idempotent immutable research forecasts and prospective settlement, separate from the paper ledger. No verified trading outcome linkage. |
| Meridian/Circuit | `nexus/terminalAgentsV691.js` | Two actual completed Hermes replies required for a fictional paper order. Directly starts from ticker market only; **no original committee/case identifier or frozen evidence reference**. |
| Paper account | `nexus/terminalPaperV691.js` | Single persistent $100K cross wallet with synthetic leverage 1×–50×, fees and close net. Journal event hash check and cash arithmetic reconciliation existed, but **full order/position consistency and state mutations were not independently audited**. |
| Quotes/execution | `nexus/terminalMarketV691.js` | Read-only Coinbase public BTC/ETH/SOL/DOGE spot ticker, OHLCV and L2, not an authenticated derivatives venue. Market fills assumed 5 bps slippage and 10 bps fee each way, without explicit bid/ask checks in terminal paper fills. 30-second polling can miss liquidation excursions. |
| Trading UI | `nexus/public/trading-terminal-v691.html/js` | Manual market/limit paper order, charts, indicators, margin and agent panel. It did not expose a source-linked research/trade trail or deterministic ledger audit. |
| Grey | `nexus/institution/greyPerformanceV69.js` | Read-only audit remains available but its historical v6.2 research/paper workflow is separate from the newer v7.0 committee and cross-margin terminal. No retroactive attribution should be invented. |
| Persistence & import | `nexus/persistJSON.js`; `scripts/import-v70-history.js` | Atomic-style temp JSON write with fallback; copy-only import skips existing files and private credentials. User-installed actual paper records are not included in the release archive. |
| Tests | `nexus/tests/*.test.js` | On the unmodified v7.0.2 baseline run in this Linux environment: 768/773 pass, five fail due missing historical artifacts/dependency. No documented live Windows/Hermes full-chain proof. |
| Windows | `START_LUNADESK_HERMES.bat`, `VERIFY_V702_RELEASE.bat` | Launcher and offline verification present; no dedicated v703 end-to-end research/order/ledger read-only acceptance workflow. |

## Design decisions

1. **Preserve** v7.0.2 committee, Hermes, recovery, forecast and existing terminal. Do not merge incompatible v6.2 and v6.9.2 ledgers.
2. Add an **explicit Owner-created candidate** generated ONLY from a completed, eight-agent archived v7 committee meeting with consistent CIO/CEO receipt IDs and source digest; it is never an order.
3. Pass the candidate internally to the existing Meridian/Circuit agents, requiring distinct Owner consent for two model requests and potential PAPER execution. Agent veto/NO_TRADE, changed market prices and deterministic account risk checks block the order.
4. Persist a separate hash-verified candidate event chain, and embed the candidate/meeting IDs into terminal orders, positions and financial journal events.
5. Add read-only independent financial reconciliation and exposure/closed-trade metrics, fail closed on detected ledger state corruption.
6. Improve synthetic price handling using public ticker bid/ask when available; explicitly identify unverified touched limit fills and gaps. **No claim of venue-realistic derivatives liquidation.**
7. Test a complete injected 32-turn committee → 2-turn agent review → paper fill → close → restart workflow, but do NOT call fixture messages live Hermes proof.
