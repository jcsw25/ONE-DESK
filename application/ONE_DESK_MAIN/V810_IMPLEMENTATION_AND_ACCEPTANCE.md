# LD-DIRECTIVE-011 (REVISED) — v8.1.0 Implementation & Evidence-Based Acceptance

## Executive result

A **cumulative v8.1.0 source release** has been assembled on the complete, integrity-verified v8.0.1 R1 codebase. The primary deliverable is the new workflow-coordination layer using existing institutional services, not a new security framework, trading engine, dashboard or agent roster.

**Implementation and offline testing is not genuine operational acceptance.** The full 32-agent-turn Hermes process, real public derivatives feed, live Windows ONE DESK browser/backend, private historical data migration and authentic research-to-Dimon-exit lifecycle remain **PENDING** until actual witnessed results are recorded.

## Implementation inventory

| Component | Actual source delivered | Status |
|---|---|---|
| Unified workflow coordinator | `nexus/institution/workflowV810.js`, durable metadata journal, source referenced stage model, restart uncertainty, SHA-256 chain | IMPLEMENTED / OFFLINE TESTED |
| ONE DESK integration | `nexus/public/one-desk.html`, `one-desk-v800.js`, `one-desk-v800.css` | IMPLEMENTED / CHROMIUM FIXTURE TESTED |
| Existing committee bridge | v810 research form delegates once to v70; receipt-backed completion read from original journal | IMPLEMENTED / OFFLINE TESTED |
| Specialist research quality | v70 committee prompts now use the approved named roster role and expertise, preserving independent opening and final LONG/SHORT constraints | IMPLEMENTED / OFFLINE TESTED |
| Non-executing automatic handoff | v810 creates a candidate only for an expressly consented, selected Mode A or Mode B account | IMPLEMENTED / OFFLINE TESTED |
| Meridian/Circuit | v810 deliberately delegates Owner-approved paid review to existing Mode A/v703 or Mode B/v705 bridges; no model response invented | IMPLEMENTED / OFFLINE TESTED WITH FIXTURES |
| Paper execution | Explicit Mode B Owner approval delegates to existing v705 risk-checked paper execution; Mode A retains original combined gate | IMPLEMENTED / OFFLINE TESTED WITH FIXTURES |
| Portfolio supervision | Original v709 remains authoritative; read-only source-linked stages expose available Dimon reviews and management events | IMPLEMENTED / READ ONLY OFFLINE TESTED |
| Independent paper-account ledgers | Original Mode A/v691 and Mode B/v704 remain unchanged; source-linked status never totals accounts | PRESERVED |
| Performance and intelligence memory | Original forecast, Alpha, Grey and memory systems remain; automatic per-workflow independent closed-trade result correlation is not yet established | PARTIAL / PENDING |
| Windows launch and import | `START_ONE_DESK_V810.bat`, `IMPORT_V810_HISTORY.bat`, `VERIFY_V810_RELEASE.bat`, `RUN_WINDOWS_V810_ACCEPTANCE.bat` | IMPLEMENTED / WINDOWS EXECUTION PENDING |
| Source import integrity | Existing importer validates new workflow journal hash-chain while excluding secrets and refusing overwrites | IMPLEMENTED / OFFLINE TESTED |
| Security scope | No Owner authentication or new security system added; original permissions and paper-risk constraints preserved | SCOPE EXCLUDED |

## Test evidence

- **Original source baseline:** verified v8.0.1 R1 manifest **722/722** before modification.
- **Dedicated new v8.1.0 workflow tests:** **22/22** passed, including stable request IDs, paid-call guard, restart, duplicate submissions, source-only handoff, explicit paid review, separate paper approval, journal tampering, source-only status and frontend interface code.
- **Selected cross-generation integration/regression tests:** **181/181** passed.
- **Full historical suite:** **956/961 passed; five long-standing historical failures remain**: `liveDesktopReadiness`, `messaging`, `researchHandoffsViewer.v14`, `step5ServerPatch.v14`, `step6bInstaller.v14`. Original five have been carried forward with their true test exit results and without deletion.
- **Static source integration audit:** PASS. This checks code registration and syntax, **not** genuine Hermes or Windows startup.
- **Chromium desktop 1440px / mobile 390px:** mock-API fixture test of ONE DESK navigation, research form, durable workflow rendering, explicit destination/consent and sync control passed. Browser fixture is **not** a running server or genuine paid call.
- **Actual Windows + Hermes + public market provider + private data migration + real paper order:** **PENDING**.
- **Real broker execution:** DISABLED. All financial results remain fictional.

## Specific anti-duplication behaviour

1. A workflow writes the research-dispatch intent *before* calling the original committee.
2. The same stable client request ID returns the prior workflow record. It does not start another 32-call meeting.
3. On an unknown provider response or interrupted dispatch, the stage is NEEDS_REVIEW and no automatic paid retry is scheduled.
4. A candidate handoff is only attempted if the workflow has express prior consent or receives manual consent. Original v703/v705 candidate IDs remain authoritative.
5. The coordinator records intent before delegating an explicit trading-agent review or fictional order. Repeated requests return the prior attempt; the original bridges are responsible for their own risk checks and idempotent financial record.
6. Restart replays **no** paid Hermes call and **no** financial action. It reads existing source journals and blocks ambiguous outcomes.

## Financial integrity

Existing actual private histories are not bundled. Both paper engines are retained without rewriting original money calculations, past positions or transaction events. The new coordinator does not hold an account balance, recompute realised P&L or place an exchange order. When an original account or journal reader fails, its workflow source status is blocked/unverified rather than silently inventing success. Historical data must be copied only through the approved dry-run/missing-file importer.

## Unresolved requirements vs Directive 011

**Not fully demonstrated:** genuine full 32-turn Windows/Hermes meeting, actual provider-fresh Mode B quote and executable fictional fill, independent live browser/end-to-end run, every historical bug fixed, and automatic closed-trade-to-evaluation-memory linkage. These require real runtime and/or additional engineering, and are not claimed complete.

**Deliberately not introduced:** security redesign, new agents, real exchanges, new trading accounts or independent ledgers.

## How to reproduce

From the extracted `LunaDesk_MAIN` on a PC with Node.js 22+:

```text
node scripts/verify-release.js
node scripts/integration-audit.js
cd nexus
node --test tests/workflowV810.test.js tests/oneDeskV800.test.js tests/oneDeskQaV801.test.js tests/institutionalIntelligenceV70.test.js tests/institutionalExecutionV705.test.js tests/portfolioSupervisionV709.test.js tests/tradingDeskV707.test.js tests/derivativesV704.test.js tests/alphaValidationV708.test.js
```

Run `node --test tests/*.test.js` separately for the entire historical suite; the known five missing dependencies/fixtures are expected to remain unresolved in the current baseline. For genuine local server acceptance and permitted paid workflows use `V810_WINDOWS_ACCEPTANCE.md`.

**Acceptance classification:** Implemented and offline tested — **not live Windows/Hermes verified**, not certified profitable, not ready for real-money execution.
