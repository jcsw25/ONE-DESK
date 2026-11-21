# ONE DESK — Directive 019: Autonomous Development on a Backed-Up Directive 018

## Source baseline and immutability

The package retains the original Directive 018 cumulative full application ZIP as a **sibling of the ONE_DESK_MAIN source folder**. `BASELINE_V018_BACKUP_SHA256.json` stores the original SHA-256 digest. The `jarvisAutoLoopV019` supervisor rejects authorization if its backup is unavailable or altered. This is a backup of release source, **not private trading journals or user account data**.

The installed `ONE_DESK_MAIN` source is still the running application. Genesis only changes files in detached Git worktrees based on a version-controlled, manifest-verified checkpoint. It cannot merge to the installed application, commit protected files or deploy a release.

## Actual graph

```mermaid
flowchart TD
  OWNER[Owner explicit capped consent] --> BACKUP[Verify unmodified Directive 018 archive SHA256]
  BACKUP --> AUTH[Authorize 3 separate bounded mandates]
  AUTH --> SUP[Jarvis Autoloop V019 - 60-second local scheduler]
  SUP --> STRAT[Jarvis Strategy V018 evidence-backed model steps]
  STRAT --> HERMES[Existing genuine Hermes adapter: Rachel, Axiom, Grey roles]
  HERMES --> PROMPT[Persisted source-grounded recommendation / master prompt / review]
  PROMPT --> QUEUE[Auto-queue LOW-risk or separately permitted MEDIUM-risk task]
  QUEUE --> GEN[Genesis V900 - budgeted model tools]
  GEN --> WORKTREE[Detached Git worktree from release Git checkpoint]
  WORKTREE --> DIFF[Bounded file patch; real tool result and model receipt]
  DIFF --> GATE{OS sandbox present?}
  GATE -->|NO| APPROVAL[Owner approval before executing generated JS or verifying]
  APPROVAL --> CANDIDATE[Independent tests and candidate commit, review-only]
  CANDIDATE --> OWNERRELEASE[Owner-controlled release integration]
  SUP -. never writes .-> PROD[Installed app / historical chats / fictional ledgers]
  SUP -. never writes .-> IMMUTABLE[Immutable Directive 018 ZIP]
```

## What is autonomous

- While explicitly authorized and the local backend is running: source-backed strategic discovery, model prompt drafting, independent review, low-risk task approval, Genesis task queueing, and tool-stepped code patch generation, bounded by budgets, security scopes and expiry.
- Every loop step uses persisted data and real execution, not scripted fake model completions.
- Multiple stages are executed by separate model requests with required receipt IDs. Role names are not guarantees of independent underlying provider models.
- A 'complete' candidate requires independent source and test evidence. The loop does not call Genesis `verify` automatically because there is no verified OS isolation for arbitrary generated code.

## What is not autonomous

- Not automatic real-money trading, broker access, account data changes, production merge, self-extension of mandates, unlimited model use, or automatic generated JavaScript execution.
- The worker pauses on application restart, independent mandate expiration, source backup mismatch, or a model dispatch uncertainty; continued work requires review/renewed approval.
- The full connected Hermes model → unknown real defect → evaluated candidate and Windows Task Scheduler behavior are not demonstrated by offline fixture tests.
- Releasing multiple verified candidates in one downloadable ZIP remains an owner-supervised downstream step.

## Source additions

- `nexus/institution/jarvisAutoLoopV019.js`: single scheduler coordinating the existing strategic and Genesis engines, backup verification, capped collective authorization, durable audit trail and read-only state.
- `nexus/institution/jarvisStrategyV018.js`: optional, explicit isolated backend code proposal scope; existing protected source checks preserved.
- `nexus/server.js`: routes `/api/jarvis-autoloop/{status,arm,arm-all,pause-all,tick}` and centralized scheduling, with prior independent timers disabled to prevent duplicate model advancement.
- `nexus/public/one-desk-jarvis-v019.{js,css}`: JARVIS controls, current counts, owner consent, actual task progress and reason for any blocker. Original Messenger and Hourly Meeting Room remain unchanged.
- `nexus/tests/jarvisAutoLoopV019.test.js`: backup tamper, owner mandates, activation, real local Git tool-write with fixture model, recovery and view preservation.

## Deployment

Windows launcher verifies the source manifest and immutable backup, confirms dependencies and starts the existing Node server. The separately installed optional Windows scheduled task only starts the server while logged in and the PC awake; it does **not** re-enable paid mandates at restart.
