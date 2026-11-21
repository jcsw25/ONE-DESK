# Luna Desk v7.0.9 — Directive 009 Implementation & Acceptance Report

**Classification:** Engineering source-and-offline-test report, not a live production certificate.  
**Baseline:** v7.0.8 cumulative source.  
**Directive:** LD-DIRECTIVE-009, Institutional Portfolio Supervision & Autonomous Paper Trade Management.

## Summary of source changes

- **`nexus/institution/portfolioSupervisionV709.js`:** New local-only Dimon supervision service, using the existing Hermes `converse` adapter for authenticated completion events. On-demand CEO reviews and Owner-granted position-scoped supervision mandates. Mandates explicitly control account, position ID, actions, expiry, total paid-model calls, event thresholds, review cooldown, maximum adjustment percentage, autonomous action authority, and whether Meridian/Circuit review is required. Restart pauses formerly active mandates. No automatic replay of uncertain model calls.
- **Management decision protocol:** Structured Dimon output `HOLD`, `REDUCE`, `CLOSE` or `REASSESS` with thesis status, reasoning, risks and evidence references. The reference IDs are validated against server-recorded position and market context. On-demand and mandated reviews use fresh public provider quotes *where available* while also preserving the actual last recorded ledger mark. Optional real Hermes Meridian/Circuit reviews supply independent commentary and Circuit veto.
- **Both paper engines:** Added an internal partial `REDUCE` operation and preserved full `CLOSE` behaviour. Reduction prorates entry fees, quantity, initial margin and original notional. Every management-created financial event records stable `managementLink` tying action, receipt, mandate, account and review. The original entry attribution remains OWNER_MANUAL or institutional; a supervised manual closure does not rewrite the opening origin.
- **`ledgerIntegrityV703.js`:** Financial event replay now handles partial realizations independently of full closure, checks the sum of reductions against original quantity, and checks remaining position size. Performance output treats partial realizations as realizations, not independent entire trades.
- **Idempotency/recovery:** Supervisor appends an action submission intent before calling the paper engine. Repeated action IDs do not reissue trades. On process restart, ambiguous intents are compared against the authoritative paper events and either marked reconciled or NEEDS_REVIEW. No automatic execution replay or invented balancing events.
- **Event-driven monitoring:** A server-side 15-second *supervision trigger check* reads the existing paper ledger's observed marks, records authorized gain/loss triggers, and admits optional Dimon reviews under active, non-expired mandates. The separate deterministic paper SL/TP mechanisms continue independently. The check runs only while the application server is running and the data feed produces usable observations.
- **Trading UI:** Embedded a single Dimon position-supervision panel within `derivatives-terminal-v704.html`. Both accounts are selectable; Owner can inspect saved context, speak directly to Dimon, grant/revoke/rearm bounded mandates, request reviews, authorize a matching fictional position reduction or close, see recorded job statuses and export audit. Added mobile/desktop adaptive CSS. Existing Meridian, Circuit and Dimon chat remains intact, now with timestamped read-only supervision-memory summaries.
- **Migration:** Existing copy-only importer remains in use and now validates derivative partial reductions and validates the new supervision journal when importing a later release. Original account data is *not packaged*; user performs explicit dry-run history import. Two $100,000 accounts remain separate.

## Security and ownership boundaries

- No real-money broker execution, signing, wallet transfer, new account, or additional AI agent.
- An AI completion *cannot directly mutate* a balance or open a new position. All quantity changes must pass through existing deterministic paper engines; a bounded mandate is required for a Dimon-initiated discretionary adjustment.
- Manual Owner close and existing deterministic stop/target processing do **not** require a Hermes model response. Mandate actions use paper-engine quote, position existence, account enabled/risk status and ledger reconciliation checks.
- Unavailable or stale provider data blocks paper management. Public quotes and market book-walk results remain **hypothetical**, not broker-confirmed fills.
- An expiring mandate cannot be silently renewed; restarts pause authorized paid schedules. Failed or uncertain calls count toward the model-call limit when dispatched. Actual USD billing remains **unknown unless independently reported**.
- An original manual trade remains manual, even if the CEO later manages it under an explicit position-specific mandate.
- Decision and paper events have local SHA-256 integrity chains; this is tamper detection, **not a cryptographically signed independent attestation**.

## Operational semantics and limitations

