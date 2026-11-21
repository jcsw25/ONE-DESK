# v7.0.5 — Windows acceptance and non-destructive rollback

This procedure must be performed on the Owner's actual Windows machine. No completed live acceptance is claimed in this release archive.

## A. Prepare

1. Retain the entire v7.0.4 folder and back up its `nexus/data` to a private external location; do not share credential or local session files.
2. Extract v7.0.5 into a NEW folder. Do not overwrite the old installation.
3. Run `VERIFY_V705_RELEASE.bat`. It verifies bundled source file SHA-256 hashes and executes selected offline tests. Do not confuse a green result with real Hermes/provider readiness.
4. Stop BOTH versions completely (port 3020 must be free). Run `IMPORT_V705_HISTORY.bat`, read the `--dry-run` file list and explicitly approve the copy-only import. The script verifies original spot and derivative ledger integrity without opening either source as an active trading account. Existing destination records are never overwritten.
5. Compare previous and new Mode A balance, positions, orders and events; do the same for Mode B. No reset to $100K is acceptable if transactions already exist. If the new account is intentionally empty in old version, it may start at an independent fictional $100K.

## B. Live read-only checks — ZERO paid model calls, ZERO paper orders

6. Run `START_LUNADESK_HERMES.bat`; the server installs official Node dependencies using npm if needed, then starts on localhost port 3020. Allow public network access to approved market sources only.
7. Run `RUN_WINDOWS_V705_ACCEPTANCE.bat`. It checks local v705 status and the 2-account contract, actual Hyperliquid public BTC perpetual mark/book snapshot, fully closed historical candles, v704 ledger reconciliation and v705 performance separation. It saves a timestamped JSON report under `ACCEPTANCE_REPORTS/`.
8. Open `http://127.0.0.1:3020/institutional-execution-v705.html` and `http://127.0.0.1:3020/derivatives-terminal-v704.html`. Verify actual rendering, chart zoom/timeframe/indicators, market quote, selected account and order ticket. Do not place an order solely because static JavaScript tests passed.

## C. Paid Owner-approved Hermes exercise — only with explicit consent

9. Configure Hermes using the existing gateway integration. Verify a genuinely completed single response with a preserved application-observed receipt (any external provider billing remains unknown unless reported).
10. Launch a v70 investment committee on BTC. The committee requires a **separate Owner approval for up to 32 paid model calls**, with exactly 8 independent opening positions, 8 challenges, 8 responses, 8 final decisions and real Rachel/Dimon receipt order. If a paid call is interrupted, use v7.0.2 committee recovery and reconcile before authorising any retry; do NOT begin another automatic meeting.
11. Within the evidence freshness window, choose Mode B and create a candidate from that completed meeting. A meeting may have expired or evidence may be stale; in that case the system should block the operation rather than fabricate current information.
12. Explicitly authorise the independent Meridian and Circuit review (up to two additional potentially paid calls). Inspect the two full responses, source references and model receipts. Circuit may BLOCK or Meridian may return NO_TRADE; this is a valid test result, not a software failure. **Do not force approval or create a fake successful trade.**
13. Only if the two agents approved and the ledger/risk checks pass, separately authorise a small fictional Mode B position (prefer 1×, small notional), and inspect the actual ledger: paper order, position, entry price, assumed fill, fees, clientOrderId, original research, both review receipt IDs and authorisation.
14. Reconcile paper balances and compare the resulting fictional cash and equity changes with independent arithmetic. Confirm original Mode A is unchanged. Test cancel/close via the relevant genuine Mode B terminal controls.
15. Restart the app; paper execution must pause again until the Owner enables it. Verify no duplicated paid calls, candidates or orders. Original and derivatives paper accounts must retain their recorded balances and history.
16. Inspect `GET /api/v705/performance` to ensure research accuracy, decision quality and provisional simulated finance are distinct. No claim of real exchange fills, venue-equivalent liquidation, funding-adjusted profitability or calibrated prediction should appear.

## D. Reporting

Report each acceptance gate as **IMPLEMENTED**, **OFFLINE TESTED**, **LIVE VERIFIED**, or **PENDING**. `LIVE VERIFIED` must identify the actual Windows timestamp, provider response (excluding credentials), real Hermes receipt and ledger order IDs. The automatic Windows script proves only its **read-only** checks; it does not run a paid meeting or submit any paper order.

## E. Rollback

If a step fails: stop the v7.0.5 process; retain its logs and backups; start the untouched v7.0.4 folder. Do not copy back a v7.0.5 trading ledger, manually “fix” balances, reprice historical positions, merge accounts, or destroy either source-of-record archive. Any manual repair requires independent audit.
