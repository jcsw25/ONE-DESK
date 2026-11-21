# ONE DESK — Autonomous Evolution Architecture (v8.5)

```mermaid
flowchart TD
    A[Node startup / existing ONE DESK] --> B[Evolution v850 durable source-backed coordinator]
    B --> C[Actual Node test subprocess: predeclared files]
    C --> D{Failing test?}
    D -->|No| E[IDLE: no justified task]
    D -->|Yes| F[Evidence-linked improvement proposal]
    F --> G{Owner authorises bounded isolation?}
    G -->|No| H[WAITING]
    G -->|Yes, controlled fixture| I[Isolated Git worktree]
    I --> J[Research actual failing assertion]
    J --> K[Apply allowlisted deterministic source correction]
    K --> L[Independent unchanged Node regression tests]
    L -->|Fails| M[Record failure / revised attempt / stop]
    M --> J
    L -->|Passes| N[Deterministic code/diff critic]
    N --> O[Git commit correction and versioned lesson]
    O --> P[Persistent experience registry]
    G -->|Yes, explicit model budget for UI| Q[Durable Hermes dispatch intention]
    Q --> R[Existing authenticated Hermes Messenger]
    R -->|Completed receipt| S[Validated single-file unified diff]
    R -->|Unknown| T[NEEDS REVIEW - no retry]
    S --> U[Isolated Git worktree + git apply check]
    U --> V[Independent original UI suite]
    V -->|Passes| W[Verified branch awaits human code/release review]
    V -->|Fails| T
    W --> P
    B --> X[ONE DESK System & Operations / Evolution Center]
    Y[Mode A + Mode B financial journals] -. No write authority .-> B
```

## Source of truth

- `nexus/institution/evolutionV850.js` manages versioned development tasks, real subprocess test observations, bounded cycles, Git worktrees, independent verification and an append-only hashed event chain.
- The mutable execution journal is `nexus/data/evolution-v850/evolution.json`; excluded from source Git snapshot. It is the authoritative record of development work, **not** a financial ledger.
- Source changes are recorded in a Git worktree under `nexus/data/evolution-v850/workspaces`; accepted controlled fixes get isolated `refs/heads/evolution/<id>` Git commits. Versioned lesson JSON also lives in the isolated branch.
- The existing `nexus/institution/autonomousIntelligenceV830.js` and `nexus/institution/intelligenceMemoryV830.js` remain authoritative for **market research** autonomy and timestamp-safe investment research memory. Development experience is logically separate.
- `nexus/public/one-desk-evolution-v850.js/.css` render actual backend statuses within the existing ONE DESK **System & Operations** workspace, behind the four existing primary shortcuts.
- The system does not call any trading engine, amend financial history, mutate owner permissions, create new agents, auto-merge into the running application, or claim investment alpha.

## Durable state sequence

Each task records origin/evidence references, rank, phase, artifacts, test command/output digest, source-change hashes, reviewer evidence and lesson. Each mutating transition appends a SHA-256-linked event including state hash. On each application restart the automatic worker is paused; in-progress source modifications require explicit reconciliation. Unknown Hermes calls are never retried automatically. Scheduler examines actual registered tests only within Owner-approved cycle budget, then idles if no justified work exists.

## Operational limits

Git for Windows plus Node.js 22+ are required for source-editing experiments. `scripts/bootstrap-evolution-git.js` stages **only release-manifest-listed source files**; it does not stage existing private trading history or credentials. Actual application launch still requires its existing pinned npm dependencies; missing Express prevents live server tests in the isolated Linux environment.
