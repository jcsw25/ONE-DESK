# ONE DESK — Consolidated Source Baseline Audit

**Date:** 20 November 2026 (Sydney)  
**Decision:** SOURCE BASELINE VERIFIED FOR A CONTROLLED WINDOWS/HERMES PILOT; NOT A PRODUCTION ACCEPTANCE  
**Baseline name:** `9.0.0-jarvis-autoloop-019-development-preview`  
**Application:** `ONE_DESK_JARVIS_AUTOLOOP_019_BACKED_UP_DIRECTIVE_018_FULL_APPLICATION.zip`

## Scope and discovery

The newest accessible cumulative source archive was located in the user's ChatGPT Library, rather than assumed missing. It contains ONE DESK v9.0 Project Genesis, the JARVIS Directive 016 checkpoint, Mini 017, the Directive 018 Strategic Engine preview, and an additional backed-up JARVIS autonomous development loop labelled 019. It is an **existing cumulative development preview**, not a release produced by this audit or a confirmed Windows installation.

**Important ID collision:** The archived **JARVIS Autonomous Development Loop 019** is different from the Owner's newly supplied **MASTER DIRECTIVE 019 — Autonomous Intelligence, Multi-Agent Trading & Continuous Self-Improvement**. The latter must NOT be marked completed merely because this archive carries `019` in its name. Keep both records distinct.

## Independent source checks performed now

| Audit | Result |
|---|---|
| ZIP central directory/CRC | PASS — no corrupt member |
| SHA-256 source manifest | PASS — 880/880 files |
| Directive 018 immutable archive retained | PASS — original archived bytes identical to separate prior Directive 018 release |
| Directive 018 backup SHA-256 | `dfb04f1384598ee971e1ca654cb4ab84c6dd56a9d3016b242da39b6c9914dc7b` |
| Source version lineage relative to v9.0 ZIP | 832 shared source-file paths, 821 byte-identical, 11 intentionally changed, 49 added, **0 removed** |
| v9 Genesis component | Present: `nexus/institution/genesisV900.js` |
| JARVIS 016 component | Present: `nexus/institution/jarvisV016.js` |
| Strategic Engine 018 component | Present: `nexus/institution/jarvisStrategyV018.js` |
| JARVIS AutoLoop 019 component | Present: `nexus/institution/jarvisAutoLoopV019.js` |
| Release manifest verification command | PASS — `node scripts/verify-release.js` |
| Backup verification command | PASS — `node scripts/verify-jarvis-backup-v019.js` |
| Static integration audit | PASS — `node scripts/integration-audit.js`; explicitly not live acceptance |
| Fresh Git source checkpoint | CREATED in **temporary Linux audit copy only**: `c71f9f86064cd872cf5a4dcb8d9ee5799c0e0fd2` |
| Targeted 016–019 and Genesis tests | **43 / 43 passed** |
| Full archived Node tests, fresh re-run | **1,112 / 1,117 passed; 5 failed** |

**The same five known historical/environment failures remain:**

- `nexus/tests/liveDesktopReadiness.test.js`
- `nexus/tests/messaging.test.js`
- `nexus/tests/researchHandoffsViewer.v14.test.js`
- `nexus/tests/step5ServerPatch.v14.test.js`
- `nexus/tests/step6bInstaller.v14.test.js`

Those are actual failures, not silently excluded tests. Their specific underlying causes should be investigated independently where the original artifacts/dependencies are available. Test logs were produced in this audit environment. No real Windows PC or running Hermes gateway was accessed.

**Archive SHA-256:** `27fd5eebde9594f9fe161099288f409edd4e0314d816a8a9c31aa950c6cfd7c0`.

## What consolidation means here

No destructive merge was necessary. The accessible JARVIS AutoLoop 019 archive was already cumulative: it retains all v9 baseline file paths, adds the newer JARVIS modules, and includes an exact backup of the preceding Directive 018 application. The appropriate step 1 outcome is to **freeze and verify this existing complete baseline**, rather than overwrite it with an older v9 ZIP or duplicate the JARVIS code.

The audited source files and prior version are untouched in the original Library. The temporary Git bootstrap is strictly an audit worktree action; it is **not** a push to GitHub, an installation on Windows, or proof of live deployment.

## Readiness gates

### STEP 2 — Controlled GPT/Hermes integration pilot: READY TO BEGIN, NOT COMPLETED

The application source, manifest, static integration wiring and targeted tests are sufficiently available to begin a carefully scoped pilot. Required live evidence: exact OpenAI model/provider, authenticated Hermes completion receipt, actual tool-use trace, persisted ONE DESK task and research records, interrupt/restart behaviour, and permissions rejection. Budget and authorization must be explicitly bounded. Do **not** equate test fixtures with live model activity.

### STEP 3 — Master Directive 019 autonomous agent/trading implementation: NOT YET APPROVED TO ACTIVATE

It can be scoped and designed now, but activation of 16 independent agent workstreams, autonomous financial actions or unattended model-generated code should wait for step 2 evidence. The existing archived 019 loop is a *development preview* with fixture-tested model orchestration; it is not proof of the user-supplied multi-agent trading directive. Live trading remains OFF. Paper-trading enhancements must preserve distinct Mode A and Mode B accounts, risk boundaries and existing journals.

## Recommended Windows pilot sequence

1. Keep the prior installation untouched. Extract the verified cumulative 019 archive to a **new folder**, preserving its sibling `ONE_DESK_DIRECTIVE_018_IMMUTABLE_BASELINE.zip`.
2. In the extracted `ONE_DESK_MAIN`, run `VERIFY_JARVIS_AUTOLOOP_019.bat` and inspect the results before launching `START_ONE_DESK_JARVIS_AUTOLOOP_019.bat`. Never overwrite private account ledgers or automatically import credentials. Run only one server on port 3020.
3. With explicit finite model-call approval and a configured Hermes gateway, conduct **one** owner-observed GPT → Hermes → ONE DESK read-only research/tool task. Save receipt IDs and tool outputs, verify restart, and record PASS/FAIL evidence. Do not approve a 16-agent rollout or automatic trading based on a fixture-only demonstration.

## Limitations

- No live Windows startup, Hermes API responses, browser integration, external market-data quality or account-history migration was verified by this audit.
- No trading performance edge, live or paper order, complete 16-agent deployment, autonomous production merge, or OS sandbox capability was demonstrated by this audit.
- The current application uses a bounded, approval-gated experimental auto-loop; model-authored JavaScript remains unsafe to execute unattended without a separately validated OS sandbox.
- This document is a verification record, **not a new software version or operational acceptance certificate**.
