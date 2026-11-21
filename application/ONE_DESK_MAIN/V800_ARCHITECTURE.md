# ONE DESK v8.0.0 — Preserved Business Logic + Consolidated Presentation

```mermaid
flowchart LR
    O[Owner / ONE DESK] --> S[Five-workspace UI shell]
    S --> R[Research & Committee UI]
    S --> T[Native Trading Desk]
    S --> P[Performance & Intelligence]
    S --> X[Operations and health]
    S --> Q[Read-only v800 cross-source projection]
    R --> C[v70 authenticated 4-stage committee]
    C --> D[Dimon CEO final direction]
    D --> E[v705 research candidate]
    E --> M[Meridian Hermes proposal]
    M --> K[Circuit Hermes + deterministic risk]
    K --> A[Owner separate paper approval]
    A --> B[Mode B derivatives paper ledger]
    T --> B
    T --> F[Mode A original paper ledger]
    T --> U[v709 Dimon supervision]
    U --> B
    U --> F
    P --> Z[v708 Alpha and timestamp-safe memory]
    Q -. read-only .-> C
    Q -. read-only .-> B
    Q -. read-only .-> F
    Q -. read-only .-> U
    Q -. read-only .-> Z
```

- The v800 projection is **GET-only localhost-guarded**. It does not own, persist or mutate financial transactions. A failed ledger reader is visibly BLOCKED.
- The Trading Desk is the original `derivatives-terminal-v704.html` native application, retaining real forms, chart controls, v707 chat and v709 supervision. The v8 styling layer does not introduce a competing trading engine.
- Committee research retains separate explicit approval for up to 32 potentially paid model calls. Completed research can be used to propose candidates, but candidate creation does **not** authorise Hermes specialist reviews or an order.
- Mode A and Mode B each retain their own original journals, ledgers, exposure and P&L. No combined $200k figure is published.
- The source projection supports read-only stage review; it does not create a separate durable automation state machine. Further workflow integration is intentionally pending validation of existing research recovery and order idempotency.
