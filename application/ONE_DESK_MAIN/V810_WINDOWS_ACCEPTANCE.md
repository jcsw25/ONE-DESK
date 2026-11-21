# Luna Desk 8.1.0 — Windows Genuine Operational Acceptance

## Gate 0 — Preserve existing private data

1. Keep the existing **v8.0.1 R1** installation intact.
2. Extract v8.1.0 to a **new** folder, not on top of v8.0.1.
3. Stop **all** Luna Desk application servers before migration. Confirm port 3020 is free.
4. Back up the old `LunaDesk_MAIN/nexus/data` folder externally.
5. Run `VERIFY_V810_RELEASE.bat` (requires Node.js 22+); confirm manifest and selected tests pass.
6. Run `IMPORT_V810_HISTORY.bat`; first review the dry-run list and both ledger summaries. Copy only missing files with explicit confirmation.
7. Compare Mode A and Mode B account balance, open positions, pending orders, research histories, and Dimon supervision mandates before retiring the earlier installation. **Do not** merge account balances.

## Gate 1 — Start actual backend, no paid calls

1. Run `START_ONE_DESK_V810.bat` with Node.js 22+ and locked npm dependencies available. Keep this terminal open.
2. Open `http://127.0.0.1:3020/one-desk.html`.
3. Run `RUN_WINDOWS_V810_ACCEPTANCE.bat` in a separate terminal. This is **read-only**, creates no trades, and performs no model calls.
4. Confirm `/api/v810/workflows` and `/api/v810/diagnostics` return real local state. `diagnostics.status` must be `READY` for the workflow archive to be usable.
5. Confirm both paper accounts remain separate and the full original journal is intact.
6. Check the browser DevTools console, actual network tab and the application log after each action. Capture failures and source IDs.

## Gate 2 — One genuine Hermes committee (paid, explicit)

**Do not conduct this gate without deciding to authorise a genuine 32-call Hermes run.** Provider costs may be unreported.

1. In ONE DESK → Research & Committee, select a supported recorded agenda. For example, **BTC liquidity**. The default 4-stage committee has eight existing named specialists, with Rachel and Dimon in the final positions.
2. Select `Research only` for a no-handoff test, or explicitly select Mode A/Mode B and opt into non-executing candidate creation.
3. Enter a bounded, evidence-oriented research directive. Tick the exact 32-call consent box and confirm the paid request.
4. Verify exactly one new `v810-...` workflow ID and one `v70-...` meeting ID. Record both.
5. Observe eight opening analyses, eight challenges, eight responses and eight final votes, plus Rachel's synthesis and Dimon's final decision. Inspect actual completed Hermes receipt IDs, not UI placeholders.
6. Verify the workflow transitions to awaiting handoff or the pre-consented candidate path. Do **not** repeat the same paid meeting if the browser disconnects. Recover from the original meeting journal.
7. Restart the application while testing recovery only when no paid model request is in flight; genuine interruption tests require a separately approved controlled plan.

## Gate 3 — Candidate and trading-agent review

1. If the completed meeting has suitable evidence, inspect its valid candidate in the selected Mode A or Mode B original journal.
2. Mode B: explicitly authorise two potentially paid Meridian/Circuit Hermes calls from the ONE DESK workflow panel. Verify both observed completions and source receipts in `/api/v705/.../audit`. Circuit may veto. **A candidate is not yet an order.**
3. Mode A: its original legacy bridge requires *separate* paid-model and paper-authorisation confirmations in the same original operation. Do not confuse this with Mode B's separate paper-order step.
4. Check that a repeated request ID, restart or duplicate click never causes a duplicate model review.
5. Missing or stale market data must block any invalid execution assumption; do not invent a fill.

## Gate 4 — Fictional order and financial accounting (Owner approval)

1. Mode B only after `RISK_APPROVED`: separately authorise one fictional paper order. It must go through the existing v705 deterministic risk checks.
2. Verify one recorded order ID and the correct account. Confirm manual versus agent trade provenance, fee, mark source, risk and leverage.
3. Verify there is no exchange order endpoint or private key path in the operation. The order is wholly fictional.
4. Reconcile the actual Mode B ledger. Verify original Mode A remains unchanged.
5. Close/reduce only a **small test position** under an explicitly authorised Dimon v709 mandate, or keep existing positions untouched. Verify resulting action and ledger event IDs, P&L and remaining size.

## Gate 5 — Dimon's authentic context and evaluation

1. In Trading Desk select the position and ask Dimon to review the recorded account, position, P&L and original research.
2. Verify his response comes from genuine Hermes completion and includes the correct actual source identifiers. This must not be labelled literal visual screen perception.
3. With explicit bounded approval, test one fictional REDUCE or CLOSE operation. Circuit and deterministic protections remain in force where applicable.
4. Check recorded stop/target processing independently of Hermes using isolated test fixtures; **do not use real Owner history for fault injection**.
5. Check forecast, Alpha, Grey and Trading Intelligence Memory services. If an independent closed-trade evaluation cannot be linked to this exact workflow, record **PENDING / NOT_INDEPENDENTLY_LINKED** rather than claiming evaluation complete.

## Gate 6 — Genuine restart and browser acceptance

1. Close the process gracefully; restart it using the v8.1 launcher.
2. Confirm original meeting, workflow, model receipts, candidate, paid review, paper order, positions and supervision decisions persist.
3. Submit the *same* client request ID in an isolated approved test; confirm it returns a duplicate or blocked response, with no new paid request or financial event.
4. Test desktop and mobile-sized ONE DESK layouts in your actual Windows browser: research task creation, candidate handoff, workflow detail, agent review control, paper approval control, error states and recovery.
5. Record actual observations, test timestamp, Node version, Hermes gateway identity, market provider name, API log source IDs and any failures.

## Acceptance labels

**IMPLEMENTED** means code is present. **OFFLINE TESTED** means deterministic or fixture tests pass. **LIVE VERIFIED** requires actual operation under this Windows installation and authentic provider/model evidence. **PENDING** means that evidence has not yet been collected.

The code delivery and fixture test results do **not** claim that Gate 2–6 have been passed, nor that any strategy is profitable.
