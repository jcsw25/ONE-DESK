# Luna Desk Studio v7.0.2 — Fault-tolerant research execution & recovery

**Directive:** LD-DEV-004 · **Baseline:** v7.0.1 cumulative application · **Date:** 19 November 2026 · **Execution:** Node.js 22 / Windows launcher · **Scope:** Research-only, real-money trading OFF.

## Evidence-based verdict

**Implemented:** Persistent per-attempt execution checkpoints, restart detection, append-only logical audit events with hash-chain verification, explicit Owner-approved continuation/retries, review of unknown provider outcomes, saved-receipt reconciliation with forecast-journal idempotency, remaining-call safety caps, a functioning recovery monitor and export API/UI. Original Hermes, v7 market intelligence, v7 forecasts, Community, Grey and v6.9.2 $100K cross-margin paper simulator retained as source.

**Proven only by offline fixtures:** 22/22 new recovery cases; 79/79 selected tests; full repository 768/773 passed. Five pre-existing legacy test failures remain. The fixture sender **is not** the live Hermes gateway; automated tests cannot certify the real Windows session, actual provider charges or future forecast outcomes.

**Not accepted yet:** A fully authenticated 32-call Windows/Hermes session with interrupted provider call, audited continuation, preserved real history and no duplicate provider spend. Live model request IDs/pricing may remain unavailable, even when the Hermes gateway reports completion. Do not claim fully production-ready institutional autonomy.

## Actual baseline defects identified before modification

See `V702_EXECUTION_AUDIT_BEFORE_CHANGES.md` (created before edits). In v7.0.1 `committeeV70.js`, a failed turn set the entire meeting to `blocked` with no authorised resume path. A complete model response could be saved in the forecast journal **before** the meeting checkpoint was marked complete. An interruption between these two separate file writes could leave mismatched records. The gateway handler stored provisional streamed deltas, but the application could not independently reconcile an uncertain paid attempt or inspect its cost/status after restart.

## What changed

### 1. Checkpoints and audit

`nexus/institution/committeeV70.js` retains the v7 schema for backward compatibility, while each new attempt adds `attemptId`, `ownerAuthorizationId`, `startedAt`, model/receipt metadata, `status` and, where reported, `costReported`. Per-turn `executionStatus` distinguishes RUNNING, COMPLETED, FAILED and NEEDS_REVIEW; pending slots are derived from the original eight-seat, four-round workflow. Saved event records have `seq`, `at`, `previousDigest` and `digest`, and remain preserved in sequence. Any tampering of the meeting digest or audit event chain blocks execution.

On startup, a previously `running` meeting becomes `interrupted` and in-flight turns become `needs_review`; **no automatic replay occurs**. Completed turns are reused unchanged. A legitimate saved gateway response that has not been committed to a forecast is reconciled without a fresh model call. No false gateway response is created by this mechanism.

### 2. Recovery policy

- `POST /api/v70/meeting/:id/resume` — requires `AUTHORISE V702 RESUME`, an explicit **new** call allowance (1–32) and, if the next turn failed, the exact `retryAgent` and `retryPhase`.
- `POST /api/v70/meeting/:id/review-uncertain` — requires `ACKNOWLEDGE UNKNOWN PROVIDER OUTCOME` and explicit acknowledgement that previous provider charges/completions may be unknown. This **does not** itself dispatch a new model call.
- `POST /api/v70/meeting/:id/reconcile` — requires `RECONCILE V702 SAVED RECEIPTS`; deterministically validates saved authentic responses and forecast links using **zero** paid model calls, even when source evidence has aged or Hermes is disconnected.
- `POST /api/v70/meeting/:id/cancel` — requires `CANCEL V702 REMAINING CALLS`; stops *future* calls after a currently in-flight model call completes; it does **not** claim to cancel or refund a provider request already in flight.
- `GET /api/v70/meeting/:id/execution-audit` — locally exports approvals, attempts, check-pointed responses, hashes and reported cost metadata.

**No silent evidence substitution:** A resumed meeting uses its exact stored original market-evidence snapshot. If the snapshot exceeds 15 minutes at the time of a paid continuation, further model calls are blocked; start a separately approved new meeting. Offline receipt-to-forecast reconciliation can still run against the original saved evidence.

### 3. Validating genuine responses

Only Hermes-reported authenticated completions with a `start` event, a complete message, content and ID can count. LONG/SHORT and 0–100% subjective confidence remain mandatory. Completed originals are durably saved **before** validation and forecast processing. Invalid ballots remain visible as failed originals and require a targeted extra-cost approval; they are never silently changed into valid votes. A completed reply which is only partially committed can be deterministically reparsed offline without generating any new model output.

### 4. Forecast journal transaction boundary

