# ONE DESK v9.0 — PROJECT GENESIS Architecture

## Design

```mermaid
flowchart TD
  UI[ONE DESK existing Evolution Center] --> API[/api/genesis - localhost]
  API --> ENGINE[Genesis engineering orchestrator]
  ENGINE --> JOURNAL[(Persistent job + hash-chained events)]
  ENGINE --> MANDATE[Owner-approved standing bounded mandate]
  ENGINE --> HERMES[Existing Hermes messaging adapter]
  HERMES --> RECEIPT[Authentic model receipt required]
  RECEIPT --> ACTION[Validated structured tool request]
  ACTION --> TOOLS[Restricted real source Git/file/test adapter]
  TOOLS --> WORKTREE[Detached isolated Git worktree]
  WORKTREE --> VERIFY[Independent Node test and diff checks]
  VERIFY --> CANDIDATE[Verified Git commit for review]
  CANDIDATE --> LESSON[(Evidence-linked engineering lesson)]
  CANDIDATE --> HUMAN[Separate code integration/production approval]
  ENGINE -. no financial authority .-> PAPER[(Two untouched paper ledgers)]
```

## Execution state machine

`PROPOSED → QUEUED → INSPECTING → RUNNING (bounded model tool steps) → VERIFY_PENDING → REVIEW_READY`.

Failures and interruptions: `TEST_APPROVAL_REQUIRED`, `MODEL_DISPATCH_UNKNOWN`, `NEEDS_REVIEW`, `REJECTED`, `FAILED`, `CANCELLED`.

The model call budget is durably reserved before dispatch. A restart forcibly pauses the mandate. Unknown model outcomes are not automatically retried. A subsequent action requires explicit reconciliation. A model's `finish` output is not counted as success; separate deterministic tests, source validation, actual changed-path inspection and a Git commit are necessary to produce a review candidate.

## Actual tools implemented

`list_files`, `read_file`, `search_code`, `git_status`, `git_diff`, `apply_patch`, `node_check`, `run_tests` and `finish`. These are local, bounded actions, not fake model claims. The model cannot use an arbitrary shell, fetch credentials, call broker APIs, overwrite live financial records or push to a deployment target. Source scopes are defined by the Owner's explicit paths or standing allowed prefixes; financial, governance, credential, data and Genesis runtime files are denied.

## Source execution warning

Git worktrees isolate repository *changes*, not process privileges, filesystem reads or network access. Model-modified JavaScript may execute arbitrary Node code through tests. For that reason, the system requires an additional explicit Owner confirmation before executing tests against model-modified JavaScript. A true constrained OS/container runner is needed before enabling unattended, general-purpose JS test execution or broader automatic merges.

## Specialist roles and evidence

A Hermes adapter may be used for architectural inspection, development planning and source patch proposals. Actual model dispatch is recorded with a durable reservation, returned receipt and tool result. The role fields and model naming support specialist selection; they do not prove multiple independent models or peer-validated reasoning. Independent verification in v9 is based on executed Node tests and Git source inspection rather than the implementing agent's statement.

## Persistence and memory

`nexus/data/genesis-v900/genesis.json` stores tasks, model receipts, tool results, budgets, event-hash chain, evidence and candidate lessons. It is a separate *engineering operational state*, not a financial ledger; runtime data remains excluded from source archives. Read-only v850 legacy lessons are visible without rewriting that earlier registry. Compatible past Genesis candidate evidence is provided to future prompts as narrowly scoped, unproven engineering experience. The experiment registry defaults to `INCONCLUSIVE` until independent held-out evaluation exists.

## Runtime and release boundaries

- `nexus/server.js` mounts the service using the existing Hermes adapter; scheduled observations do not run without a renewed mandate.
- New code exists in `nexus/institution/genesisV900.js`, `genesisToolsV900.js` and the ONE DESK `one-desk-genesis-v900` frontend assets.
- Existing v850 worktree demo remains operational for backward compatibility.
- Git candidates are **review only**, not merged into the running application. No new broker or live execution capability.