- **Review freshness:** Source includes a public quote refreshed at the time of each Dimon evaluation where retrievable. A model may return HOLD/REDUCE/CLOSE/REASSESS, but such a recommendation is **not** a paper transaction. Execution requires matching position, active Owner mandate and accepted action, then a *second* current quote and deterministic revalidation. Five-minute-old reviews are rejected for action.
- **Active mode:** An authorised server-side event may invoke a model and, only if the mandate explicitly enables it, initiate a bounded `REDUCE` or `CLOSE`. The Owner can also request a direct review or manually approve a validated review's paper action. This is not monitoring during shutdown or data outages.
- **Specialist reviews:** Optional Meridian and Circuit re-evaluation is supported in the supervisor's controlled three-call mode, with Circuit BLOCK veto; existing original trading-agent chat remains functional. Mandatory independent risk controls remain in the paper engine.
- **Stop/target amendments:** The model may propose a new stop/target as advisory data; v7.0.9 does **not** automatically amend a position's protective orders. A new separate approved mutation workflow would need additional engineering; this is deliberately not claimed as complete.
- **Incomplete model replies:** Invalid JSON or absent Hermes completion leaves the job NEEDS_REVIEW and retains any completed model receipts. No invented output.
- **Review data:** The existing financial engines still use sampled public market observations and assumed execution prices. Direct trade outcome claims, settlement, liquidity and causal supervision benefits are unverified. Counterfactual comparisons are marked **INSUFFICIENT EVIDENCE**.
- **Limitations still open:** There is no independently certified live Windows/Hermes supervision, full 32-call committee + trading entry + Dimon exit demonstration, external provider market data validation, or actual legacy Owner data migration in this environment. Advance only after Owner completes end-to-end acceptance.

## Verification matrix

| Gate | Status | Evidence/limitations |
|---|---|---|
| Both account sources retained | IMPLEMENTED; OFFLINE TESTED | Existing engine and original full historical tests. Actual Owner balances require migration/Windows acceptance. |
| Dimon review & authentic-completion interface | IMPLEMENTED; OFFLINE TESTED | Injected completion fixtures only. Actual Hermes live call PENDING. |
| Mandate budget, scope, expiry, revocation | IMPLEMENTED; OFFLINE TESTED | New v7.0.9 dedicated tests. |
| Partial `REDUCE`, full `CLOSE` and accounting | IMPLEMENTED; OFFLINE TESTED | Deterministic instrument and reconciliation tests. Provider fills are synthetic. |
| Event-driven reviews & risk checks | IMPLEMENTED; OFFLINE TESTED | Threshold-trigger fixtures, server timer; not a guaranteed persistent online service. |
| Journal recovery and duplicate prevention | IMPLEMENTED; OFFLINE TESTED | Restart and concurrent action fixtures. Crash-in-every-instruction stress on Windows PENDING. |
| Timestamped intelligence memory | IMPLEMENTED; OFFLINE TESTED | Read-only digest-linked review and action records, no proven causal results. |
| Actual browser interactions | IMPLEMENTED; STATIC INSPECTED | Live API + UI click walkthrough on Windows PENDING. |
| Source hashes and ZIP integrity | AFTER BUILD | SHA-256 manifest verifier and ZIP central-directory integrity check. |
| Historical full test suite | RUN; FIVE HISTORICAL FAILURES | No test disabled; these remain open and are not represented as passed. |
| Genuine provider and Hermes end-to-end operation | PENDING | Owner must authorize and run on Windows. |
| Real-money execution | DISABLED | No broker order or wallet mutation operations. |

## Historical regression failures still present

`liveDesktopReadiness.test.js`, `messaging.test.js`, `researchHandoffsViewer.v14.test.js`, `step5ServerPatch.v14.test.js`, `step6bInstaller.v14.test.js` failed when the all-tests command ran here. Some depend on unavailable old fixtures, missing historical installer script `scripts/install-step6b.js`, or application dependencies outside the isolated release environment. They are preserved without fake replacements. Investigation is still needed to distinguish genuine software regressions from missing fixtures/dependencies.

## Remaining acceptance exercise (Owner Windows)

1. Run `VERIFY_V709_RELEASE.bat` and `RUN_WINDOWS_V709_ACCEPTANCE.bat` with the new server up. Confirm source hash, supervisor endpoint, original Mode A/Mode B balances and absence of any broker order route.
2. Back up prior version; run `IMPORT_V709_HISTORY.bat` dry run and approved copy-only import. Verify both account event hashes/balances, positions, research history, previous chats, and no credentials copied.
3. Authorize one real Hermes Dimon on-demand review using an existing fictional position. Check correct account, source timestamp, unrealized P&L, research link, and actual model receipt. Repeat with Meridian and Circuit if permitted by cost budget.
4. Grant a narrow, short-lived Owner mandate for a small paper reduction in a test position. Confirm Dimon's real review, optional Circuit veto, ledger quantity change, fee and P&L replay and ability to revoke. The original paper trade MUST retain its original manual/institutional origin.
5. Verify paper stop/target independently of Hermes in a **separate isolated test ledger**. Restart the server and confirm the mandate is PAUSED, no repeated model calls or financial events and journal integrity intact.
6. Do not claim profitable alpha or exchange-grade execution from simulated results. Clearly document any unknown data, model costs and unverified market path events.

**Release classification:** cumulative source implementation and offline verification only. **Full operational acceptance remains pending.**
