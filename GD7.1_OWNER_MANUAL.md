# GD7.1 | Trading cockpit and meeting execution

## Install

Extract the entire ZIP into its own folder. Run **OPEN_ONE_DESK_GD7_1.bat** and open the local ONE DESK URL printed by the launcher. Stop an earlier ONE DESK server before launching the new copy. The Trading Desk header should say **GD7.1**. For Hermes setup see WINDOWS_USER_MANUAL.md.

An empty installation has an empty paper account. The test position shown in the screenshots belongs to a disposable installation. To keep existing meetings and paper records, stop both installations and privately back up the entire current installation. Preserve its application data and .owner directories together when moving it. Keep the old installation for rollback. Never publish private state or overwrite a running ledger.

## Place a trade from a new board meeting

1. Open Hourly Meeting Room. Enter the question and choose the **paper instrument** that the board should trade.
2. Under **Meeting execution mode**, the default is **One paper fill on G-Dragon’s closing vote**. Set size in USD, stop-loss percentage, take-profit percentage and maximum holding time in hours. Enter your local Owner token. A standard install creates it under ONE_DESK/application/ONE_DESK_MAIN/nexus/.owner/governance/credentials.json, in ownerToken. Keep this credential private.
3. Click **Convene committee** or **Convene and route the CEO decision** and confirm the market, bracket and model budget. This authorizes one ten-turn debate and one fictional market order. It works with recurring meetings and automatic paper trading paused. On an authenticated closing LONG or SHORT ballot, the server requests a fresh quote, applies the deterministic risk rules and books the fill. The per-meeting mandate cannot change a paused account into a standing automatic trading mandate.
4. Look **directly below the live transcript**. Meeting position shows ticker, direction, open/closed state, entry, TP, SL, size, quantity, latest mark, net P&L, quote timestamp, deadline, order authority and ID. Trading Desk → Positions shows the same ledger. Leave the local server running for price monitoring and stop, target or timed exits.

For **G-Dragon to set size and exit terms**, select the CEO-sized mode and enable the prospective paper account in its management screen first. This retains the G-Dragon, Meridian and Circuit review chain and can use up to three additional model calls. **Research only** runs the original workflow. The single-fill mode uses the Owner's bracket and G-Dragon's side. The two modes record distinct authority.

## Use the meeting already on screen

Select the saved meeting in history. Under the transcript expand **Place a single Owner paper order**. Confirm the intended market, position size, stop, target, hours and Owner token, then click **Place paper order**. This uses the current quote and the saved CEO side. It does not backdate the entry or manufacture valid votes for other participants. This path incurs zero new model turns.

A finished meeting may have an invalid specialist ballot and still have an authenticated CEO closing vote. Its research status remains needs-review. A matching single-order mandate can still execute a paper simulation. An absent CEO ballot, stale price, risk limit or existing conflicting order blocks a fill and shows a reason. Duplicate submissions for the same meeting return its existing recorded trade. If the ledger is briefly busy, retry after its quote refresh.

## Trading cockpit

The top strip shows the prospective book's open positions, open notional, unrealised net result and remaining daily entry capacity. Open Market reference feeds for the broader quote strip. Select an instrument on the left to load the central chart. G-Dragon chat sits alongside it on wide screens. Use **Positions** to inspect tracked board trades, or **Manual paper desk** to open the separate derivatives ticket. Full screen and chart range controls remain available. The chart's data source and market latency may differ from the paper entry provider.

Paper brackets support BTC, ETH, SOL, DOGE, NVDA and SPY. NVDA and SPY require an entitled, fresh Finnhub quote. Fills use a simulated slippage model. Fees and short borrowing costs are estimates. Price monitoring uses sampled quotes; an intrapoll stop or target touch may be missed.

## Verification

A running Windows browser placed a USD 500 BTC SHORT in a disposable account using an explicitly synthetic meeting and a fresh Coinbase Exchange ticker. The simulated entry was 54,751.53054, TP 52,561.469318 and SL 55,846.561151. The position appeared under the transcript, appeared on Trading Desk and retained the same ID after restart. The mobile chart fit a 390-pixel viewport. No live Hermes meeting or real-money order was run.

The automated single-meeting test separately verified a meeting with an invalid specialist ballot, a valid SHORT CEO vote, recurring meetings disabled, a recorded fill, duplicate protection and a take-profit exit. Negative tests cover stale quotes, consent, limits and a mismatched side. See GD7.1_RELEASE.md for full regression counts and changed files.
