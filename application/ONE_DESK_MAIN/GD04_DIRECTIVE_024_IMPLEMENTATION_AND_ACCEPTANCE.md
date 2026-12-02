# ONE DESK — JARVIS GD04 / Master Directive 024
## Source-integrated development candidate — PARTIAL, not fully accepted

**Date:** 22 November 2026 (Sydney). **Source:** cumulative JARVIS GD03 GitHub-ready archive, SHA-256 `189cf5b205d3403ebd07786f91c8d63e254a26ebcd3d8749ada0ee0863bac6fa` (archive supplied from the Owner's ChatGPT file library). **Repository checked:** `jcsw25/ONE-DESK`, `main` SHA `2464a8628e21778ae506bbdba3b043ad9750e10f`. The historical checkpoint on GitHub was **not overwritten**. The GD04 branch exists in the local source-development Git repository; publishing it to GitHub is **BLOCKED** by a GitHub connector permission error HTTP 403 `Resource not accessible by integration`.

**Release verdict:** Implemented a working source-level integration of a persistent research-intake ledger, a read-only authentic-activity projection from the preexisting V830 agent runtime, an interactive 2D Living Research Room, original V70 meeting referrals with record verification, read-only committee packets, and an opt-in instrument-discovery adapter catalog. **This is not the full autonomous global research organization** described in Directive 024. In particular: no new broad-universe GPT/Hermes research tool, no verified fundamental data, no live multi-agent peer execution demonstrated, no 5+5 quantum ranking, no operational Windows/Hermes acceptance and no change to paper-trading permission.

### Architecture audit and Directive 023 reconciliation

`nexus/server.js` attaches the existing core once. `autonomousIntelligenceV830.js` owns research scheduling, potential paid Hermes completion receipts, bounded Owner mandates, durable source journals and tool execution, but still has a BTC/ETH/SOL/DOGE input allowlist. `hermesGatewayProbe.js` already exposes an opt-in, read-only authenticated gateway status probe. `committeeV70.js` and `investmentCommitteeV60.js` own existing meeting/committee records; `integrityOversightV022.js` owns deterministic Hale validation. Alpha qualification, Mode A and Mode B paper ledgers, risk controls, existing JARVIS/Genesis development and historical records are untouched. The new `researchRoomV024.js` consumes those records; it does **not** implement a competing scheduler, change a committee decision or call an execution endpoint.

The full text of proposed Directive 023 appears in the supplied historical review, but it was identified by the current repository's `docs/PROJECT_CONTEXT_FOR_AI.md` and `docs/project-history/README.md` as an **improvement proposal**, not implemented code or an approved operational permission. GD04 does not silently presume that proposal was completed.

### Delivered source functionality

| Feature | Actual implementation | Qualification |
|---|---|---|
| Unified research intake | `nexus/institution/researchRoomV024.js` stores Owner and original-meeting-referred topics, normalized duplicate fingerprints, unique case IDs, audit events and restart-recoverable case-to-V830 links. | **PASS, offline tests**. Accepts any industry as a research *case*, but not as executable research. |
| Existing autonomous discovery projection | Reads real V830 source jobs, including `EVENT_DETECTOR` origin, through its authoritative status/detail/events interfaces, with no competing scanner. | **PASS, adapter contract; live event needs verification**. |
| Agent activity and collaboration | Source tool results require matching `LOCAL_TOOL_COMPLETED` journal event; model contributions require matching V830 `COMPLETED` model call AND `MODEL_COMPLETED` event AND step receipt. Agent challenges are shown only when recorded with source references. | **PASS, fixture tests; authentic Hermes activity PENDING**. The existing V830 planner/step runtime is serial, not a new general asynchronous peer-message bus. |
| Living Research Room | `public/research-room-v024.html/.css/.js`, embedded into preserved unified `one-desk.html`, uses existing avatar assets, styled illustrated 2D desks, a clickable evidence inspector, room tabs, case status, three-source progress, no synthetic activity. Status is fail-closed: GREEN requires a recently persisted source model-dispatch intent *and* a gateway-reachability probe; gray otherwise. | **PASS static/backend contracts; Windows visual/live execution PENDING**. |
| Original meeting referrals | Meeting-ID verification through existing V70 `get`; `/api/v024/meeting-referrals` creates a durable case without invoking a meeting or changing V70 history. | **PASS fixture test; live meeting referral PENDING**. |
| Committee reporting | `/api/v024/cases/:id/committee-packet` assembles recorded evidence, challenges, synthesis, relevant deterministic Hale incidents, and a `NO_TRADE`/`tradeAuthorised:false` outcome. | **PASS read-only contract; true V60/V70 handoff BLOCKED**. `eligibleForCommitteeDecision` in a packet is a read-only preliminary flag, **not** an original committee approval. |
| Market instrument search | `globalMarketCatalogV024.js` supports opt-in Twelve Data/Massive keyword/ticker search from approved environment variables, normalization by provider/exchange/symbol/currency, caching and a simple query budget. It declares all quote/fundamental/tradable coverage **NOT_VERIFIED**. | **PASS on provider-response fixtures; real provider coverage/licensing BLOCKED** until credentials, terms and live tests. |
| Research oversight | No new Hale model identity. Existing deterministic V022 gate and incident records remain authoritative; a packet projects incident status if related to the V830 source job. | **PASS no bypass; external validation PENDING**. |
| Startup and cost safety | Original V900 starter still enables its already existing `LUNA_HERMES_PROBE=1` and requires explicit model mandates. New GD04 pages do not trigger model calls, paper orders, or broker operations. | **PASS source review; Windows startup PENDING**. |

### Actual offline test results

Environment: Linux, Node.js `v22.16.0`, source files and local development Git checkpoint. No live Hermes gateway, authenticated research provider, Windows device, real data subscription, or financial order execution was available. Test-fake provider and V830 source records are explicitly **fixtures**, not proof of real agent activity.

- **GD04 tests:** **14/14 PASS**, `node --test nexus/tests/gd04V024.test.js` from app root (command run in `nexus`: `node --test tests/gd04V024.test.js`). Covers case persistence, duplicate intake, safe source-link recovery, unreceipted content rejection, source-linked challenges, provider response parsing/rate limits, meeting validation, UI wiring and no-trade intent.
- **GD03 focused regression:** **21/21 PASS**, `node --test tests/gd03V022.test.js`.
- **Full historical + new Node suite:** **1,153 PASS / 1,159 TOTAL**, **5 FAIL**, **1 SKIPPED**; final log `GD04_DIRECTIVE_024_FULL_NODE_TEST_RESULTS.txt`. The **five inherited failures** are `liveDesktopReadiness.test.js`, `messaging.test.js`, `researchHandoffsViewer.v14.test.js`, `step5ServerPatch.v14.test.js`, and `step6bInstaller.v14.test.js`. They were already reported in the pre-GD04 source baseline (GD03 report). No new failing tests in final run. The Docker-only test remains skipped outside its intended container setup.
- **Dependencies / live app:** `npm ci --offline` **BLOCKED** because `ws@8.23.0` was not cached; `express` and `ws` could not be installed in this environment. No complete server startup or live GUI network integration was claimed.
- **GitHub:** branch publication **BLOCKED**; local GD04 branch only, no main merge.

### Mandatory Directive 024 acceptance register

| # | Scenario | Verdict | Evidence / limitation |
|---|---|---|---|
| 1 | Quantum industry without tickers, evidenced two 5-company rankings | **BLOCKED** | Research intake works; V830 general-company tools, fundamentals, and authenticated licensed provider coverage not available. |
| 2 | Authorized autonomous research discovery | **PENDING LIVE** | Existing V830 event-proposal origin can be discovered and linked; real triggered source/agent cycle not executed here. |
| 3 | Three independently executing agents exchange evidence | **PENDING LIVE** | Existing V830 runs independent model roles and challenges; runtime proof and direct persistent case messages not yet demonstrated. |
| 4 | Targeted challenge followed by source-backed revision | **PENDING LIVE** | Challenge projection is real-source based; no revision acceptance scenario was run with Hermes. |
| 5 | Living Research Room truthfully reflects real executions | **PASS OFFLINE / PENDING LIVE** | UI/build and source-execution projection tested; no Owner Windows+Hermes acceptance. |
| 6 | Verified global market catalog outside four hard-coded markets | **BLOCKED LIVE** | Adapter contract tests pass; no provider plan/key/licence or audited instrument count. Original four-market input control intentionally retained. |
| 7 | Hourly meeting creates an independently advancing research case | **PASS REFERRAL / PENDING EXECUTION** | Existing meeting reference verified; no extra autonomous broad-topic runtime. |
| 8 | Complete investment committee handoff | **BLOCKED** | Read-only research packet only; cannot confer an approval or bypass V60/V70. |
| 9 | Hale rejects invalid/stale financial evidence | **PASS INHERITED OFFLINE / PENDING LIVE** | Existing GD03 deterministic guard tests pass; no new source adapters admitted as validated quotes. |
| 10 | Safe interruption/recovery | **PASS CASE JOURNAL OFFLINE / PENDING LIVE** | GD04 dedupe and source-link recovery tested; no Windows Hermes interruption or exactly-once downstream finance acceptance. |
| 11 | Independent vs. collaborative outcome evaluation | **PENDING** | No frozen comparable live cohort/forecast accuracy/cost comparison; `null` scores. |
| 12 | Full regression and safety | **FAIL / INHERITED** | 5 original failures remain; 1 platform-specific skip; no suppression. New 14 tests pass. |

**Measurement policy:** Blank or `null` means not measured, never 0% or 100%. Merely recording events or having specialist personas is not a research-performance improvement. A user's source-input question and a mock-returned provider record cannot count as proven complete market research.

### GD03 vs GD04: what demonstrably changed

| Dimension | GD03 source baseline | GD04 new source candidate |
|---|---|---|
| Room | Research view and Hourly Meeting Room; no dedicated live office | Clickable, dark-teal illustrated desks and multi-case panel with backend source-gated status. |
| Case intake | V830 single-instrument proposals; historical committee workflows | Separate durable intake for any industry topic, source-case linking, original meeting reference verification and idempotent recovery. |
| Agent traceability | Real V830 journal and source receipts exist | Surface authentic completion receipts, tool evidence, challenge text and peer specialist names per case, with dual receipt/event validation. |
| Market discovery | Hardcoded four-symbol research scope | Optional provider-backed instrument *discovery* outside four symbols; broader analysis/trading remains BLOCKED. |
| Oversight | Hale deterministic V022 and no automatic paper authorisation | Exposes related incidents in read-only committee packet; **no** additional verified Hale intelligence. |
| Autonomy/learning | Bounded research with intended source-evaluation pipeline | No validated increase in autonomy or investment skill. No false performance score. |

### Next engineering priorities

1. **Genuine general-market research toolchain:** verify provider subscriptions, legal use, historical datasets, fundamentals, coverage table, industry-to-company mapping and correct source freshness. Add only approved company/equity/ETF tools to bounded V830; test actual quantum industry classification and value calculations before ranking.
2. **Durable directed peer messaging and research revision workflow:** design actual persisted inbox/outbox, dispatch/receipt-idempotency under the existing V830 call budget, cross-agent claims/challenges, and independent-evaluator baseline; preserve no-cost cold-start semantics.
3. **Complete integration and external acceptance:** implement actual V70/V60 committee review using original authorization primitives, Hale review of imported sources, Windows Hermes start/restart and cost receipts; repair inherited test failures; publish GD04 development branch only once GitHub permissions allow, then obtain Owner approval before merging.

### Security, installation and rollback

See `GD04_WINDOWS_START_HERE.md`. Extract the complete cumulative application into a **new** Windows folder; never overwrite a running GD02/GD03 system or existing private ledgers. `START_JARVIS_GD04.bat` delegates to the original pinned V900 launcher; existing explicit research/model costs still apply. Do not insert API keys into any web form, project JSON file or Git repository. `TWELVE_DATA_API_KEY` and `MASSIVE_API_KEY` are optional Windows environment variables used only for local on-demand discovery. A no-credential build reports **BLOCKED** instead of displaying fabricated coverage. Real-money trading is OFF. No automatic production merge. Roll back by stopping GD04 and launching the untouched GD03 directory, without copying newer mutable history back into old versions.
