# Directive 018 — Source-Verified Strategic Engineering Architecture

**Baseline:** Mini 017 cumulative source; Version 9 Genesis engineering prototype and Directive 016 Jarvis manager retained.

## Executable design

```mermaid
flowchart TD
  Owner[Owner in Jarvis Messenger] --> UI[Existing ONE DESK UI + Directive 018 strategic panel]
  UI --> API[/api/jarvis-strategy - same localOnly controls]
  API --> STR[Strategic Engine v018 durable state + scheduled tick]
  STR --> HIST[Allowlisted project source and verified file hashes]
  STR --> MM[Owner-bounded model mandate, starts OFF each boot]
  MM --> H[Existing Hermes adapter]
  H --> A[Rachel: strategic model call]
  A --> P[Axiom: master prompt model call]
  P --> R[Grey: separately executed critical review]
  R --> J[(Versioned prompt + receipts + event journal)]
  J --> GATE{Owner approval or preapproved low-risk-only frontend mandate}
  GATE --> GEN[Existing Project Genesis task + COMPLETE master prompt]
  GEN --> TOOLS[Real Git worktree / patch / Node test tools]
  TOOLS --> REVIEW[Review-ready verified Git candidate]
  REVIEW --> REL[Existing Jarvis release manifest, not auto-merged]
  STR -. no trading authority .-> PAPER[(Protected paper engines)]
```

## Code changes

- `nexus/institution/jarvisStrategyV018.js`: actual model-backed discovery/prompt/review stages, strict JSON/evidence gates, durable budget receipts, revised draft, independent critical review, optional owner-authorised low-risk frontend task queue, bounded scheduled model calls.
- `nexus/institution/genesisV900.js`: accepts `masterPrompt` and exact `JARVIS_STRATEGY` origin; passes the complete prompt into existing genuine coding-agent tool loop. Does **not** change restricted paths, tool permissions, test execution approval, merge or trading safety.
- `nexus/institution/jarvisV016.js`: receives separate strategy status and provides a persistent `/api/jarvis/ask` model-backed chat route while keeping deterministic offline command fallback.
- `nexus/server.js`: wires new engine to existing Hermes adapter and Genesis service; no duplicate model provider or paper ledger.
- `nexus/public/one-desk-jarvis-v018.{js,css}`, `nexus/public/one-desk.html`: adds a new teal/white-compatible strategic panel inside Jarvis, preserving Agent Messenger separate shortcut and original Hourly Meeting Room/animations.

## State machine

`RESEARCHING → MASTER_PROMPT_DRAFTED → INDEPENDENT_REVIEW → AWAITING_APPROVAL → GENESIS_PROPOSED → DEVELOPMENT_QUEUED`; exceptional `MODEL_DISPATCH_UNKNOWN`, `NEEDS_REVIEW`, `REJECTED`. Existing Genesis handles `INSPECTING`, `RUNNING`, `TEST_APPROVAL_REQUIRED`, `VERIFY_PENDING`, `REVIEW_READY`.

The strategic model must produce FIVE source-backed improvement recommendations from the provided verified files, one selected recommendation, a detailed master prompt, then an independently executed critique. Revisions are incorporated as a complete prompt; missing revisions block the cycle. Each model call is durably reserved and requires an actual completion receipt. Unknown outcomes cannot be retried automatically.

## Access and safety boundaries

Strategic API inherits existing `localOnly` protections. The implementation generates no shell commands or broker orders. It does not execute code or deploy. Source paths are independently checked using existing Genesis restriction routines and must exist. Low-risk automatic handoff requires an explicit separate owner mandate and an active Genesis mandate, and limits changes to `nexus/public/` source. **Untrusted model-generated JS cannot execute tests unattended:** true OS isolation is still missing. Genesis's existing manual approval remains mandatory.

## Critical evidence distinction

The engine is implemented and can call the actual Hermes adapter, but the model's availability, provider/model identity, response quality, coding performance, and Windows service persistence cannot be established by offline fixtures. Source and test checks are not equivalent to real successful Hermes development or genuine strategic self-improvement. Release merging/ZIP packaging and independent held-out code-evaluation remain unfinished beyond the prior candidate-manifest infrastructure.
