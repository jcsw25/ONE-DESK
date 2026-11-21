# JARVIS GD03 — Master Directive 022 Implementation and Acceptance

**Release classification:** SOURCE-INTEGRATED DEVELOPMENT CANDIDATE; **NOT** a fully accepted autonomous investment institution.

**Source:** `JARVIS_GD02_DEVELOPMENT_CANDIDATE_FULL_APPLICATION.zip`, SHA-256 `33868e823a21193b4bd07abfda08ac3f4027dc19ea9e2fa8a41f1d7013afa9ca`. GD02 remains an independent rollback asset and was not overwritten. The original immutable Directive 018 backup within the source was not modified.

**Execution environment:** isolated Linux/Node 22.16.0 source/test runtime. **Not** the Owner's Windows instance or the authenticated GPT/Hermes provider. All simulated external data and model replies in new tests are explicitly fixtures.

## A. Source-backed architecture audit

Existing components retained and reused:

| Existing system | Observed source | GD03 handling |
|---|---|---|
| Real scheduled research, specialist handoffs and model receipts | `nexus/institution/autonomousIntelligenceV830.js` | Added post-persist event subscriber; reused existing scheduler and mandatory Owner mandate. No competing research scheduler. |
| Research committee and 32-turn debate | `committeeV70.js`, `investmentCommitteeV60.js` | Preserved; independent source committee still requires its original authorisation. No artificial meetings. |
| Strategy qualification and memory | `alphaValidationV708.js`, `intelligenceMemoryV830.js` | Preserved; no automatic trading qualification or evidence-free learning promotion. |
| Synthetic paper ledgers and deterministic execution controls | `terminalPaperV691.js`, `derivativesPaperV704.js`, `derivativesExecutionV705.js` | **Read-only** summaries; not modified. Original explicit Owner paper mandate and source qualification remain required. |
| CEO position supervision | `portfolioSupervisionV709.js` | Retained, including existing bounded optional mandates, restart caution and deterministic paper controls. |
| JARVIS engineering, Strategy 018, AutoLoop 019, Genesis and Docker candidate 020 | `jarvisV016.js`, `jarvisStrategyV018.js`, `jarvisAutoLoopV019.js`, `genesisV900.js`, `sandboxRunnerV020.js` | Unchanged core; Hale may refer evidence-backed software defects through existing `jarvis.addIssue`. |
| ONE DESK unified UI | `public/one-desk.html`, existing CSS/JS | Added read-only panels within Research, Performance and System & Operations; no replacement application or sidebar. |

**Unresolved design input:** the full original Master Directive 021 was not demonstrated to be present in the extracted GD02 archive. The Owner's Directive 022 text remains the governing requirements. No invisible 021 permissions are inferred.

## B. Actual implementation

**1. Deterministic data-integrity gate and Officer Hale first-line oversight**

New `nexus/institution/integrityOversightV022.js` provides source-type freshness policies for perpetual markets, spot prices and periodically published economic releases; provider allowlists; timestamp skew/future checks; source-digest and value validation; independent contemporaneous quote conflict checks; a tamper-evident journal; data rejection and durable incident creation. Each incident is attributed to Officer Hale. Actual deterministic assessment states do **not** impersonate an LLM investigation. An engineering referral to original JARVIS requires both an existing assessed incident and an actual cited regression-test identifier. No financial or source modification authority was granted to Hale.

**2. Evidence-backed investment research integration**

Added a source-event subscriber to V830 **after its authoritative journal is persisted**. Every real existing V830 proposal, investigation, specialist handoff and completed research job can be projected into an independent durable GD03 index. V830's existing research mandate, 5–1440-minute schedule, model-call cap and recovery policy remain unchanged. Failed provider checks now emit durable rejection records for Hale rather than silently disappearing from the research audit. Existing market prices are sourced from original V830/Hyperliquid adapters, not a new financial feed.

**3. Falsifiable structured hypotheses and immutable forecast lifecycle**

Extended existing V830 synthesis prompt to *optionally* return a JSON hypothesis including direction, horizon, probability where supportable, mechanism, contradictory evidence, invalidation and test method. GD03 accepts one only when the real recorded job contains completed tool evidence, genuine model completion receipts and a distinct specialist challenge. It refuses fabricated source references. Each accepted forecast retains the original synthesis receipt and immutable methodology/forecast record. A fresh validated baseline price is required to form a precommitted, prospectively evaluable forecast. Neither a GPT hypothesis nor the data gate can authorise a paper order.

