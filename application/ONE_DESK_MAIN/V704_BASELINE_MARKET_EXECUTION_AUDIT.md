# v7.0.3 Source Audit — Before Changes (Directive 006)

Scope: full source available in archived v7.0.3 build; read-only review before v7.0.4 changes. No Owner runtime or private ledger was inspected.

## Verified observations from source

1. `terminalRoutesV691.js` obtains Coinbase public exchange spot ticker values for manual/agent paper orders. Quote reads are cached for 5 seconds unless forced; scheduled `monitor` polls every 30 seconds when server is active. No continuous price-path evidence.
2. `terminalMarketV691.js` validates ticker timestamps (90-second maximum quote age), bid/ask inversion, historical candles and level-2 book shape, but the spot paper ledger itself has no derivatives marks, exchange-specific funding or venue margin tiers.
3. `terminalPaperV691.js` enforces a single synthetic USD cross account; leveraged P&L uses position quantity, not leveraged P&L again. Synthetic assumptions: 10 bps trading fee, 5 bps execution slippage, short borrow is 300 bps annually; 0.5% maintenance requirement and 15 bps liquidation buffer. Assumptions are global constants and not venue-derived.
4. Spot MARKET orders use bid/ask when present and fall back to ticker price otherwise. LIMIT orders may fill on price touch without book/queue evidence (explicitly flagged `limitTouchFillUnverified`). No demonstrated book-walk or partial-fill model.
5. Stop/target/liquidation decisions are made at observed quote polls; intermediate extrema or sequence are not known. The engine logs a time gap longer than 65 seconds as `observationGapUncertain` but continues to evaluate the latest quote, so simulation outcomes may not reflect intragap liquidation.
6. Persistent state is a hash-chained JSON journal and cached order/position state. `ledgerIntegrityV703.js` recomputes fees, cash and equity and blocks on mismatches; no external exchange ledger exists. The existing account must remain unchanged.
7. The two-agent gateway in `terminalAgentsV691.js` has authentic-completion requirements and Owner consent; the research-to-trade bridge in `tradingIntegrityV703.js` is paper-only and must remain intact.
8. Existing full v7.0.3 tests reported 779/784 passes with five historical failures (legacy missing installer artifacts, private fixture, and environment dependency). Actual Windows/Hermes, real public provider responses and true exchange-execution equivalence remained unverified.

## Critical finding

A spot-referenced, sampled-price simulator should not be presented as an exchange-equivalent perpetual account. High leverage and intervening market gaps can make the simulated result misleading. Do not rewrite historical trades to fix this; introduce a separate opt-in derivatives-referenced *paper* ledger with explicit assumptions and unreconciled/uncertain result status.

## Implementation boundary

Retain the existing spot terminal and its `nexus/data/terminal-v691/ledger.json` untouched. New derivatives UI, new read-only provider service and new independent persistent paper account use separate routes and `nexus/data/v704-perp-paper/ledger.json`. Any comparison across accounts must be clearly labelled. No authenticated brokerage actions, keys, wallets or signed requests.
