# Windows Acceptance — Luna Desk 8.2.0 INSTITUTIONAL CONNECT

**This document defines acceptance still to be performed by the Owner. It does not claim the tests have already run.**

## Phase 1 — Safe extraction and no-purchase checks

1. Keep v8.1.0 intact. Create an external backup of the source `nexus/data`. Stop every older Luna Desk server before launching the new installation.
2. Extract this **entire ZIP** into a new directory, keeping the `LunaDesk_MAIN` structure. Run `VERIFY_V820_RELEASE.bat` (hashes, syntax, selected offline tests). Do not continue if any integrity check fails.
3. Run `IMPORT_V820_HISTORY.bat`; inspect the dry run and compare existing Mode A/Mode B balances and positions. Copy only files absent from the destination after explicit consent. Do not import credentials or overwrite histories.
4. Run `START_ONE_DESK_V820.bat` to launch the local app; opening the browser alone does **not** mean Hermes or market data are connected.
5. Run `RUN_WINDOWS_V820_ACCEPTANCE.bat` while the server is running. It performs **GET-only** inspection of local app, workflow, Alpha memory and separate paper accounts. No paid requests or paper orders.
6. Open `http://127.0.0.1:3020/one-desk.html`. Check Research: choose a recorded workflow and click **Inspect shared evidence**. Confirm real meeting receipts and evidence IDs appear, not fixture entries. Check Performance recorded outcomes and Operations source-link diagnostics.

## Phase 2 — Explicitly authorised live research (potentially billed)

7. Verify real Hermes gateway availability. Explicitly authorise **one** 32-call v70 committee through existing Owner controls. Never use test fixtures as evidence of live completion.
8. Verify all eight independent opening analyses, eight named challenges, eight replies, eight final LONG/SHORT votes; Rachel CIO and Dimon CEO completion receipts, originals and archived context. Check the owner research directive was preserved.
9. In the ONE DESK Research inspector, check every contribution is source-backed, and missing evidence is marked unavailable. Compare original turns to archived Hermes receipts; no copied/fabricated replies. Ensure historical Alpha observations provided to the committee were available **before** dispatch.
10. Approve candidate creation for one selected paper account; verify it appears correctly in workflow and institutional execution, without paid agent reviews or financial mutations. Then separately approve Meridian/Circuit calls if desired.

## Phase 3 — Fictional trading, supervision and feedback

11. With paper order approval and a small conservative risk setting, record **one fictional paper order**. Check account, instrument, source, position, limit, simulated fill assumptions, and original research link. Never connect a real exchange.
12. Ask Dimon in the native Trading Desk to reassess the recorded position using the correct account, research thesis, available objections, and current recorded paper P&L. Do not confuse recommendations with transactions.
13. Under an explicitly bounded Owner mandate, exercise one permitted fictional reduction or closure. Verify the original paper ledger, not the model response, recorded the change. Confirm deterministic stops/targets remain independently functional.
14. After a position is fully closed and the ledger independently reconciles, use Operations **Check stored financial/evaluation links**. Verify the workflow shows an evaluation reference and Alpha contains an appropriately timestamped **SIMULATED_FINANCIAL_RESULT** observation. Verify it does not claim validated alpha or real venue fills.
15. Restart the local app. Check no repeat paid requests, no duplicate orders, unchanged balances, source memory and completion references. Inspect and resolve exceptions manually; do not retrigger uncertain paid work.

## Acceptance levels

**IMPLEMENTED** — source code exists. **OFFLINE TESTED** — fixture or deterministic tests pass. **LIVE VERIFIED** — genuine Owner's Windows environment and outside-service responses observed. **PENDING** — cannot verify at this time.

Do not upgrade autonomous permissions until full live tests and financial reconciliation are independently demonstrated. Missing real market data, a stopped server, or unknown model-call outcomes must remain visible as unverified or interrupted.
