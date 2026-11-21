# MASTER DIRECTIVE 020 — JARVIS GD02 Development Candidate
**Status: SOURCE IMPLEMENTATION / OFFLINE TESTED; FULL WINDOWS/GPT/HERMES ACCEPTANCE BLOCKED.**
**Date:** 20 November 2026 (Sydney). **Baseline:** original JARVIS GD01 ZIP, unchanged and retained separately. No private runtime data included.

## A. Architecture audit and exact stopping points

GD01 real source flow:
`ONE DESK Messenger / JARVIS → jarvisAutoLoopV019.tick → jarvisStrategyV018 → GenesisV900 → HermesAdapterV830 (owner-permitted calls) → model-directed patch → isolated Git worktree → VERIFY_PENDING → manually approved verify → REVIEW_READY (candidate Git ref)`.

Blocking boundaries found: `genesisV900.advance()` paused AI-modified JS tests at `TEST_APPROVAL_REQUIRED`; `verify()` could run independent tests only on host under manual approval; `jarvisAutoLoopV019.tick()` never called Genesis `verify()` or staged verified commits; there was no OS-level code execution boundary, owner-controlled staging or end-to-end genuine Hermes certification.

## B. Integrated new flow

`J019 existing timer → Genesis actual model/tool step → detached source patch → pinned Docker restricted container self-test → container-only generated-code test + syntax check → Genesis existing independent verifier + candidate Git ref → J019 existing timer → detached staging cherry-pick → container-only regression → staging commit + hash checked JSON → OWNER_APPROVAL_REQUIRED`.

The same backend, Hermes adapter, authentication rules, mandate budget, Genesis journal and J019 timer are retained. There is no second agent or separate scheduler. Two paper ledgers and execution services are unchanged. No automatic production merge or trade permission was added.

### Actual changed or added modules

- `nexus/institution/sandboxRunnerV020.js`: digest-pinned Docker restricted runtime; trusted image-inspection and container-security preflight; tracked-source readonly snapshot and inventory; no network, no socket, no credentials/private data mounts, nonroot UID, read-only root, privilege drops, CPU/memory/process caps, timeout, teardown and source/output hashes.
- `nexus/institution/genesisV900.js`: source-test operations use sandbox when verified; absence blocks unattended verification, retaining the existing separately approved manual path. Actual test result hashes and source snapshot references stored in Genesis review.
- `nexus/institution/candidateStagingV020.js`: only REVIEW_READY candidates with exact allowed source changes; detached stage, commit replay, regression and immutable stage manifest. Never merges into active Git HEAD.
- `nexus/institution/jarvisAutoLoopV019.js`: **no new timer**; original permitted tick extends to independent verification and staging; blockers and stage receipts remain in its existing hash-linked journal; migration of existing V019 state preserves original events.
- `nexus/server.js`: injects one sandbox adapter into existing Genesis and J019 instances.
- `nexus/institution/genesisToolsV900.js`: protects the new security/staging code from self-modification by generated source patches.
- `nexus/public/one-desk-jarvis-v019.js` and ONE DESK shell: surface actual pinned-container status and staged candidate IDs in original Messenger.
- `nexus/tests/gd02V020.test.js`, `nexus/tests/gd02SandboxAcceptanceV020.test.js`: fixture orchestration, Git staging and Docker command-policy tests; security check is **only active inside real Docker**.
- Windows read-only preflight scripts and deployment guide. No automatic image pull, payment or installation.

## C. Security isolation architecture

Docker Desktop Linux engine with approved local **digest-pinned** Node image; no `docker pull`. Controller creates a temporary Git-tracked source copy, filters private `.owner`, `.env`, `nexus/data`, `logs`, `.git`, `node_modules`, secrets and bundled archives, limits file size/count/total bytes, rejects symlinks, computes SHA-256 inventory and gives container exactly one readonly source bind mount. Controller submits an allowlisted Node test/syntax plan. Container runs with `--read-only`, `--network none`, `--cap-drop ALL`, `--security-opt no-new-privileges`, nonroot `65534`, bounded pids/memory/CPU/wall time, no IPC, and private bounded noexec `/tmp`. No host network, shell tool, Docker socket, broker route or source write capability is exposed. Tests results and their source/content hashes are retained by the trusted host controller.

**Important:** OS isolation is not established merely because the source contains Docker arguments. Until the Owner's Docker Desktop executes the *actual* restricted-container self-test and a real candidate, every unattended code execution remains disabled. Independent security/Hale review is still necessary before production trust. Malicious code executing through browser tools, container escapes and external dependencies remain topics for review, not proven absent.

## D. Real test evidence

The test suite executes actual Node tests and Git operations, but the new Docker policy tests inject fixture Docker responses; a fixture is **not** an actual sandbox or actual Hermes completion. The actual OS self-test cannot run on this isolated development machine where Docker is unavailable.

- New GD02 tests: **6/6 PASSED**, including a genuine Git detached-worktree source correction/staging exercise using fixture model and fixture sandbox responses (NOT Docker).
- Existing Genesis / JARVIS regression tests: **PASS in focused offline execution**; inspect the full Node suite for all historical failures.
- Full Node suite: **1,118 passed / 1,124 total; 5 historical failures, 1 security acceptance test intentionally skipped outside a real Docker worker**. The five failed legacy test names remain unchanged from GD01. This is offline Linux execution, not live Windows acceptance.
- New release manifest: **889/889 source hashes VERIFIED**. Sealed Directive 018 backup SHA-256 verified unchanged (`dfb04f1384598ee971e1ca654cb4ab84c6dd56a9d3016b242da39b6c9914dc7b`). Static integration-audit: **PASS**.
- Actual Docker restricted-container preflight in this runtime: **BLOCKED** (no pinned Docker image configured; no Docker daemon was used). Windows Docker restrictions: **PENDING**.
- Genuine GPT via Hermes model-driven patch on the Owner's Windows PC: **PENDING**.
- Unknown real application defect, full independent acceptance, restart on Windows: **PENDING**.
- Evidence that repeated learning improves held-out engineering outcomes: **NOT DEMONSTRATED**.
- Full browser interaction, production merge or release approval: **NOT PERFORMED**.

## E. Release designation

This is **JARVIS GD02 DEVELOPMENT CANDIDATE**, not a completed GD02 release. No automatic promotion to production is authorised. The current application retains its original v9.0 package/API version internally for compatibility until the Owner accepts a real GD02 release. Previous baseline ZIP remains an independent rollback asset. New source adds no real or automatic trading authority.

## F. Precise Windows acceptance

See `GD02_DIRECTIVE_020_WINDOWS_START_HERE.md`. First run the bundled source hash verifier and original backup verifier, manually establish the trusted Git baseline, install/configure Docker Desktop Linux engine with a locally available digest-pinned approved Node image, run the actual security preflight and a non-financial real GPT/Hermes engineering task. Confirm candidate and stage records, restart pause, original installation integrity and no altered paper accounts. If the Docker or model gateway is missing, mark BLOCKED; do not claim completion.
