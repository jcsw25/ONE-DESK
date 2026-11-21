# Luna Desk Studio v7.0.3 — Directive 005 Implementation & Acceptance

**Release:** v7.0.3, cumulative from v7.0.2. **Mode:** Owner-controlled FICTIONAL paper trading; no real-money execution. **Date:** 19 November 2026.

## Executive verdict

- **IMPLEMENTED (source verified):** owner-approved v7 committee-to-Meridian/Circuit paper-trading candidate bridge, hashed candidate and trading events, order/position/close provenance, independent cash and order/position ledger reconciliation, market execution assumption improvements, unified Owner dashboard, read-only financial reporting and safe copy-only migration.
- **TESTED (injected fixtures):** New end-to-end fixture demonstrates an actual 32-turn committee service using injected authenticated-response fixtures, authentic-response-shape Meridian/Circuit adapters, a synthetic paper fill, reconciliation, realized net P&L and safe reload. Other tests cover no-trade/rejection, permission failures, duplicate candidates and trades, interrupted processing, 1×/5×/10×/25×/50× margin accounting and tamper detection.
- **LIVE VERIFIED:** Google Drive upload only after file is distributed and verified. **No Windows / real Hermes / real market-data provider acceptance is claimed.** Browser test executed Chromium HTML/CSS/JS against explicitly mocked REST responses, not the live server.
- **PENDING:** 32 real Hermes completions, real Meridian/Circuit calls, actual Coinbase/Hyperliquid provider responses, Owner's private ledger migration, Windows restart with open positions, long-horizon forecast settlement, exchange-equivalent 50× liquidation behavior, five legacy regression failures.

## Audit evidence

See `V703_BASELINE_SOURCE_AUDIT.md`: contemporaneous source-based baseline diagnosis of v7.0.2, including disconnected terminal and research records; incomplete order-state verification; public spot ticker not a perpetual mark; missing full live operational validation; five older test failures. See `V703_ARCHITECTURE_AND_DATA_CONTRACTS.md` for IDs, endpoints, data stores and the decision graph.

## Summary by directive section

| Directive | Implemented changes and verification | Explicit limits |
|---|---|---|
| 1 Baseline audit | Inspected committee, Hermes, market data, forecast, terminal paper/agent/market routes, UI, Grey, imports and tests. Baseline audit included. | No access to Owner's actual Windows runtime or real private archives. |
| 2 Research bridge | `tradingIntegrityV703.js` requires eight complete final ballots, verified evidence digest, matching real saved CIO/CEO IDs, and an unmodified committee decision. Candidate created only with Owner approval. Separate permissions for two Hermes requests and a potential PAPER order. Meridian and Circuit use existing genuine completion path and can veto/decline. | No implicit auto-trading; v7 committee decision never authorizes a trade. Meeting must be recent (15 min) to start paper review; no hard promised execution price. |
| 3 Audit trail | Stable hash-derived candidate ID, source case/meeting, frozen source digest, raw agent completion IDs and hashes, explicit paper authorisation ID, order/position/close research links, append-only logical SHA-256 event chain and exportable candidate audit. Manual trades remain `OWNER_MANUAL` with no invented committee attribution. | SHA-256 protects accidental/tampered records under local trust assumptions, not a separately signed independent audit service. Old unlinked orders remain unlinked. |
| 4 Cross-margin realism | Retains $100K synthetic cross account and 1×–50×. Reads observed spot bid/ask where available, rejects inverted/excessive spreads, avoids optimistic bid/ask limit fills; adds sampled gap uncertainty and synthetic-fill flags. Opening/closing/fees and leverage run through deterministic checks. | **NOT** a genuine perpetual derivatives simulator: no exchange mark, authenticated book depth, realistic funding settlement, partial fills or intrapoll liquidation guarantee. Without bid/ask, historical limit quote-touch behaviour remains and is labelled unverified. |
| 5 Financial ledger | Independent reconciliation recalculates opening fees, closing net (including carry and liquidation fees), order/position consistency, cash, equity and margin. State hashes protect newer orders/positions/marks and block on discrepancies. Never invents adjustments. | Imported legacy journals lack newer state snapshots until new recorded events; cross-process filesystem writes are unsupported. |
| 6 Outcomes | Closed-trade realized net P&L, profit factor, win rate, average win/loss, leverage/margin exposure, per-market and source-candidate reporting; drawdown based on recorded equity snapshots. Forecast accuracy remains in the separate immutable v7 forecast service. | Causal agent skill, actual exchange P&L, historical alpha, strategy-regime comparisons without source linkage, and reliable high/low gap outcomes are unavailable—not invented. |
| 7 End-to-end | One fixture test runs 32 committee turns, creates eight final receipts, commits 16 forecast records, produces authorized candidate, runs 2 Hermes-shaped agent replies, books a paper order, closes a position and reloads account/committee/bridge safely. Failing/negative cases added. | This is a Node.js fixture with injected responses, NOT an observed live provider workflow. Private migration and Windows Reality pending. |
| 8 Legacy tests | Full Node test suite run without exclusions. Five old baseline failures diagnosed precisely. New browser HTML/JS controls verified through Playwright simulated endpoints. | Five old failures unchanged; see below. Linux runtime lacks installed Express. Cannot prove chart performance with old browser logic by new UI fixture checks. |
| 9 Owner interface | New `trade-integrity-v703.html` responsive dark workspace with true status routes, completed meeting selector, explicit candidate creation, separate model and paper permissions, ledger and P&L display, audit download and offline reconciliation. Links from existing v7 intelligence and trading terminal workspaces. | Visual browser test uses simulated API responses; actual data must be proven in Windows. |
| 10 Preservation | v7.0.2 source retained and modified in place (new full copy). Existing agents, Hermes, committee recovery, Grey, Community, Messenger, terminal and forecasts remain. Unmodified original installed user data never overwritten. | A newly extracted ZIP has no actual prior P&L. Import Owner's ledger; **never treat fresh $100K fixture balance as a migration success**. |
| 11 Delivery | Full cumulative ZIP with source, SHA-256 manifest, new tests, documentation, Windows verification, acceptance and import batch scripts. | Completion of full live acceptance is still pending. |

