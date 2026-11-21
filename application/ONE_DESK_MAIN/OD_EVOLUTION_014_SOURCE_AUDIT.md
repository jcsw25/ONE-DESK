# OD-EVOLUTION-014 — Baseline, Capability and Dependency Audit

**Baseline:** verified cumulative ONE DESK v8.4.0 package (4,413,627-byte source ZIP as supplied in the preceding release). This release uses the extracted actual source, not prior release claims. Git source checkpoint: `76ccdea` (full digest in the included version-control history). The project was rebranded to ONE DESK in v8.3/v8.4; that identity is preserved.

## Source inventory and existing authority

| Layer | Inspected source | Actual responsibility |
|---|---|---|
| Hermes request/receipts | `nexus/hermesMessaging.js`, `nexus/institution/autonomousIntelligenceV830.js` | Real model completions through existing Hermes Messenger; paid requests subject to Owner mandates. No new model gateway. |
| Research intelligence | `nexus/institution/autonomousIntelligenceV830.js`, `intelligenceMemoryV830.js` | Bounded research proposals, model-generated plan, specialist delegation, tool calls, timestamp-aware memory and methods experiments. Research execution not code development. |
| Research cases/committee | `nexus/institution/workflowV810.js`, `committeeV70.js`, `connectV820.js` | Institution-specific tasks, four-stage debate, CIO/CEO decisions, downstream evidence links. |
| Trading engines | `nexus/terminalPaperV691.js`, `nexus/derivativesPaperV704.js` | Separate Mode A synthetic/Mode B derivatives referenced fictional ledgers; source of financial truth. |
| Trading reviews/supervision | `nexus/institution/derivativesExecutionV705.js`, `portfolioSupervisionV709.js`, `tradingAgentChatV707.js` | Model review + deterministic risk and bounded fictional management, isolated from development. |
| Evaluation | `nexus/institution/alphaValidationV708.js`, `intelligenceMemoryV830.js` | Research hypotheses, reproducible comparisons, no established alpha. |
| App | `nexus/server.js`, `nexus/public/one-desk.html`, `one-desk-v800.js`, `one-desk-v840.js` | Node/Express localhost backend and four-shortcut teal/white ONE DESK interface. |
| Operations | `START_ONE_DESK_V840.bat`, `VERIFY_V840_RELEASE.bat`, `RELEASE_SHA256.json` | Windows launcher and offline acceptance; original source archive has no Git checkout. |

**Audit conclusion:** The application already contained a genuine bounded **research** autonomy subsystem. It did not have a development worker with controlled source checkout, patch application, independent tests, Git commits, learned development lessons or a development activity dashboard. Extending the research planner into unrestricted shell access would have compromised the separate financial engines; this release adds a separate **development-only** executor with a narrow interface to the existing Hermes adapter. It does **not** create a new investment agent.

## Directive 001–013 lineage

The available cumulative source and release notes cover institutional roster and Hermes design, committee/forecast improvements (v7.0), recovery (v7.0.2), financial provenance (v7.0.3), derivatives simulation (v7.0.4), source-linked execution (v7.0.5), agent/CEO desk (v7.0.7), alpha/memory (v7.0.8), CEO supervision (v7.0.9), ONE DESK UI consolidation (v8.0–v8.0.1), workflow (v8.1), evidence integration (v8.2), research autonomy (v8.3), and unified 4-shortcut navigation (v8.4). Historical release documentation documents implementation and offline tests, **not completed real Windows/Hermes acceptance**. In this environment we could inspect source and read-only tests; we could not verify the actual Owner's private research/history or Windows deployment.

## Capability-gap classification at baseline

- **Existing and offline tested:** bounded research autonomy, Hermes adapter and completion receipt contract, committee stage validation, evidence-linked research and paper ledgers, source-integrity verification, teal/white shell.
- **Partially connected:** research-to-development improvement proposals; prior memory evaluation covers research retrieval rather than software quality.
- **Absent:** isolated Git development workspaces, source-file editing by an authorised development workflow, independent code-change verification, versioned development experience, continuous development-task scheduling, Evolution Center controls.
- **Not verified live:** true Hermes-driven development proposals, Windows model spending/worker reliability, actual provider connectivity, research/out-of-sample learning gains, production regression-free deployment.
- **Known full-suite failures:** `liveDesktopReadiness.test.js` (legacy demo launcher missing), `messaging.test.js` (Express unavailable in isolated Linux), `researchHandoffsViewer.v14.test.js` (historical transcript hash fixture missing), `step5ServerPatch.v14.test.js` and `step6bInstaller.v14.test.js` (historical patch/installer artifacts missing). These existed before v8.5 and were not fixed by fabricating evidence.

## Scope choice

OD-EVOLUTION-014 originally requests unrestricted software evolution. The delivered **initial executable loop** deliberately limits automatic edits to the controlled fixture `nexus/evolution/fixture/math.js` in an isolated Git worktree; optional genuinely Hermes-proposed patches are supported for a single explicitly named `nexus/public/*.css|js|html` file, require a separate paid-model approval and independent tests, and remain **awaiting human release review**. General backend source changes are observed and proposed, not auto-modified. This is a substantive prototype but **not the full requested general-purpose self-improving developer**. No self-assessed perfect score.
