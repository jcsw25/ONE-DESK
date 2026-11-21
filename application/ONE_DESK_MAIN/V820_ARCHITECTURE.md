# Luna Desk 8.2.0 — INSTITUTIONAL CONNECT Architecture

**Directive:** LD-DIRECTIVE-012. **Baseline:** v8.1.0. **Scope:** cross-service information exchange and source-backed lifecycle research/evaluation. **Execution:** exclusively fictional paper trading within the pre-existing engines.

```mermaid
flowchart TD
  Owner[Owner research instruction and explicit model-call approval] --> WF[v8.1 durable workflow journal]
  WF --> V70[Existing 32-call v7 committee: 4 stages x 8 seats]
  M[Original market evidence snapshot] --> V70
  Alpha[Existing v7.0.8 Alpha research and memory archive] -- timestamp-safe prior lessons --> V70
  V70 --> CI[Rachel CIO source receipt]
  CI --> CEO[Dimon CEO final decision source receipt]
  CEO --> CX[v8.2 institutional context and evidence packet projector]
  CX --> EC[Existing v7.0.5 derivatives review context]
  EC --> Meridian[Existing Meridian Hermes review]
  Meridian --> Circuit[Existing Circuit Hermes risk veto]
  Circuit -- separate Owner approval + deterministic risk --> B[Original Mode B paper ledger]
  CEO --> LA[Original Mode A v7.0.3 bridge]
  LA --> A[Original Mode A paper ledger]
  A --> Reconcile[v8.2 read-only verified CLOSE-event reconciliation]
  B --> Reconcile
  Reconcile -- recorded source references only --> Alpha
  Reconcile -- evaluation-source links only --> WF
  A --> Dimon[Existing Dimon portfolio supervision]
  B --> Dimon
  CX --> Dimon
  Dimon --> A
  Dimon --> B
  Alpha --> CX
  WF --> ONE[ONE DESK existing five-workspace interface]
  CX --> ONE
```

## Boundaries and authority

1. **Research / committees:** the v7.0 committee archive remains authoritative for its source evidence, four completed rounds, original received Hermes messages, receipt digests, CIO and CEO conclusions, and individual research forecasts. The v8.2 source-backed collaboration view never creates model completions.
2. **Workflow:** `institution/workflowV810.js` remains the durable orchestration journal. v8.2 adds source-verified, idempotent `evaluationRefs` pointing to the Alpha archive. No new monetary source of truth.
3. **Evidence packets:** `institution/connectV820.js` constructs deterministic read-only, bounded, recipient-specific packets. They contain source references, disagreement, available observations, missing data, and source availability dates. They are **not new authorisations**.
4. **Prior intelligence:** `committeeV70.js` optionally freezes limited earlier evidence from the **existing Alpha archive** before model dispatch. It cannot cite or use lessons recorded after the decision cutoff and does not request extra Hermes completions.
5. **Trading:** `derivativesExecutionV705.js` enriches the existing Meridian and Circuit context with the evidence packet when a v8.1 workflow reference exists. It still independently refreshes market quotes, validates actual Hermes replies, imposes the existing conservative risk limit, and requires the separate Owner approvals.
6. **Supervision:** existing `tradingAgentChatV707.js` adds a compact, source-backed research packet for a selected real paper position when there is a matching workflow. Dimon continues to see the server-recorded paper-account context (not pixels). Existing `portfolioSupervisionV709.js` remains responsible for any permitted paper reductions/closures.
7. **Closed trade evaluation:** v8.2 observes only recorded `CLOSE` events linked through the original research-based order. It independently invokes the **original** paper ledger's reconciliation. A full CLOSE (not REDUCE) with matching opened position, candidate and meeting is required before the source observation is stored in the existing Alpha journal; then the workflow stores an evidence reference. Historical manual positions are never assigned an invented institutional origin.
8. **Research memory:** the Alpha archive's optional `institutionalEvidence` records are source observations, not automatic strategy grades or new trading permissions. Their `recordedAt`, `availableAt`, and source event identifiers prevent hindsight leakage. Reconciliation and duplicates are idempotent across restart.
9. **Background processing:** one optional 30-second local read/reconcile timer. It initiates **zero** Hermes requests, market-provider calls, or paper-account mutations. It reports last attempt/success/errors; server shutdown stops this timer.
10. **UI:** ONE DESK retains exactly five main destinations. Research shows a read-only collaboration/evidence inspector; Performance shows paper lifecycle records; Operations shows actual reconciliation status and one manual source-only check. The native trading terminal is retained.

## Evidence classifications

- Verified market observation means provider/schema/time validated according to the original market-evidence subsystem; it does **not** certify profitable predictions.
- Calculated indicators are derived, not externally observed prices.
- Model conclusions are interpretations, even when source-backed.
- Paper-account P&L is hypothetical, and derivatives fills, liquidation realism and funding settlement have material limitations.
- Historical cutoff queries omit current positions and statuses that cannot be reconstructed at the requested historical date.

## Source contracts and output states

- `GET /api/v820/workflows/:id/context` — source-backed compact institutional context.
- `GET /api/v820/workflows/:id/collaboration` — completed v70 participant receipts and disagreement only.
- `GET /api/v820/workflows/:id/packets/:type?recipient=Dimon` — one of six bounded evidence packet types; no execution capability.
- `GET /api/v820/workflows/:id/evaluation` — replayable original-ledger close observations for that workflow.
- `GET /api/v820/memory?symbol=BTC` — timestamp-safe read-only research memory projection.
- `GET /api/v820/diagnostics` — source-linked local reconciliation timer status.
- `POST /api/v820/reconcile` — a purely deterministic local source-backed evaluation link update to pre-existing research/workflow archives; never a paper order or paid call.

**A 200 response from an informational API is not proof of genuine Hermes or Windows end-to-end operation.**