## Automated and browser evidence

| Verification | Actual result |
|---|---|
| New `tradingIntegrityV703.test.js` | **11/11 passed** (includes complete injected 32-turn + 2-agent + paper + restart chain) |
| Selected v703 + v702 recovery + v7 committee + v6.9.2 trading regressions | **71/71 passed** |
| Full repository test discovery | **779/784 passed, 5 failed** |
| `scripts/integration-audit.js` | **Passed** — source structure, policies, mount presence |
| Chromium desktop and mobile interactive controls | **Passed** using mocked REST API responses; NO provider/model contact |
| Release SHA-256 verification | Run `VERIFY_V703_RELEASE.bat` on extracted archive. Manifest produced during packaging. |
| Actual Windows + authenticated Hermes + external market provider | **PENDING** |

### Five historical test failures (not suppressed)

1. `liveDesktopReadiness.test.js`: references absent `START_LUNA_DESK_DEMO.bat` from earlier distribution. No fake demo launcher added.
2. `messaging.test.js`: `express` package not installed in this isolated Linux test runtime; application dependency declared in `nexus/package.json`. Not evidence of a Windows fault.
3. `researchHandoffsViewer.v14.test.js`: original private `nexus/institution/researchRecords/LD-R4-20261117.json` with pinned SHA-256 is absent. No invented research transcript added.
4. `step5ServerPatch.v14.test.js`: historical `scripts/patchStep5Readiness` source absent. No invented installer added.
5. `step6bInstaller.v14.test.js`: original `scripts/install-step6b.js` and reviewed baseline fixtures absent. No invented legacy installer added.

These tests must be restored only from authentic original artifacts, corrected against actual code, or formally retired with traceable rationale. A green full-suite score cannot be claimed.

## Windows: install, migrate, verify and roll back

1. Extract `LunaDesk_Studio_v7_0_3_Institutional_Trading_Integrity_FULL_APPLICATION.zip` into a **new folder**, without overwriting v7.0.2. Keep a separate offline backup of the old `LunaDesk_MAIN` and private runtime `nexus/data`.
2. Run `VERIFY_V703_RELEASE.bat`. If hashes or selected tests fail, **do not import**.
3. Stop **both** servers. Run `IMPORT_V703_HISTORY.bat`, enter the actual old `LunaDesk_MAIN` path, inspect the `--dry-run` report, then type `IMPORT HISTORY` to copy only files not already present. The importer excludes credentials and doesn't replace destination files.
4. Start `START_LUNADESK_HERMES.bat` from the new folder. Open `http://127.0.0.1:3020/trade-integrity-v703.html`. Run `RUN_WINDOWS_V703_ACCEPTANCE.bat` to validate local read-only service routing and ledger balances (no paid calls).
5. **Compare** paper wallet, prior realized P&L, positions, pending orders, all source hashes, v7 meeting count and forecast count with old installation. If any discrepancy, stop new paper execution and revert to intact old folder; do not reset or silently adjust wallet.
6. Only then run an **Owner-approved** live v7 committee if you accept the provider-dependent 32-call spending, create a candidate, explicitly consent to **two additional** Hermes calls and PAPER-only execution, inspect the resulting order, then close and reconcile once observed quotes permit. Export the candidate audit.
7. For failed/uncertain agent review, use **Reconcile interrupted review** first; this checks saved work and issues zero model calls. If the earlier provider outcome remains unknown, do **not** automatically retry it.

The new candidate feature cannot retroactively convert a v6.2 or historical v7 research note into an authenticated v7.0.3 order. A completed recent v7 meeting is required for new linked paper orders.

## Open acceptance gates and requested empirical evidence

- **REAL MODEL:** 32 real Hermes responses with gateway initiation/complete receipt IDs, original evidence digest, 8 independent opening ballots, 8 challenges, 8 responses and 8 final votes; then actual Meridian and Circuit responses. Record unknown cost/usage if provider does not report.
- **REAL MARKET:** Coinbase public ticker/bid-ask timestamps, venue freshness, observed candle indicators, missing perp mark/funding distinction. Do not claim perp liquidation realism from spot samples.
- **ACCOUNT:** Actual imported wallet balance **not merely $100,000**, existing open positions and pending orders, crossed markets, fee correctness, risk and gap flags, durable ledger after actual restart.
- **CANDIDATE:** Original v7 decision still preserved. Owner permissions and paper order source `MERIDIAN_CIRCUIT_REVIEWED`. Real paper position and close reconcile with source-linked journal.
- **SECURITY:** No real brokerage keys, wallet signing, authenticated order API, or real-money execution. Two separate Node processes against one runtime data directory are not supported.
- **FORECAST:** Actual source-backed horizon settlement and objective performance evaluation require time and out-of-sample observations. Paper wins are not sufficient to establish alpha.

**Verdict:** Directive 005 implemented as an **offline-tested engineering release**. **NOT fully accepted in production** until the Owner's Windows/Hermes + market-data and private-history acceptance gates are observed and preserved.