`nexus/institution/forecastJournalV70.js` adds `ensureRecord` which uses a deterministic `{meetingId,agent,phase}` identity. Existing records are accepted only if their **same** message ID, text hash, evidence digest, market, direction and confidence match. Different receipts are a hard conflict. A file-write error rolls back the in-memory pending insert; recovery rereads the on-disk journal before accepting a saved result. The committee now saves `receipt_saved` before `ensureRecord` and only marks a turn `complete` when the corresponding forecast is verified durable. Cross-file atomicity is obtained by idempotent recovery, *not* an unsupported claim of a single two-file filesystem transaction.

### 5. Operations UI

The Institutional Intelligence workspace (`institutional-intelligence-v70.html`) retains its dark visual system and adds a live local execution monitor: 32-slot progress, total attempted, failed/unknown calls, known provider-reported cost and unreported-count, agent-level statuses, model evidence, staged recovery and audit export. All visible buttons are wired to actual `/api/v70` routes. Retry/call-allowance confirmation is explicit. The original meeting, research, forecast and paper accounts are never rewritten by the UI.

### 6. Persistence and migration

`IMPORT_V702_HISTORY.bat` previews and copies data from your chosen earlier `LunaDesk_MAIN` using the copy-only importer. The source is never changed; a destination file is never overwritten. It additionally validates checksums and hash-chain integrity on v7 committee records and the v7 forecast journal before copying. Old private runtime data, Hermes tickets and `.owner` credentials are not bundled into the release. Reconfigure Hermes on the new installation separately. **Your paper account is preserved by importing actual existing ledger data, not by resetting it to $100K.** Never install over a working folder.

## Automated test evidence

| Check | Result |
|---|---:|
| New `researchRecoveryV702.test.js` (fixtures and deliberate faults) | **22 passed / 22** |
| Selected combined v7 committee / v6.9.2 trading / recovery tests | **79 passed / 79** |
| Full `node --test tests/*.test.js` | **768 passed / 773 discovered, 5 failed** |
| `scripts/integration-audit.js` | **Passed** |
| Real Windows/Hermes and third-party provider calls | **Not executed** |

Five older tests fail for missing historic artifacts or isolated dependencies (not hidden/excluded in full discovery): `liveDesktopReadiness.test.js` (retired demo launcher), `messaging.test.js` (Express not installed in this Linux test environment), `researchHandoffsViewer.v14.test.js` (private archived research fixture missing), `step5ServerPatch.v14.test.js` and `step6bInstaller.v14.test.js` (missing legacy v1.4 scripts). We did **not** fabricate replacement source files to claim a green suite.

## Owner installation (Windows)

1. Download the **entire** v7.0.2 ZIP and extract to a **new folder**. Keep v7.0.1 intact and copy its `nexus/data` folder to a private backup location first. Do not run both servers on port 3020.
2. Run `VERIFY_V702_RELEASE.bat`. It verifies release SHA-256 hashes, static wiring, and selected fixture tests. If the command fails, stop and do not import data.
3. With both servers stopped, run `IMPORT_V702_HISTORY.bat` in the v7.0.2 `LunaDesk_MAIN` folder. Select the **actual old** `LunaDesk_MAIN` folder. Read the dry-run preview, then type `IMPORT HISTORY` only when safe. Verify original forecast and wallet data remain intact.
4. Run `START_LUNADESK_HERMES.bat`; open `http://127.0.0.1:3020/institutional-intelligence-v70.html`. Inspect Hermes readiness first. The app does **not** initiate 32 paid calls automatically.
5. For a controlled live acceptance run, use a small approved research meeting budget where supported. To test recovery of a failed turn, select its archived meeting, read the exact error, acknowledge unknown outcomes if present, then approve a **targeted** retry. Never treat silence as proof that the provider did not charge. Export the execution audit.
6. Verify the paper terminal's historical $100K-cross-margin account **including all prior realised P&L**, positions and orders against the old copy. Verify Community/Messenger and Grey independently. Roll back by shutting down the new server and running the untouched old installation, never by overwriting a ledger.

## Explicit remaining gates

- **Hermes reality:** test a complete paid 32-turn session on the Owner's PC; collect actual gateway receipt, billed provider metadata if available, and restart/cancel evidence.
- **Unknown cost:** the gateway may omit provider, usage or cost; the interface labels them unverified/unreported and cannot independently attest the invoice.
- **Historical recovery:** run the migration with a private, verified backup of the Owner's actual v7.0.1 records; only then claim no user data loss.
- **Long-term forecasting:** wait until genuine forecast horizons mature and verify Coinbase settlement prices and independent journal reconciliation. This build doesn't assert investment profitability.
- **Cross-process concurrency:** a single Node server instance serializes resume/calls. Running TWO copies against the same data directory is **unsupported and unsafe**; lock the application to one instance. Do not use network/shared filesystems for the archive without an external lock service.

**No live brokerage, API key signing, wallets or real-money trading enabled.** All trade actions remain fictional and Owner-controlled.
