# Luna Desk Studio v6.9.2 — $100,000 Cross-Margin Paper Account

**Release:** 19 November 2026. Full cumulative application built directly on the v6.9.1 Advanced Terminal branch. This does not merge the separately reported v6.10 Telegram development. **PAPER ONLY; no exchange account, keys, borrowed assets, trading venue or live orders.**

## What is implemented

- **One persistent fictional USD account**, initial wallet $100,000. Long/short orders on BTC, ETH, SOL and DOGE share **cross margin** across all open positions; no separate per-market balances.
- **Leverage 1×–50×** at time of order, integer, with the initial margin collateral reserved as `notional / leverage`. Margin is not a cash debit. Entry fees are debited from wallet; exits settle signed P&L after exit costs back into the **same wallet**.
- **Available cross margin** = marked account equity − initial margins of open positions − reserved margins of pending orders. **Equity** = wallet + mark-to-market unrealized P&L (estimated close fees and short carry included). **Realized P&L** = wallet − $100,000, including accumulated entry fees; individual `roundTripNetUsd` includes entry fees.
- **Fee/slippage estimates:** entry 10 bps, exit 10 bps and price slippage 5 bps per side. Short borrow charge is 300 bps annualized as an illustrative proxy, not true perpetual funding. Maintenance rate 0.5% of current gross mark value, plus an approximate 15-bps liquidation buffer/fee. No real Binance/Coinbase risk-tier or liquidation formulas are claimed.
- **Risk control:** stop distance 0.2%–5%, target 0.2%–15%, per-order estimated gross stop loss + both-side estimated costs <=10% of current *equity*, $10,000 daily realized-loss kill switch, maximum four open positions and 12 pending orders, quote freshness checks. These do not guarantee a maximum loss in gaps.
- **Cross liquidation** when marked equity <= maintenance margin + liquidation fee buffer. It attempts to close **all** observed open positions using the most recent fresh public ticks. If any quote is unavailable, the affected position is held and explicitly flagged; no fabricated quote or fill is produced.
- **Manual Market/Limit tickets** with leverage slider and 1×, 3×, 5×, 10×, 20×, 25×, 50× presets, margin/risk preview, STOP/TAKE, close and cancel controls. A confirmation dialog precedes each fictional order.
- **Agent trading:** Meridian proposes a bounded cross-margin paper research trade (agent cap 5×, notional $2,500); Circuit independently reviews via real Hermes completions. No authentic completion or veto means no trade. Owner manual orders can use up to 50×.
- **Charts:** existing v6.9.1 multi-period Coinbase public OHLCV candlesticks, volume, SMA, EMA, Bollinger, RSI, MACD, crosshair/zoom/pan, local trend/level tools and L2 book. New account **equity history chart**, persistent order/history tables and wallet/available/used/reserved/maintenance margin and health metrics.
- **Persistence:** account ledger is `nexus/data/terminal-v691/ledger.json`. Hash-chained journal captures submissions, openings, observations, closes, stops, liquidations, margin migration and account snapshots. Duplicate client IDs remain idempotent. v6.9.1 schema-1 journal is migrated in place *after the file is copied*, keeping historic events and $ balance unchanged, preserving old 1× positions. A journal-derived wallet reconciliation rejects unexplained cash changes after migration; any unaccounted legacy balance is explicitly checkpointed at migration. On every server restart paper trading is OFF until explicitly enabled.
- **Account import:** `IMPORT_V692_CROSS_ACCOUNT.bat` performs validated copy-only migration of previous terminal ledger, never overwrites new or old records, and optionally copies bounded agent-work history. `IMPORT_V691_HISTORY.bat` still handles selected chat/community records only. Private `nexus/data`, `.owner`, credentials are absent from release ZIP.

## Technical paths

| File | Role |
|---|---|
| `nexus/terminalPaperV691.js` | v6.9.2 shared cross-margin calculation, synthetic fills, realized/unrealized P&L, restart migration, maintenance, liquidation, journal |
| `nexus/terminalRoutesV691.js` | local-only paper routes, Owner confirmations, live-reference quote observation loop |
| `nexus/terminalMarketV691.js` | read-only Coinbase public BTC/ETH/SOL/DOGE ticker, candles, depth and stats |
| `nexus/terminalAgentsV691.js` | Hermes completions from Meridian then Circuit, 5x agent cap, veto |
| `nexus/public/trading-terminal-v691.{html,css,js}` | trading screen, indicators/drawings, margin/positions dashboard and equity curve |
| `scripts/import-v692-cross-account.js` | explicit safe migration of previous account ledger |
| `nexus/tests/terminalCrossMarginV692.test.js` | cross-margin arithmetic, combined P&L, margin reservations, liquidation, migration and UI checks |

## Practical example

- Start: **$100,000 fictional**; no open positions, available margin $100,000.
- Open $5,000 notional BTC at 50× leverage: **$100 initial margin** reserved, **$5 entry fee** immediately debited from wallet, further mark/estimated-close costs reduce marked account equity.
- If price later rises 1% on a long, the **gross position P&L is about +$50**, not $50 multiplied by 50 again. The selected leverage controls margin reservation, not notional P&L a second time. Close at a verified observed quote and net P&L (including fees and slippage) is reflected in wallet and in subsequent available margin.
- A 2% adverse move on 50× notional approximates a full initial-margin loss, before fees. **Cross** positions can consume other free wallet equity, so this is *not* an exact isolated liquidating price.

## Critical limitations

This is a **simulation of leveraged synthetic instruments** based on Coinbase public **spot** quotes. It is NOT a Binance Futures or Coinbase perpetual implementation. There is no actual financing, perpetual basis, real-time funding, matching-engine order queue, real exchange bankruptcy price, mark index, insurance fund, real order fills or account connection. Liquidation is only checked when quotes arrive, approximately every 30 seconds while Node and paper mode are enabled. Severe price gaps can cause realized negative equity in the simulation. Stop/limit behavior is best-effort observed-price sampling, **not** execution guarantees. Do not use this build with real money. Later work should prove live Windows/Coinbase/Hermes acceptance and reconcile trading data independently.

## Verification (offline fixture-based)

- Focused old + new terminal tests: **19/19 pass**.
- Full existing Node discovery: **727/732 passed, 5 older/environment-dependent failures** (`liveDesktopReadiness`, `messaging`, `researchHandoffsViewer.v14`, `step5ServerPatch.v14`, `step6bInstaller.v14`). These were not hidden or certified green.
- Browser self-contained fixture smoke: candlestick and indicators render, changing leverage 5× to 50× updates margin preview, SMA/Bollinger/MACD controls work, and no JavaScript errors were observed; mobile 430px avoids horizontal overflow. **This is not a live Coinbase/Windows application check.**

## Owner installation and acceptance

1. Extract **the complete v6.9.2 ZIP into a new directory**. Keep previous v6.9.1/v6.9 and their user data intact.
2. If you have existing v6.9.1 paper P&L, **stop both apps** and run `IMPORT_V692_CROSS_ACCOUNT.bat` *before launching the new one*; verify the preview shows the previous balance, orders and hash chain. If you skip this, a newly independent ledger starts at $100,000.
3. Run `VERIFY_RELEASE.bat` and `RUN_WINDOWS_V692_ACCEPTANCE.bat`; launch `START_LUNADESK_HERMES.bat`, open `/trading-terminal-v691.html`, enable paper mode, place one small paper order, close it, verify wallet arithmetic, then restart and confirm balances persist while paper mode is OFF. Next test one pending limit, simulated stop, and an Owner-approved Meridian/Circuit review.
