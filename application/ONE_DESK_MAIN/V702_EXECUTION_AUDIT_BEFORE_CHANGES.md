# LD-DEV-004 — Baseline audit (recorded before code changes)

**Input snapshot:** Complete v7.0.1 application, copied without altering the original archive. **Audit scope:** `committeeV70.js`, `forecastJournalV70.js`, `marketIntelligenceV70.js`, `hermesMessaging.js`, `institutional-intelligence-v70.{html,js}`, JSON persistence helpers and existing Node tests.

| Topic | Baseline finding | Consequence |
|---|---|---|
| Submission | Committee executes 32 sequential `hermesMessaging.converse(...)` calls through an injected `sendAgent`; session policy is explicit research-only and uses a per-meeting agent-session directory. | Each turn is potentially billable; no batch rollback. |
| Authentication | Completion is accepted only after gateway emits `start` and a `done` message with `status=complete`, non-empty `content`, and message ID. `model_receipt` metadata is optional/unaudited. | Authentic gateway receipt is not the same as independently attested provider identity or billing. |
| Drafts | `delta` messages are periodically persisted as provisional `draftText`; only `done` can produce validated ballot/turn. | Draft text must never count toward final votes or forecast commits. |
| Failure | A turn is saved as `failed`; the meeting becomes `blocked`. The full row and valid prior contributions survive. | No API to resume or target a bad reply; the only workaround is a newly paid meeting. |
| Restart | Startup converts `running` meeting to `interrupted`, even where a prompt may already have been submitted. | Unknown outcomes cannot be retried without risking double billing. |
| Forecast commit | `forecastService.record` is invoked *before* the row marks the turn `complete`, and it rejects duplicate IDs. | Crash after forecast save but before meeting save produces an orphan-like cross-store state; blindly retrying a model call can duplicate spending. |
| Budgets | New meetings require explicit literal approval for 32 calls; daily limit 64 is computed from recorded calls, not a durable attempt ledger with reapprovals. | No per-resume allowance, per-attempt status, or used/unknown billability reporting. |
| Persistence | Both meeting archive and forecast journal use JSON plus SHA256 event/row hashes and atomic rename via `persistJSON.write`. | Atomic writes are per file, **not across the two stores**; a reconciliation protocol is needed. |
| Evidence | Evidence is fetched for a new meeting and stored in the row. The same shared basis is supplied to agents, with role-specific instructions. | A resumed meeting must not refetch and silently substitute changed evidence. |
| Frontend | Meeting timeline shows rounds and read-only results. No operational retry, cancel, resume or audit export controls. | Owner cannot recover without developer intervention. |

**Governance constraints:** Keep 8 opening / 8 challenge / 8 response / 8 final Hermes completions, LONG/SHORT-only positions, Rachel then Dimon, the existing $100,000 simulated cross-margin account, Community, Grey and historical JSON records. No broker execution. Recovery must fail closed on inconsistent or unknown provider outcomes. Do not alter private `nexus/data`, existing `.owner` settings or local credentials.
