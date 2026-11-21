# Luna Desk v8.1.0 — Institutional Process Integration Architecture

```mermaid
flowchart TD
    O[Owner / ONE DESK] -->|one explicitly approved meeting| W[WorkflowV810 metadata journal]
    W -->|32 Owner-approved calls| C[Existing v70 Hermes committee]
    C --> E[Original committee record and CIO/CEO receipts]
    E -->|verified completed decision| W
    W -->|separately consented, no model calls| H[Original Mode A or Mode B candidate bridge]
    H -->|Owner authorises model cost| M[Meridian Hermes assessment]
    M --> R[Circuit Hermes risk assessment]
    R -->|separate approved Mode B paper order| X[Existing risk and paper execution service]
    X --> A[Mode A account ledger]
    X --> B[Mode B account ledger]
    A --> P[Existing market monitor and Dimon v709 supervision]
    B --> P
    P --> F[Original forecast / Alpha / Grey / memory archives]
    E -.source reference.-> F
    H -.source status and receipts.-> W
    A -.read only.-> W
    B -.read only.-> W
    P -.read only.-> W
    F -.read only; not promoted as proof.-> W
    W -->|read-only status| O
```

**Important:** Mode A and Mode B are *separate* ledger authorities. This diagram depicts the existing Mode A review’s combined paper gate only as an existing reviewed process; no new unrestricted permission is created. Neither account has live brokerage execution.

## Workflow stage semantics

| Stage | Proof required | Not sufficient |
|---|---|---|
| Research task | Persisted stable task ID | A typed unsent prompt |
| Committee | Completed original 32-turn receipt-backed meeting | Gateway reachable or fixture-only response |
| Dimon decision | Existing CEO final receipt reference | A committee tally alone |
| Candidate | Original bridge candidate journal record | A research directional vote |
| Agent review | Original Meridian/Circuit receipts and risk status | An API button click |
| Order | Original paper engine's order record | A model recommendation |
| Monitoring | Actual position record and market observation | A saved mandate alone |
| Dimon review | Original supervision journal record | A prompt displayed in the UI |
| Close | Original audited close financial event | A verbal CLOSE suggestion |
| Performance | Existing independent evaluation record | A positive hypothetical P&L |

## Restart and uncertainty

The v8.1 journal does not repeat unknown model calls or order dispatches. When startup detects an uncertain dispatch checkpoint it records NEEDS_REVIEW; source journal checks may resolve known results without a new paid call. No external provider outcome is invented. The coordinator's timer is unref'd and cannot continue after the local Node application exits.
