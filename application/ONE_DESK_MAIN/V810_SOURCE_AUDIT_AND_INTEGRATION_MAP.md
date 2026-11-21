# Luna Desk 8.1.0 — Actual Source Audit & Integration Map

**Scope:** Code-level inspection of the complete verified v8.0.1 R1 source (722/722 original manifest entries matched). No claim that historical user data, real Hermes calls or an active Windows server have been observed. This is the engineering basis for Directive 011 (revised, product/functionality scope).

## Evidence-based baseline

- **Source:** `/nexus/server.js` directly attaches the existing services in the order listed below. These are separate authoritative journals, not a single database.
- **Committee:** `nexus/institution/committeeV70.js` owns 8 participants × 4 rounds, Rachel CIO final and Dimon CEO final; async `run()` creates and persists the meeting, then schedules model work. `get()`, `status()` and `audit()` expose actual receipts. Startup marks uncertain in-flight turns requiring review.
- **Model messages:** `nexus/hermesMessaging.js` and `nexus/hermesGatewayProbe.js` own genuine request/receipt handling. A configured gateway alone is not proof of completed work. No live model call was attempted in this development environment.
- **Mode A:** `nexus/terminalPaperV691.js`, `nexus/institution/tradingIntegrityV703.js` and `nexus/terminalRoutesV691.js`; separate synthetic spot-reference accounting and institutional bridge. Mode A review can combine two separately approved model calls and a paper order.
- **Mode B:** `nexus/derivativesMarketV704.js`, `nexus/derivativesPaperV704.js`, `nexus/institution/derivativesExecutionV705.js`, `nexus/derivativesRoutesV704.js`; independent derivatives-referenced paper journal and separate paid-review/paper-order authorisations. Venue fills and funding are *not* confirmed exchange transactions.
- **Portfolio supervision:** `nexus/institution/portfolioSupervisionV709.js` uses existing Hermes and paper engines to review, reduce and close positions under bounded mandates; existing deterministic SL/TP handling is separate from paid model review.
- **Trading chat:** `nexus/tradingAgentChatV707.js` connects Dimon, Meridian and Circuit to position/account context and existing Hermes messages.
- **Research evidence:** `nexus/institution/forecastJournalV70.js`, `nexus/institution/alphaValidationV708.js` and `nexus/institution/greyPerformanceV69.js` own their own records. No experimental trading alpha is certified.
- **ONE DESK:** `nexus/institution/oneDeskV800.js` aggregates existing services read-only; `nexus/public/one-desk.html` is the five-workspace shell. In the v8.0.1 baseline the client still launched `/api/v70/meeting` and `/api/v705/candidates` in separate actions.

## Observed product defects and gaps

| ID | Source observation | Baseline classification | v8.1 disposition |
|---|---|---|---|
| D-01 | No durable Owner research assignment spanning meeting, candidate, paper and supervision | PARTIALLY CONNECTED | Added a persisted, hashed coordination journal referencing original records. |
| D-02 | ONE DESK research form started committee directly, with no stable request ID on network uncertainty | FUNCTIONAL DEFECT | Single request-ID-based workflow start; duplicates do not cause another committee dispatch. |
| D-03 | Completion of the committee did not appear as a coordinated candidate handoff | PARTIALLY CONNECTED | Explicitly pre-consented, non-executing candidate creation; no model or order dispatch. |
| D-04 | Committee used generic specialist instructions despite approved roster roles | RESEARCH QUALITY GAP | Added named role and expertise emphasis to prompts while preserving independent rounds and original voting/receipt validation. |
| D-05 | Downstream agent-review and paper permissions required specialist UI navigation | PARTIALLY CONNECTED | Added directly delegated, separately authorised Mode B review and paper-order actions; Mode A existing combined gate retained. |
| D-06 | Repeated UI submission could repeat potentially billed research work | RESTART/RETRY GAP | Stable request IDs, intent before dispatch, no automatic retry of unknown outcomes. |
| D-07 | No link from research timeline to actual paper or supervision evidence | TRACEABILITY GAP | Read-only lifecycle stages identify available original meeting, candidate, order, open position, Dimon review, close and accounting evidence; missing evidence stays UNVERIFIED. |
| D-08 | ONE DESK workflow controls could fail to generate request IDs in browser fixture contexts without `crypto.randomUUID` | CONFIRMED UI BUG | Web Crypto `getRandomValues` fallback; actual desktop/mobile mocked-API clicks tested. |
| D-09 | No explicit workflow journal integrity on import | DATA INTEGRITY GAP | Added v8.1 journal hash-chain and state-integrity check to the non-destructive existing importer. |
| D-10 | Original five historical regression failures still exist | UNRESOLVED BASELINE | Preserved all tests and classified the failures below. |
| D-11 | Real Windows/Hermes full cycle not exercised in isolated environment | UNVERIFIED | Read-only real-server acceptance tool and detailed manual genuine acceptance checklist; must be executed on Owner's Windows PC. |
| D-12 | No independent completed trade-to-strategy outcome attribution inside coordinator | PARTIAL | Original forecast/Alpha/Grey authorities preserved. Coordinator labels performance stage NOT_INDEPENDENTLY_LINKED; not fabricated. |

