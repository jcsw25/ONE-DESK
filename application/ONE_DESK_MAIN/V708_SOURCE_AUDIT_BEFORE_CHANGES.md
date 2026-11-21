# LD-008 — Source-level audit BEFORE v7.0.8 changes

Baseline: v7.0.7 full source, copied unchanged to a new v7.0.8 directory before this audit.

## Inspected implementation

- `nexus/quantDataV4.js`: immutable SHA-256-addressed datasets, dated ascending OHLCV, synthetic fixture, unverified manual import, limited public Hyperliquid BTC candle import. Its provider flag means a public fetch path, **not** independently verified economic suitability. Current catalogue contains 5 legacy assets, not full historical BTC/ETH/SOL/DOGE ingestion.
- `nexus/quantResearchV4.js`: three fixed, long/flat rules, delayed signals (`t-2`), hypothetical reference `t-1`, 60/40 chronological experiment split, costs as specified bps, three contiguous holdout slices. Includes limited bootstrap, records research not executable fills.
- `nexus/quantWalkForwardV55.js`: anchored, three-to-six OOS folds and training-only selection among three rules plus flat; handles fees/slippage and cost stresses. **No credible alpha promotion**; records explicitly state limited multiple-testing adjustments and no actual execution evidence.
- `nexus/quantValidationV3.js`: independently recomputes deterministic Strategy Lab artifacts and uses block-bootstrap, OOS regime windows. Does not grant brokerage or paper permissions.
- `nexus/quantPaperV4.js`: **historical bar replay only**, separate from the two main $100K terminal accounts.
- `nexus/institution/forecastJournalV70.js`: individual observed directional forecast outcomes, not paper P&L; multiple forecasts at one market event are correlated.
- `nexus/institution/tradingIntegrityV703.js`: research provenance to existing synthetic spot-referenced paper workflow; separate from strategy qualification.
- `nexus/derivativesMarketV704.js`, `nexus/derivativesPaperV704.js`: read-only public derivatives references and a separate Mode B fictional account, with explicit unverified execution assumptions.
- `nexus/terminalAgentsV691.js`, `nexus/tradingAgentChatV707.js`: Owner-approved real Hermes requests and bounded paper mandates; these are **not** evidence of a trading edge.
- `nexus/quantV4Routes.js`, `nexus/server.js`, `nexus/public/quant-terminal.html`: existing research controls and service registration; no unified strategy registry, prospective shadow research, formal experiment comparator, or timestamp-safe lessons.

## Gaps and implementation policy

1. Existing work uses reusable metrics and fixed rules, but lacks a versioned canonical strategy record with an immutable research lifecycle.
2. Archived experiments are reproducible but new bespoke memory changes to historical decisions would create **hindsight leakage** unless a lesson has a real creation/availability timestamp and is applied only to later signals.
3. No controlled matched baseline-versus-memory experiment with same dates, observations, and fee/slippage assumptions; do **not** treat lessons written in 2026 as information available in 2024.
4. No independently qualified prospective strategy shadow journal with actual post-signal observations.
5. Multiple-testing and OOS scrutiny are limited; previously observed experiments must not be relabelled untouched holdouts.
6. Paper accounts and agent approval workflows must **not be modified** by research experiments; qualification status must never grant order authority.
7. Existing public history is predominantly BTC daily candles; no claims of five years of verified derivatives history on all four coins.
8. Live Hermes, Windows launch, external market provider and real prospective accuracy will remain PENDING without observed acceptance evidence.

## Design choice

Implement a **research-only additive service** attached to the existing quant-v4 data catalogue and fixed-rule evaluator. Build immutable versions, finite reproducible OOS comparisons, evidence-linked memory (availability-at-decision gate), prospective shadow records, conservative deterministic qualification, and Owner-auditable UI in the existing Research navigation. Reuse existing data and do not create any account, broker or order API.
