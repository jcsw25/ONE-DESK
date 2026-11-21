# Luna Desk v7.0.8 — Institutional Alpha Validation & Evidence-Based Trading Memory

**Authority:** LD-MASTER-001. **Baseline:** v7.0.7. **Date:** 19 November 2026. **Scope:** LD Directive 008 (Institutional Alpha Validation) with the compatible earlier *Evidence-Based Strategy Evaluation & Trading Intelligence Memory* provisions integrated selectively. **No real-money execution.**

## What was actually implemented

1. **Strategy registry (IMPLEMENTED, OFFLINE TESTED).** Immutable SHA-256 checked records for predeclared existing fixed rules (`ma-crossover`, `reversion`, `breakout`), source/rationale, market, versions, creation time and original hypothesis. Explicit `DRAFT` stage. There is no arbitrary LLM-authored code execution; qualitative ideas remain research hypotheses until expressed in a registered deterministic rule.
2. **Expanded asset coverage (IMPLEMENTED, OFFLINE TESTED).** Existing `quantDataV4.js` now has BTC/ETH/SOL/DOGE catalog entries; a new explicitly invoked read-only Hyperliquid public daily-candle import validates selected instrument identity, intervals, duplicates, OHLCV and closed-bar status. Availability varies by instrument and venue, and the importer cannot manufacture five years of history. This is not a full institutional history-provider integration.
3. **Matched experiments (IMPLEMENTED, OFFLINE TESTED).** Both baseline and memory variants use identical immutable dated observations, long/flat fixed strategy, lagged signals (`t-2`), reference bar (`t-1`), return bar (`t`), explicit fee/slippage assumptions, three forward non-overlapping OOS evaluation windows, buy/hold, cash and complement placebo. Actual frozen-rule transaction-cost stresses 1x/2x/4x are computed, not just labelled. OOS trace is retained with signal, execution-reference and observation dates.
4. **Statistical summaries (IMPLEMENTED, OFFLINE TESTED).** Historical net return, annualisation where meaningful, volatility, Sharpe, maximum drawdown, trade/bar diagnostics, Sortino, and exploratory circular-block-bootstrap intervals with Bonferroni adjustment. The intervals are *not* a formal correction for adaptive strategy invention or repeated exposure to the same holdout. A subsequent experiment reusing a dataset is explicitly marked `REUSED_HOLDOUT_SELECTION_BIAS`.
5. **Trading intelligence memory (IMPLEMENTED, OFFLINE TESTED).** An append-only hashed research memory links lessons to existing experiments, observed regimes and fixed risk-reduction protocol. Two categories are `VERIFIED_OBSERVATION` and `INTERPRETATION`; verified status requires a provider-path source rather than synthetic input. `availableAt` is always the actual server record time. Memory **cannot** alter a decision dated before it existed. Its sole research-stage adjustment is a predetermined 0.5x research exposure in the same documented regime; it cannot veto, create or close any account order. When no eligible historical memory exists, baseline and enhanced results match exactly, not fabricated uplift.
6. **Prospective shadow journal (IMPLEMENTED, OFFLINE TESTED).** Fresh closed provider candles required. Owner approval precommits LONG/FLAT, horizon, source, signal timestamp and dataset hash. A later evaluation requires *new, subsequent, closed, compatible* provider-linked observations after the precommitted target. Late/missing observations fail closed. Shadow returns are directional observations, **not** recorded portfolio profits, or broker fills.
7. **Evidence-based qualification (IMPLEMENTED, OFFLINE TESTED).** Conservative deterministic classification `NO_DEMONSTRATED_EDGE` or `PROMISING_BUT_UNPROVEN`, depending on source and exploratory results. Explicit Owner reviews (`REJECT`, `REQUEST_MORE_EVIDENCE`, limited `APPROVE_SHADOW`) are research permissions **only**. The implementation does **not** certify any strategy `PAPER_ELIGIBLE` or `PAPER_ACTIVE`; these require future independent, sufficient prospective evidence and separate Owner acceptance. No model opinions are allowed to override the evidence rules.
8. **Agent read-only integration (IMPLEMENTED, OFFLINE TESTED).** The Trading page's existing Meridian/Circuit/Dimon chat receives a bounded, evidence-labelled summary of the most recent research on the selected asset. It does not auto-call an agent, dispatch a paper order or grant model execution authority. The v7.0.7 One-shot paper mandate and the two $100K accounts retain their existing governance.
9. **Owner interface (IMPLEMENTED, source-tested).** The existing Strategy Laboratory links to `alpha-validation-v708.html`: strategy registry, dataset selector/import, genuine matched experiments, evidence-linked lessons, prospective signal and outcome review, report reproduction, visible limitations and archive status. No decorative trading controls. All write actions use the existing local Governance Owner token; tokens are not saved in the browser.
10. **Persistence/reproducibility (IMPLEMENTED, OFFLINE TESTED).** A new isolated `nexus/data/alpha-v708/alpha-journal.json` is created on first use. Stored versions, experiments, lessons, shadow signals, outcomes, owner reviews and event links are integrity checked; detecting an external on-disk modification fails closed. A saved experiment can be independently re-run against its immutable dataset and preserved memory snapshot.

