# Directive 019 — JARVIS Autonomous Development on a Backed-Up Directive 018

**Classification:** Cumulative development preview, not an independently accepted production autonomy release.  
**Baseline:** ONE DESK v9 + Jarvis 016 + Mini 017 + Directive 018.  
**Date:** 20 November 2026.  
**Git and source:** Manifest-verified cumulative source; installed startup recreates a Git checkpoint from the verified manifest.  
**Original V018 backup:** `../ONE_DESK_DIRECTIVE_018_IMMUTABLE_BASELINE.zip` (an exact byte-for-byte copy of the prior 34,498,923-byte release ZIP, SHA-256 `dfb04f1384598ee971e1ca654cb4ab84c6dd56a9d3016b242da39b6c9914dc7b`).

## 1. Implemented

- **Immutable source backup:** original full Directive 018 ZIP included adjacent to the latest app, checked by the recorded SHA-256 prior to activation. Missing/tampered backup blocks autonomous operation.
- **Continuous bounded strategic cycle:** after the first 24-hour strategy cadence, the owner-authorised loop can start a nonduplicative follow-up after at least 15 minutes, within a two-to-three-cycle cap and a bounded review backlog.
- **Unified local auto-loop worker:** `jarvisAutoLoopV019.js` coordinates strategic recommendation, master prompt, independent review and source patching through pre-existing `jarvisStrategyV018` and `genesisV900` services. Runs every 60 seconds while the backend is alive, after owner authorisation. The separate strategic and Genesis timers are disabled to prevent conflicting automatic steps.
- **One-click bounded consent:** owner can authorize THREE distinct expiring model/engineering mandates in a single deliberately disclosed action, with limits on strategic calls, Genesis model calls, coding tasks, cycles and time. Default UI caps: up to 12 strategic calls, 12 coding model calls, two tasks and two new strategic cycles over 24 hours. Provider charges, if any, depend on the actual connected Hermes model. No API secrets packaged or background paid calls before consent.
- **Optional backend code scope:** explicit second owner checkbox can allow nonfinancial `nexus/institution/` source candidates that are LOW/MEDIUM risk and receive independent review. File paths still pass Genesis's protected-code filters. Model-authored JavaScript must NOT be executed unattended without a verified OS sandbox and separate owner approval.
- **Genuine source modification path:** Genesis uses real Git operations and controlled `apply_patch`, not a prose-only model report. Modified files stay in detached worktrees. Existing model receipt recording and actual tool output verification retained.
- **Persistent work records and safe recovery:** durable event-hash journal, cycle counts, latest statuses, evidence of code changes, untrusted-test approval blockers, and an emergency Pause Everything command. Active paid mandates and auto loop do not automatically rearm after a process restart.
- **Preserved existing UI:** both original Agent Messenger and Jarvis, Hourly Meeting Room layout, speeches/animations, Research Committee, trading/paper ledgers, existing Hermes integration and risk gates remain unchanged.

## 2. Offline actual test outcomes

- `nexus/tests/jarvisAutoLoopV019.test.js`: **10/10 PASS**. Tests include backup tampering and absence, no authorization without distinct mandates, one-click bounded approvals, loop progress, restart pause, and **real Git detached-worktree patch/test/commit using a fixture model**.
- **Complete Node suite after source bootstrap:** **1,112/1,117 PASS, five known historical tests fail** (exact same missing historical launcher/artifacts and isolated Express availability as Directive 018). No new failing tests in the full suite after the verified Git checkpoint is created.
- `node scripts/integration-audit.js`: **PASS**.
- Source backup and source manifest verification: **PASS**.
- **Real connected Hermes inference on Windows:** NOT TESTED.
- **Automated response to previously unknown real ONE DESK code weakness:** NOT TESTED.
- **Unattended execution of model-authored JavaScript or production merge:** NOT PROVIDED (security and owner approval required).
- **Measurable improvement of research or trading results:** NOT DEMONSTRATED.

### Real tool-test versus real autonomy

The offline acceptance harness supplies a **fixture** model action sequence to the actual Genesis executor. Genesis really inspects and patches a detached Git worktree, executes an independent Node test and writes a candidate commit. The original repository stays unchanged. This demonstrates the software execution path; it does **not** prove that a genuine connected LLM independently conceived the patch, that arbitrary unknown code tasks succeed, or that unattended JavaScript execution is secure.

## 3. What is explicitly not done

- No model call to the owner's real Hermes gateway was performed in this build environment. No provider identity, price or completion is inferred.
- No live autonomous Windows session was observed or charged. Running on a different Windows installation remains an acceptance gate.
- No production source, live trading connections, risk/financial ledger files, personal account data or private conversations were edited or included.
- No automatic code integration/ZIP publishing or auto-restart of paid mandates was implemented. Verified candidates still require owner-approved testing/release integration.

## 4. Owner-run Windows acceptance

1. Close every prior local ONE DESK instance and back up private runtime journals separately. Extract this ZIP into its own new folder; do not overwrite Directive 018.
2. Run `VERIFY_JARVIS_AUTOLOOP_019.bat` to validate both source and immutable backup. Verify Node 22+ and Git availability.
3. Run `START_ONE_DESK_JARVIS_AUTOLOOP_019.bat` and permit the pinned lockfile dependency install only if required and authorized.
4. Open JARVIS in the ONE DESK sidebar. Choose caps and an explicit consent checkbox, then click **Authorise + start full loop**. Confirm potential real model charges. Require a correctly connected Hermes gateway.
5. Check `http://127.0.0.1:3020/api/jarvis-autoloop/status` for backup verified, mandate enabled, cycle count, model activity and actual Genesis task IDs. Expect the first step promptly and later steps roughly every 60 seconds while the backend is operational.
6. Review the generated strategic recommendations and master prompt, independent model review receipt, Genesis tool transcript and detached-worktree diff. Verify that the installed source and original Directive 018 backup remain unchanged.
7. If generated JavaScript is to be executed, review it and separately approve tests. No OS isolation is installed. Verify candidate commits and run independent tests before any production release decision.
8. Confirm the two Messenger shortcuts and animated Hourly Meeting Room are untouched; check personal history only after safe opt-in migration with servers off.
9. Pause All, restart the server and verify no new paid model calls occur until reauthorization. Validate rollback to the intact Directive 018 directory.

**Acceptance classification:** Partial implementation of Directive 018's continuous improvement goal, materially improved operational autonomy. Strong claims of fully autonomous self-improving software development remain **UNVERIFIED** until genuine Hermes, Windows, unfamiliar-task evaluation and sandbox gates are met.
