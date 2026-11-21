# OD-DIRECTIVE-016 — Stage 1 Baseline Audit

**Evidence:** unpacked, manifest-verified ONE DESK v9.0.0 archive, source inspections and executed Node tests.
**Audit scope:** source and available release records, *not* the user's running Windows/connected Hermes instance.
**Status:** PARTIAL. The original texts of directives 001–015 are not demonstrated to be present as a complete, separately verifiable set in the release archive. Stage 1 cannot honestly be described as fully complete.

## Verified evolutionary map

| Period | Source-backed progression | Principal evidence |
| --- | --- | --- |
| v4–v5 | Offline quantitative data experiments, backtesting, read-only model/research infrastructure and supervised Hermes integration | `docs/QUANT_V4_MASTER_PLAN_DELTA.md`, `docs/LD_V50_MASTER_PLAN_ACCEPTANCE.md`, `docs/LD_V53_MODEL_INFRASTRUCTURE.md` |
| v6 | Research committee scheduling, research origination, prospective fictional paper handoff, proactive agent operations and cross-workflow evidence | `V60_DESIGN_REVIEW.md`, `V61_RESEARCH_ORIGINATION_DESIGN.md`, `V64_PROACTIVE_AGENT_DOCTRINE_AND_RUNTIME.md` |
| v7 | Committee evidence/agent debate, separate fictional accounts, trading execution reviews, Alpha validation and portfolio supervision | `V70_INSTITUTIONAL_INTELLIGENCE.md`, `V705_IMPLEMENTATION_AND_ACCEPTANCE.md`, `V708_IMPLEMENTATION_AND_ACCEPTANCE.md`, `V709_IMPLEMENTATION_AND_ACCEPTANCE.md` |
| v8.0–v8.2 | ONE DESK shell, durable institutional workflow orchestration and source-verified research/paper feedback | `V800_IMPLEMENTATION_AND_ACCEPTANCE.md`, `V810_ARCHITECTURE.md`, `V820_ARCHITECTURE.md` |
| v8.3–v8.5 | Bounded research autonomy/memory, shared ONE DESK UI, on-device fixture-based Evolution experiment | `OD_EVOLUTION_014_SOURCE_AUDIT.md`, `nexus/institution/autonomousIntelligenceV830.js`, `nexus/institution/evolutionV850.js` |
| v9.0 | Generalised limited model-tool coding in detached Git worktrees, deterministic candidate verification, explicit test-approval gate and protected financial components | `OD_GENESIS_015_ARCHITECTURE.md`, `OD_GENESIS_015_IMPLEMENTATION_AND_ACCEPTANCE.md`, `nexus/institution/genesisV900.js` |

## Existing architecture (source inspection)

ONE DESK page (`nexus/public/one-desk.html`) ⇄ local Express application (`nexus/server.js`) ⇄ original `/api/luna-messenger` and `/api/v8xx` research services ⇄ original Hermes adapter (`autonomousIntelligenceV830.hermesAdapter`) ⇄ v9 Genesis tool-action planner (`genesisV900`) ⇄ bounded source/test adapter (`genesisToolsV900`) ⇄ isolated Git worktrees and candidate commits.

Separate from development execution: the original Mode A and Mode B paper engines and journals, trade risk checks, portfolio supervision, and live-broker-disabled permission boundary.

Directive 016 adds JARVIS atop the **existing** backend and Genesis service; it does not replicate financial ledgers or present a new model provider.

## First five evidenced weaknesses

1. **Critical: no OS isolation for generated-code execution.** An isolated Git worktree does not restrict filesystem, network or process capabilities. Existing v9 requires separate owner consent to execute model-modified JavaScript.
2. **Critical: authentic Windows/Hermes engineering cycle unverified.** Prior v9 evidence describes controlled fixture adapter replies, not a live model finishing an unknown real code task.
3. **High: no empirical self-improvement evidence.** Previous held-out improvement experiments are inconclusive. A growing history log is not proof of increased problem-solving skill.
4. **High: no stable integrated consolidated release pipeline.** v9 verified candidate commits are review-only; no independent merge/release sign-off or scheduled package builder was source-verified.
5. **High: originals of Directives 001–015 not fully established.** Historical references and release reports are available, but completeness of the original directives is unknown. Code must never infer original requirements solely from summary files.

## Five prioritised improvements

1. OS-isolated test runner, process capability controls, and restart acceptance.
2. Live Hermes engineering/evidence integration test on an unfamiliar production-style defect.
3. Matched held-out independent task benchmarks, failed-approach memory and acceptance measurement.
4. Owner-approved staging/merge/release verification pipeline, with scheduled batched packages and rollback.
5. Recovery of original directive documents and a file-backed compliance matrix, dependency graph and technical debt register.

## Directive 016 acceptance gates, initial state

| Gate | Initial assessment |
| --- | --- |
| A Independent issue detection | PARTIAL: tested baseline observation/backlog in v9; real production defect discovery pending |
| B Autonomous implementation | PARTIAL: source-level Genesis fixture test verified; actual unknown production correction not demonstrated |
| C Browser-independent operation | SOURCE-IMPLEMENTED locally via Node timer; Windows Task Scheduler installer added but Windows acceptance pending |
| D Historical understanding | PARTIAL: reference/source inventory and missing-original detection, no full 001–015 corpus |
| E Messenger | SOURCE-IMPLEMENTED: persistent local commands/status/issue creation with original icon, not full Hermes reasoning chat |
| F Agent collaboration | PARTIAL: existing v9 role/tool receipts; genuine independent multi-expert peer work pending |
| G Consolidated release | PARTIAL: real candidate-only manifest aggregation, no integration, packaging, owner approval workflow or Windows acceptance |
| H Learning from mistakes | UNPROVEN: v9 fixture lessons exist, no matched held-out improvement demonstrated |
| I Restart recovery | PARTIAL: persistent Jarvis journal and v9 dispatch pause; hard Windows termination/restart pending |

**Do not mark Directive 016 complete until all nine acceptance gates have real evidence.**
