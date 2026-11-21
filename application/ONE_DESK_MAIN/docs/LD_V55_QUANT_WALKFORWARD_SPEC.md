# Luna Desk Studio v5.5 — Quantitative Strategy Development & Validation

## Authoritative source

This is an additive, deterministic validation module using the existing immutable `quant-v4` source catalogue. v5.3 Hermes observation and Owner authentication, v5.4 primary-source pipeline and four-agent research missions are all carried forward. No model calls, internet requests, or orders are used in v5.5 validation.

## Evaluation protocol (non-negotiable)

1. Require at least 300 valid daily historical bars in a source-catalogue dataset. Source catalogue already validates ascending dated OHLC rows, calendar gaps, provenance flags and hashes.
2. Pre-register the three fixed long/flat rules: MA20/MA60 trend, 20-bar mean-reversion, 50-bar breakout. No model-generated backtest code and no in-sample gradient optimization.
3. At each expanding-origin fold, use **only pre-holdout data** to select a strategy. Choose a candidate only when risk-adjusted training score is positive, training drawdown <=35%, and >=2 position transitions; otherwise hold flat. This rule itself can overfit and is not a live deployment recommendation.
4. Once selected, freeze the rule for the next non-overlapping OOS fold. Trade decisions use data through t-2; execution *reference* is t-1; OOS mark is t. Each fold starts flat; no continuity between folds is claimed.
5. Deduct specified entry/exit costs (fee + slippage basis points). Report total OOS metrics and 3-6 fold metrics: return, annualized return, volatility, Sharpe, max drawdown and turnover.
6. Include buy-and-hold, flat-cash and complement-of-selected-position placebo controls. Show sensitivity to 1x/2x/4x stated costs without reselecting from OOS results. Use a seeded five-bar block bootstrap for an **exploratory** confidence interval vs buy-and-hold; do not call it a multiple-testing-adjusted p-value.
7. Store immutable analysis fingerprints and event digests, bound daily runs, require Owner governance bearer token + explicit confirmation through HTTP. No scheduled work, no broker keys and no automated paper promotion.
8. All outputs are *BLOCKED for strategy promotion*. Verified public-candle provenance is still not real broker execution evidence. Synthetic dataset output is purely a test fixture.

## Remaining critical validation gates

- Third-party audit of data licensing, instrument specifications, split/dividend handling, corporate actions, futures roll handling, crypto funding and reference quote consistency.
- True untouched future OOS data across multiple regimes; corrected multiple-testing / strategy search adjustment and meaningful negative controls.
- Market microstructure and position sizing, exchange fees/funding/borrow, market impact, latency and orders/fills on isolated paper testnet with reconciliation.
- Human compliance review, Owner approval, platform security and full Hermes/provider trace.

**No real-money order interface exists in this release; zero authorised trading.**