## Limitations / not yet implemented as a validated empirical claim

- No demonstrated profitable strategy, no statistically validated alpha, no exchange-confirmed fills, no live brokerage transactions.
- BTC/ETH/SOL/DOGE provider candles may be incomplete; five years are not guaranteed. Funding, order-book queue, borrow, market impact and true derivatives fills are **not** modelled by this research engine.
- Current work uses predeclared *existing* deterministic long/flat rules. It does not create an unrestricted strategy-DSL, learnable parameters, production-grade purged/nested CV, certified untouched holdout or automatic 30-signal performance promotion. Old v5.5 anchored selection module remains present. Do not interpret the OOS research trace as actual execution.
- The shadow ledger is Owner-initiated and settled when fresh post-horizon evidence has been imported; no continuous unapproved provider fetch or automatic market trade is started. `PAPER_ACTIVE` is deliberately not granted.
- The old financial accounts are completely separate from new alpha archive; `nexus/terminalPaperV691.js`, `nexus/derivativesPaperV704.js` and their journals are unchanged.
- The full live Windows startup, authenticated paid Hermes conversations, external provider response success, complete actual chart/browser click validation and prospective outcomes are **PENDING** until observed.

## Test evidence

- Focused v7.0.8 alpha tests: **32/32 PASSED**. Coverage includes source classification, version immutability, strategy mismatch, Owner consent, OOS windows, no lookahead, future-mutation invariance, no fictional memory uplift, timestamp-safe lessons, real cost stress, resampling labels, persistence and tamper detection, provider identity, prospective shadow precommitment, no early settlement, post-horizon-only settlement, holdout reuse marking, no order endpoints.
- Complete Node test suite after v708 changes: **886 PASSED / 891 TOTAL, 5 FAILED**. The same five historical failures remain from v7.0.7. They are **not** excluded:
  - `liveDesktopReadiness.test.js`: old launcher `START_LUNA_DESK_DEMO.bat` missing from cumulative archive (fixture/environment).
  - `messaging.test.js`: missing historical dependency (see full log; requires review before reclassification).
  - `researchHandoffsViewer.v14.test.js`: historical private research record fixture `LD-R4-20261117.json` missing; never substitute invented private user research.
  - `step5ServerPatch.v14.test.js`: historical installer module unavailable.
  - `step6bInstaller.v14.test.js`: `scripts/install-step6b.js` absent in cumulative release. Do not fabricate a legacy installer just to pass tests.
- Express and browser navigation are unavailable in this sandbox, so complete local HTTP and interactive Windows verification are **not observed**. Source presence is not evidence of functional live connectivity.
- No paper-account files or external financial records were changed in this source tree.

## Acceptance and rollback

1. Keep v7.0.7 unchanged. Extract v7.0.8 to a different folder.
2. Run `VERIFY_V708_RELEASE.bat`. Review any failures before launch.
3. Stop both app instances. Run `IMPORT_V708_HISTORY.bat` with the previous `LunaDesk_MAIN` path. Inspect dry-run before typed consent. Import uses existing copy-only v7.0.5 historical importer, which verifies both spot and derivatives account state. No credentials are copied.
4. After starting `START_LUNADESK_HERMES.bat`, run `RUN_WINDOWS_V708_ACCEPTANCE.bat` (read-only live endpoint checks).
5. Visit `http://127.0.0.1:3020/alpha-validation-v708.html`; register one strategy and, after importing a legitimate dataset, run a controlled experiment with Owner token; reproduce it, review warnings and restart to ensure persistence. Optional Hermes research questions require separate Owner authorisation via existing Messaging/Trading page.
6. Compare old and imported paper cash, open positions, orders and financial journal hashes. Never combine two $100K accounts. On any discrepancy, stop the new app and return to untouched v7.0.7; do not copy new records backwards.

### Acceptance status table

| Gate | Status |
|---|---|
| Source strategy/memory/shadow research implementation | IMPLEMENTED |
| Focused experiments and no-lookahead offline tests | OFFLINE TESTED |
| Complete legacy regression suite | 886/891; 5 historical failures |
| Genuine live provider OHLCV | PENDING |
| Actual Windows startup and interactive browser | PENDING |
| Authenticated Hermes agent reviews | PENDING |
| Future prospective shadow accuracy | PENDING |
| Statistically verified positive alpha | NOT ESTABLISHED |
| Real-money brokerage execution | DISABLED |

**No production or economic readiness claim is made.**
