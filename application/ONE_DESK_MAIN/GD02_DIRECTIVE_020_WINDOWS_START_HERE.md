# JARVIS GD02 — Directive 020 development candidate

**Classification: DEVELOPMENT CANDIDATE / NOT AN ACCEPTED GD02 RELEASE.**
Source baseline: exact unchanged `JARVIS_GD01_FULL_APPLICATION.zip`. The original Directive 018 archive remains sealed alongside this cumulative candidate. All private paper ledgers, Owner tokens, credentials, user messages and deployment remain on the Owner's existing machine. This package does not copy them.

## Evidence-based problem

GD01's `genesisV900.js` could patch detached worktrees but barred unattended modified-JavaScript tests without a sandbox; its candidate commits did not enter staged integration. `jarvisAutoLoopV019.js` stopped at Genesis `VERIFY_PENDING` or `REVIEW_READY`; no isolated independent test or reviewed staging was driven by its own timer. Actual GPT/Hermes execution was not verified.

## Source-level additions (GD02 candidate)

- `sandboxRunnerV020.js`: trusted Git-tracked snapshot excluding owner private data; **no `.git` or `node_modules`**; SHA-256 inventory; user-approved immutable image pinned to digest; Docker Linux run with read-only root and source mount, no network, no Docker socket, non-root, dropped capabilities, restricted resources, bounded time and cleanup. A real restricted-container self-test is required before unattended generated-JS tests. No automatic image pull or dependency installation.
- `genesisV900.js`: retains existing owner test-approval path if sandbox absent; routes independent modified-source tests to sandbox when its restricted-container self-test passes; records source hash, image ID and actual result. A failed or missing sandbox never silently switches an automated test to host execution.
- `jarvisAutoLoopV019.js`: **reuses its existing 60-second scheduled tick** and journals. Under an active bounded Owner mandate, advances a Genesis `VERIFY_PENDING` candidate through independent sandbox verification, and then a `REVIEW_READY` candidate through source-scoped staging. No automatic new mandates, production merge or live order.
- `candidateStagingV020.js`: applies a verified Genesis commit to a **separate detached staging worktree** based on its recorded source commit, fails on unexpected changed files or failed container tests, writes a hash-checked candidate manifest, and stops at `OWNER_APPROVAL_REQUIRED`. No installed files are overwritten.
- Existing JARVIS UI displays Docker readiness, staged candidate IDs and blockers. No new dashboard or scheduler.
- `gd02V020.test.js` and `gd02SandboxAcceptanceV020.test.js`: source-level fixture controls and an **actual-Docker-only** restrictive boundary test (skipped on ordinary host suite).

## Windows owner acceptance (NOT executed here)

1. **Before extraction:** back up GD01 and both original paper ledgers separately. Stop the old ONE DESK server. Extract this archive into its own directory, not on top of GD01. Keep the original Directive 018 backup untouched. No simultaneous processes on :3020.
2. Install/use Node.js 22+, Git for Windows, **Docker Desktop configured for WSL2 Linux containers**, with a deliberately approved local Node 22 image pinned by registry digest. Review Docker Desktop's trusted filesystem sharing and default security policy. Example syntax (NOT an actual digest):
   ```powershell
   $env:GD02_SANDBOX_IMAGE='node:22-bookworm-slim@sha256:<REAL_64_CHARACTER_DIGEST>'
   docker image inspect $env:GD02_SANDBOX_IMAGE
   ```
   Manually fetch and inspect the chosen image **before** invoking the worker; this project never pulls images by itself. Do not mount your home directory, Windows drive root, Docker socket, credentials or account history into the worker.
3. Run `node scripts/verify-release.js` and `node scripts/verify-jarvis-backup-v019.js`. **Only after the manifest passes**, if `.git` does not exist, run the existing `node scripts/bootstrap-evolution-git.js` to establish an explicit source checkpoint. Inspect what that script stages; it excludes runtime/private history.
4. Run `VERIFY_GD02_DEVELOPMENT_CANDIDATE.bat`. It checks the Docker restricted-container runtime, tracked source snapshot, no-network/no-secrets policy and offline regression tests. A `BLOCKED` result means automatic generated-JS tests MUST remain disabled. The previous explicit manual test approval remains available where the Owner accepts its risks.
5. Launch the existing `START_ONE_DESK_JARVIS_AUTOLOOP_019.bat` in the extracted GD02 source folder. Navigate to ONE DESK Messenger → JARVIS AutoLoop. The UI must show sandbox ready, original backup verified, and no active paid mandate on initial boot.
6. Under a **separately explicit capped consent**, conduct one actual GPT via Hermes source task (a low-risk, real defect). Verify provider/model/receipt ID and actual tool trace in Genesis. Observe the automated J019 timer progress from detached source change through sandboxed test, reviewed candidate commit and staging. Do not manually copy outputs between agents. If the provider is unavailable, mark `PENDING`, not `PASS`.
7. Verify candidate staging manifest under `nexus/data/jarvis-stage-v020/<task-id>.json` and the source-scoped detached staging worktree; `productionApplied=false` and `OWNER_APPROVAL_REQUIRED`. Restart the app and confirm mandates pause and no model calls or trades replay. Independently verify original GD01 remains unchanged and both paper ledgers balance.
8. Conduct Owner/Hale security review, run broader unfamiliar held-out engineering tasks and full browser/regression suite. Only after those steps can an approved active release be named GD02.

## Current acceptance and rollback

- Source integration: test results in `GD02_DIRECTIVE_020_ACCEPTANCE.md` (specific commands/date).
- Real Docker/WSL2 isolated security execution: **PENDING** where Docker not available; code self-test must pass on Owner PC.
- Genuine Windows GPT/Hermes unknown-defect pilot: **PENDING**.
- Multi-task held-out improvement evidence: **NOT DEMONSTRATED**.
- Production merge, private account migration, broker access: **NOT PERFORMED**.

Rollback: stop the GD02 server and launch the untouched GD01 folder. Do not overwrite any private journals or merge new source into old production until separate acceptance. No real-money trading or automatic trading authority is added.