## Integration contracts and authority

| Component | Activation | Input | Source of truth | Consumer and failure behaviour |
|---|---|---|---|---|
| Research coordinator `workflowV810.js` | Owner submits with stable request ID + 32-call approval | Existing fixed agenda, research directive, horizon/focus, selected optional paper destination | `nexus/data/v810-workflows/journal.json` (metadata/IDs only) | Calls original v70 committee once; ambiguous dispatch NEEDS_REVIEW; no automatic paid retry. |
| Existing committee v70 | Single approved dispatch | Agenda and Owner text, verified market evidence | `nexus/data/committee-v70/records` | Source for Rachel/Dimon decision; failed/incomplete turns remain source-owned and block handoff. |
| Handoff | On completed committee with pre-consent or manual Owner authorisation | Authenticated CEO decision and target paper mode | Original v703/v705 candidate journal | Produces candidate only. Mode B may need fresh public quote. Failed/uncertain result blocks repeated automatic dispatch. |
| Meridian / Circuit reviews | Explicit Owner initiation | Existing candidate and current market/risk evidence | Original bridge Hermes receipts | Mode B is two-call separately authorised, Mode A uses original combined gate. No simulated model outputs. |
| Paper execution | Separate explicit Mode B Owner authorisation (Mode A retains original gate) | Reviewed proposal, deterministic risk, fresh price and margin | Original Mode A or B paper ledger | Exactly-once protection lives in original paper bridge. Coordinator only records intent and source references. |
| Monitoring and Dimon | Existing paper monitor and bounded Owner mandate | Actual recorded position, market and account state | v709 supervision + original paper ledger | Read-only links in workflow, direct position chat remains on Trading Desk. Offline or stale data must not be labelled a live review. |
| Evaluation | Original forecast, performance and Alpha systems | Recorded source references and later market observations | Original forecast/Alpha/Grey journals | Coordinator does NOT invent performance promotion; stage remains not independently linked until proper provenance. |
| ONE DESK | Local browser refresh | Read-only v800 projection with v810 workflow references | Original journals and workflow metadata | Renders recorded source-linked stages and controls; errors surfaced without assuming completion. |

## Data and failure boundaries

1. Workflow journal has a monotonically numbered event chain and SHA-256 state digest. Corruption blocks operations. This is **not** a new financial ledger.
2. The coordinator never directly mutates Mode A or Mode B account balances. It delegates only to existing approved bridges.
3. A request ID prevents accidental duplicate model dispatch from a repeated UI request; uncertain requests are not automatically repeated.
4. Candidate creation is an explicitly consented zero-Hermes-call, non-trading handoff, not automatic order authority.
5. Automatic background work is limited to local journal reconciliation and the already-consented *candidate* handoff. It cannot issue paid Meridian/Circuit reviews or paper orders.
6. Source-checked status (e.g. a recorded order) is not evidence of an exchange fill or profitable strategy.
7. Closed-position evaluation remains evidence-limited; the system must not infer causality or profit from incomplete journals.

## Five historical test failures, retained without fabricated artifacts

- `liveDesktopReadiness.test.js`: historical `START_LUNA_DESK_DEMO.bat` missing; legacy expectation references a different startup generation.
- `messaging.test.js`: Express package unavailable in this isolated Linux development runtime. On Windows, `npm ci` is required from the pinned lockfile.
- `researchHandoffsViewer.v14.test.js`: original pinned historical R4 source transcript fixture absent. Restoring it with invented text would invalidate its hash evidence.
- `step5ServerPatch.v14.test.js`: historical `scripts/patchStep5Readiness` absent; current server already directly registers the service. Do not pretend the old patch existed.
- `step6bInstaller.v14.test.js`: old `scripts/install-step6b.js` is absent; retained as a historical prerequisite, not falsely green.

## Scope not yet proved

Actual Windows startup, authenticated genuine Hermes rounds and specialist reviews, real Hyperliquid responses, real localhost browser/REST integration, complete live research → trade → Dimon exit → forecast evaluation, and private data import have **not** been witnessed in this environment. All are PENDING. The full historical test suite cannot be declared green while the above five tests fail.
