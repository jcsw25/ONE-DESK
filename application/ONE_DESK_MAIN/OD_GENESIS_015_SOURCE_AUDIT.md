# OD-DIRECTIVE-015 — Source Audit and v8.5.2 Baseline

**Inspected baseline:** ONE DESK v8.5.2 cumulative source, not reconstructed release descriptions. Baseline repository commit `b7e04cc` (later QA/source manifest files may be untracked or modified in a working copy). **Project:** ONE DESK / Project Genesis. **Audit classification:** source inspection plus offline tests; no Windows or genuine Hermes connections.

## Source and existing capabilities

| Capability / source | What source actually does | Classification before Project Genesis |
|---|---|---|
| `nexus/institution/evolutionV850.js` | Persistent bounded demo worktree fixer, test observation, an optional UI-only Hermes diff and standalone learning receipts | **FIXTURE TESTED**; general-purpose engineering missing |
| `nexus/evolution/fixture/math.js` | Fixed, deliberately corruptible arithmetic fixture used in acceptance | **FIXTURE TESTED**, not a real application defect |
| `nexus/institution/autonomousIntelligenceV830.js` | Hermes-driven bounded research planning, specialist choices, tool steps and research memory | **IMPLEMENTED / OFFLINE TESTED**, real Hermes pending |
| `nexus/institution/workflowV810.js` | Durable committee/candidate state references and recovery | **IMPLEMENTED**, live complete workflow pending |
| `nexus/institution/connectV820.js` | Evidence packets and paper-outcome research linkage | **IMPLEMENTED**, prospective utility unverified |
| `nexus/hermesMessaging.js` | Actual Hermes messaging integration, completion callback and receipts | **IMPLEMENTED**, Windows Hermes completion pending |
| `nexus/server.js` | Existing Express routes; evolutionV850 attached in process | **IMPLEMENTED**, runtime readiness pending |
| `nexus/public/one-desk.html` | Dark-teal ONE DESK shell, six shortcuts, prior Evolution Center | **FIXTURE TESTED** |
| `nexus/tests/*.test.js` | 1,069 existing Node test cases in v8.5.2 suite | 1,064 passed, five historical failures |
| `.git` / `OD_EVOLUTION_HISTORY.bundle` | Existing local Git worktree bootstrap and cumulative history artifact | **SOURCE VERIFIED** in local build; Windows bootstrap untested |
| `nexus/terminalPaperV691.js`, `nexus/derivativesPaperV704.js` | Separate authoritative fictional paper ledgers | **PRESERVED**; intentionally not changed |
| `nexus/institution/derivativesExecutionV705.js` | v8.5.2 CEO-directed paper order interface | **PRESERVED**; no model approvals required in new CEO path |

### Baseline limitations

1. Existing evolution worker edits an allowlisted arithmetic fixture automatically; genuine model-authored patches only pass through a narrow CSS/JS/HTML UI review route.
2. No general multi-file model-selected source patching, durable engineering tool transcript, per-task run-tests approvals for modified JS, or scoped standing source prefix exists.
3. Existing Evolution Center is bounded but does not expose a general-purpose engineering task state machine.
4. Existing experience registry stores correction receipts, but cross-task procedural improvement remains experimentally unproven.
5. General-purpose coding, held-out self-learning improvements, actual parallel execution and Windows/Hermes acceptance are not demonstrated.
6. No OS/container sandbox utility (e.g. Docker or bubblewrap) was available in the build environment. **A Git worktree is not a security sandbox.** This is a material capability limit.

## Dependency and ownership boundary

ONE DESK UI → local Express API → existing Hermes adapter → genuine model receipt (when connected and authorised) → isolated Git worktree tools → independent Node test command → reviewed Git commit. The independent paper engines, simulation ledgers, active research jobs and credential/data folders are outside the new development worker's edit scope. Operations' older v850 engine continues unchanged, with read-only legacy lessons surfaced in Genesis status.

## Root causes / defects found

- **Confirmed:** v8.5.2 `nexus/server.js` still advertised `ONE DESK v8.5.0` in a VERSION constant. Corrected to v9.0.0.
- **Confirmed:** the main ONE DESK research-to-trade process banner and candidate helper still described mandatory Meridian/Circuit approvals, contradicting v8.5.2 Dimon-directed execution. Wording updated to the actual Dimon → Owner paper permission → deterministic risk-check route.
- **Legacy:** Five historical test failures remain. They involve missing `START_LUNA_DESK_DEMO.bat`, Express not installed in this isolated environment, unavailable pinned transcript, unavailable historical patch script and unavailable historical installer. None were fabricated or deleted.

## Compatibility requirements

Both paper accounts, history-import scripts, Hermes adapters, messaging, community, Research Committee, Hourly Meeting Room, trading-agent chat, CEO-directed simulated orders, portfolio supervision, Alpha Validation, Strategy Laboratory and Directives 001–014 source modules remain present. No live broker trading authority introduced. The initial demonstration of Project Genesis uses disposable repository fixtures; it must never be presented as genuine unattended production software-development success.