**4. Deterministic no-trade decisions and thesis watch**

Because a V830 research forecast alone is **not** qualified by the original V708 strategy laboratory or the existing V705 institutional committee/order contract, GD03 explicitly records `NO_TRADE` with `NO_QUALIFIED_STRATEGY_AND_NO_STANDING_PAPER_AUTHORITY`. It cannot silently call a trading endpoint. Upon later validated provider data, material adverse movement can generate a persistent `PRICE_DIVERGENCE_REVIEW_DUE` observation. That observation is **not** an agent trade review or executable position adjustment. Original V709 position supervision stays authoritative.

**5. Independent prospective evaluation**

When an independently checked source arrives **after** the immutable forecast's target time, GD03 computes return direction and a single-observation Brier score (only if a probability was supplied). Stores outcome evidence, the unaltered original hypothesis digest and a neutral benchmark reference, without treating it as paper P&L. Repeat inputs cannot duplicate evaluation. Aggregate counts, directional hit ratio and mean Brier are exposed as exploratory summaries. The UI flags insufficient prospective samples. No automatic model retraining, profitability claim or untested prompt/rule promotion.

**6. Unified read-only status API and panels**

New local-origin-only endpoints: `GET /api/v022/status`, `GET /api/v022/hale`, `GET /api/v022/hale/incidents/:id`, and a separately invoked no-paid-work `POST /api/v022/sync` that only indexes original V830 records. Original ONE DESK page gains Research Topics, Research Hypotheses, Deterministic No-Trade Decisions, Thesis Monitoring, Independent Forecast Evaluation and Officer Hale incident panels. All rows render from actual persisted backend data and use text-safe DOM operations. No fabricated running-agent UI.

**7. Protected source boundary**

Extended existing Genesis protected-path denylist to prevent autonomous model-generated changes to GD03 safety/evaluation modules and the V830 orchestrator. Original restrictions, sandbox, signing concerns, model-call mandates and Owner gates are preserved.

## C. Actual tests performed

- New GD03 direct tests: **21 / 21 PASS** (source freshness, time skew, provider allowlists, cross-source conflicts, Hale incident persistence, referral gates, tampering, real V830 event notification with provider failure, bounded journal sync, independent specialist receipt qualification, immutable forecasting, chronological Brier outcome, duplicate suppression, no-trade default, adverse thesis monitor, protected-source ACLs).
- Original V830 focused suite plus GD03 focused subset: **37 / 37 PASS** at an earlier pre-final checkpoint; current GD03 direct suite: **21 / 21 PASS** after subsequent additions.
- Full cumulative Node tests (after creating a **temporary, test-only** Git repository from project source): **1,145 total; 1,139 PASS; 5 FAIL; 1 SKIP**. Existing five inherited failures are: `liveDesktopReadiness.test.js`, `messaging.test.js` (Express unavailable in offline environment), `researchHandoffsViewer.v14.test.js`, `step5ServerPatch.v14.test.js`, `step6bInstaller.v14.test.js`. No regression test was suppressed or deleted. Without the test-only Git checkpoint, the pre-existing v850 isolated-worktree test also fails `EVOLUTION_GIT_REQUIRED`; after local Git bootstrap it passes.
- Original static source integration audit: **PASS**.
- Chromium desktop fixture, using actual GD03 HTML and JS with **injected API response fixtures**: **PASS**, zero page-script errors. This is not an actual server or live-provider acceptance.
- Windows startup, real Hermes/GPT, live market-source acceptance, Docker isolation, all real agent coordination, actual persisted simulated paper order, sustained automatic market strategy performance, untouched prospective investment gains: **NOT TESTED / NOT ACCEPTED**.

## D. Master Directive 022's ten acceptance gates

| Test | GD03 status | Evidence / remaining work |
|---|---|---|
| 1. Autonomous research discovery | **PARTIAL (existing V830)** | Real V830 scanning, timestamps, proposal persistence and event notification are implemented. Provider calls/authenticated Windows server operation pending. |
| 2. Multi-agent investment research | **PARTIAL (existing V830)** | Distinct specialist roles, real receipts and source references required; test fixtures passed. Genuine independently commissioned GPT/Hermes research not executed in this environment. |
| 3. Autonomous paper trading | **BLOCKED** | No new automatic paper entry route. Existing V705 requires completed qualified institutional committee plus explicit Owner paper authorisation. D022 cannot silently bypass it. |
| 4. Autonomous position monitoring | **PARTIAL** | Deterministic thesis divergence observations implemented; original V709 mandate-based paper supervision retained. Live continuous monitoring pending. |
| 5. Independent evaluation | **OFFLINE TESTED** | Immutable source-linked forecast scoring and benchmark reference tested on fixtures; live prospective forecasts/real-market replay pending. |
| 6. Demonstrable learning | **NOT COMPLETE** | Verified source evidence preserved; no measured held-out behavioral uplift or approved strategy/method promotion. |
| 7. Hale integrity investigation | **PARTIAL / OFFLINE TESTED** | Deterministic rejection, incident, investigation-first-pass, and JARVIS referral paths tested. Independent GPT/Hale deliberation and real production feed failures pending. |
| 8. JARVIS self-correction | **GD02 PRESERVED / LIVE BLOCKED** | Genesis/JARVIS source retained; Docker/Windows/Hermes genuine autonomous repair pending. |
| 9. Continuous autonomous operation | **PARTIAL** | No additional scheduler; V830, V709, JARVIS timers retained with restart policies; real Windows unattended cycling pending. |
| 10. Risk & authorisation enforcement | **OFFLINE TESTED / PRODUCTION PENDING** | Unverified quotes rejected, no new trading authority, protected development paths; original financial limits preserved. Full live policy penetration test pending. |

**No acceptance gate should be upgraded from `PARTIAL`, `BLOCKED` or `NOT COMPLETE` merely because a fixture passes.**

## E. Installation, migration, verification and rollback

1. Preserve existing GD01/GD02 installations and independently back up private Mode A/B paper ledgers, chats, research journals, `.owner` credentials and Hermes configuration. The release ZIP never imports those automatically.
2. Extract GD03 into a **new** directory. Stop any other server using port 3020. Do not overwrite the active release.
3. Run `VERIFY_GD03_DEVELOPMENT_CANDIDATE.bat` (hash integrity, source integration and focused test). The script does not spend on model calls, send financial orders or install dependencies. Original full historical suite can be run separately with `node --test tests/*.test.js` from `nexus`.
4. Run `START_JARVIS_GD03.bat`. This reuses the original `START_ONE_DESK_V900.bat` launcher, which may request an explicit `npm ci` installation of pinned dependencies. It may also initialise the original verified Git checkpoint for earlier evolution tools. Check displayed port/Origin/Owner controls.
5. In the original Research Committee and System & Operations views, inspect the GD03 source-backed panels. Start real research only with V830's bounded Owner-approved mandate and independently validate genuine Hermes provider receipts. Check Hale incidents from actual rejected provider data; inspect original separate paper accounts without modifying them.
6. Perform live model, source and Windows acceptance, Docker GD02 acceptance and policy review before authorising expanded autonomy. No new paper permissions are created by installing GD03. Keep real brokerage execution disabled.
7. Roll back by stopping GD03 and launching the untouched GD02 directory. Do not overwrite private newer financial journals or manually merge incompatible account snapshots.

## F. Priority blockers before a fully accepted GD03

- **Original Directive 021:** full text/source not verified within GD02 archive; reconcile exact approved owner authority and risk policy before adding automatic paper eligibility.
- **Autonomous paper execution:** needs independently tested pre-qualified strategy gate, explicit scoped standing Owner mandate, deterministic portfolio-level and account-level loss controls, safe V705 handoff and closed-loop paper-only position management. **Not implemented here**, rather than bypassing historical Owner approval semantics.
- **Hale's actual independence:** independent GPT/Hermes investigation with separately scoped evidence, source verification and security authority must be implemented and validated. The rule-based Hale service is not a replacement for this acceptance.
- **Measurable organisational learning:** separate frozen baseline/holdout evaluations, prospective improvement and versioned behavioral changes are required. Written lessons are insufficient.
- **Operating environment:** actual Docker restrictions, authenticated GPT/Hermes model calls, approved data providers, Windows restart/fault tests, source-proven financial ledger reconciliation and owner-controlled production staging remain unverified.

**Disposition:** A cumulative, source-implemented, offline-tested **JARVIS GD03 Development Candidate**. Its new integrity and prospective research-evaluation building blocks are meaningful, but declaring the entire Directive 022 fully implemented would be misleading.
