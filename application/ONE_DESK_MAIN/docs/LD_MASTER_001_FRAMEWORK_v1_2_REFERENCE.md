# LUNA DESK — MASTER FRAMEWORK v1.2
## Hermes Integration • Autonomous Investment Research • Strategy Laboratory • Future Trading Desk

**Document ID:** LD-MASTER-001
**Current revision:** v1.2; OpenAI GPT-first Hermes integration decision; supersedes v1.1  
**Owner approval:** Hermes integration and OpenAI GPT-as-brain direction explicitly approved 16 November 2026  
**Framework status:** **AUTHORITATIVE MASTER ROADMAP / INTEGRATION FREEZE — GPT-FIRST HERMES**  
**Baseline:** `LunaDesk_LIVE_Increment7_MeetingRoom.zip` (cumulative source; not yet accepted on the Owner's Windows PC)  
**Document date:** 16 November 2026  
**Revision reason:** Owner selects OpenAI GPT as the reasoning brain and Hermes as the agentic runtime; makes OpenAI Responses/tool-call compatibility a blocking pilot gate.  
**Supersedes:** v1.1 and v1.0 of this framework for active implementation; the earlier revisions remain archived as historical references. **Does not erase:** Original Solar Trader Master Spec, Stages 0–10, Stage 4.5, signed audit history, or previous approved requirements.

> **Binding instruction:** Stop feature development on the existing custom agent runtime, cosmetic/UI changes, advanced independent agent routines, or live trading until the Hermes integration feasibility and minimum viable research pilot have passed their acceptance gates. Permitted work during the freeze: inventory/backup, security and data protection, Hermes setup, adapter/interface code, test harnesses, documentation, regression fixes needed for the integration, and necessary risk-control fixes. Do not silently migrate, replace models, erase existing data, or enable trading.

---

## Executive decision

**Preserve Luna Desk as the investment organization, Mission Control, task/evidence system, Owner permission authority and system of record. Integrate Hermes as the candidate autonomous research runtime, running explicitly approved OpenAI GPT models as the reasoning engine. Qualify real Responses API tool use before the first integrated agent is promoted. Build the quantitative Strategy Laboratory as an independent, reproducible service. Keep broker execution and deterministic risk checks separate from every LLM and outside the present build scope.**

The Hermes decision is **conditional**, not a conclusion that Hermes is already integrated or more intelligent: one representative Hermes worker must outperform, or offer clearly better capability/reliability at an acceptable cost than, a comparable current Luna Desk worker on a pre-registered evidence-based research task. A failed pilot triggers redesign or retention of our own runtime, not automatic migration.

### North-star outcome

An Owner can assign—or an authorized scheduler can initiate—a legitimate research question. A specialist autonomously creates an investigation plan, uses permitted tools, retrieves verifiable sources, performs reproducible calculations, records results, requests peer criticism, resolves questions or flags blockers, and publishes a sourced research artifact to Luna Desk without claiming activity that did not happen. Later, a **separate** strategy-development team can turn supported hypotheses into reproducible backtests and paper-trading strategies. **No real-money trade execution is authorized by this master framework.**

### Non-negotiable truths

- **Agenticity is not consciousness or independent model weights.** Profiles are durable identities with instructions, tools, memory, permissions and assigned workloads; they can use the same underlying model.
- Memory, skill updates and retrieved documents are **not continuous model-weight training**. Fine-tuning/retraining is a future explicit experiment with separate evaluation and Owner consent.
- Conversations and forum messages must reflect actual model output; no simulated meetings or fabricated work logs.
- Every live-data status shows source, UTC fetch time, freshness, and failure/degraded states. Never label synthetic quotes as live.
- The Owner approves access to paid services, sensitive data, new permissions, installation, external communication, and later trading deployment. Prompts alone never supersede code-level permission checks.
- Research staff never have unrestricted access to broker keys, governance signing keys, Officer Hale's private records, or the Owner's sensitive files.

---

## 0B. Amendment v1.2 — GPT is the mandated intelligence engine; Hermes is the agent runtime

**Owner decision, 16 November 2026 (binding, newer than v1.2):** All Luna Desk research, Chairman, executive, specialist and eventual Strategy Laboratory Hermes workers will use **OpenAI GPT-family models for their substantive model inference**. Hermes supplies agentic planning, tools, memory, skills and runtime execution. Luna Desk remains the authoritative organization, task system, evidence ledger, governance boundary and Mission Control. The deterministic risk/backtest/ledger/health components are **not** LLMs. **No silent substitution of Ollama, Claude, Qwen or other non-GPT models** for active research is permitted. Existing Ollama paths can remain installed for regression diagnostics and migration rollback, but are not an approved production reasoning provider after this decision. Any future provider change requires a versioned Owner-approved amendment.

### Exact model/provider policy

| Role class | Starting GPT model proposal | Qualifications / limits |
|---|---|---|
| First `luna-pilot`; substantive research; Elon CEO / Dalio CIO | **`gpt-6.1-sol`** (OpenAI API direct) | Official OpenAI catalog identifies it as strong complex reasoning at lower cost than Astra. Must confirm the Owner's API project has model access **and that Hermes actually completes tool calls with this model**. |
| Dimon independent Chairman; exceptional difficult macro/portfolio review | `gpt-6.1-sol` by default; consider **`gpt-6-astra`** for Owner-approved escalations | Expensive escalations require explicit budget approval and usefulness evidence. Chairman keeps non-executive read-only authority regardless of model strength. |
| High-volume bounded agenda formatting, triage, light alerts | An evaluated lower-cost **GPT** candidate (`gpt-6.1-terra` or `gpt-6-luna`) | May only execute these tasks after accuracy/role-policy tests. Do not quietly route substantive decisions to a weaker model. |
| Quinn-type quantitative research and future Strategy Laboratory | `gpt-6.1-sol` candidate, with deterministic Python/R backtest computations | Model writes hypotheses/code; independently reproducible tests compute statistics. No LLM narrates invented fills, returns or P&L. |
| Hale oversight | A separately configured **GPT** model, after separate Windows identity/security is verified | A separate Hermes profile does not provide OS isolation. No shared research service credentials, profile memory, tool or log access. Hale sends communications only to Owner, except explicitly Owner-created private room. |
| Warden and governance review | Approved GPT *for advisory interpretation only* | Signed evidence/permissions/rulings and sanctions remain enforced outside the model. |

**Initial pilot selection is a candidate, not a certified operating configuration.** The OpenAI public model catalog presently lists `gpt-6.1-sol`, `gpt-6-astra`, `gpt-6.1-terra` and `gpt-6-luna`. Check the actual model IDs, availability, rates and account entitlements at installation. All research workers must report `actual_provider`, `actual_model`, `model_request_id`, `tool_trace_ids`, `token_usage` and cost (or `unavailable`), not merely a persona label.

### OpenAI billing/authentication decision

1. Use the **direct OpenAI API provider** (`openai-api`) with an Owner-created API key stored in the supported Hermes secret store. **Do not paste secrets into prompts, Git, ZIP, screenshots, this chat or the Luna Desk browser bundle.** In the Hermes `hermes model` wizard, choose **OpenAI API (direct)**, not OpenAI Codex / ChatGPT subscription login, for this first pilot.
2. **ChatGPT Plus is not an API spending allowance.** The Owner creates/controls an OpenAI Platform project, enables API billing only with informed consent, and sets alerts/limits as available in Platform plus independent local usage caps. A suggested trial spending ceiling is **US$5–10 total** until the Owner chooses an amount; this is a **proposal, not a cap configured by this document**. Disable unattended scheduling/concurrent agents at first.
3. Preserve privacy: sending research queries, document excerpts and tools' retrieved text to GPT via API transmits that content to the provider. Limit input to approved non-secret evidence, review provider data controls, and never ship personal Owner files or private Hale material to normal research profiles.
4. Don't depend on exhausted Codex/ChatGPT usage credits for 24/7 autonomous research. Hermes documents a separate Codex OAuth route, but its quota/eligibility are different and the precise consumption semantics are not fully specified in the current documentation.

### Mandatory compatibility gate: *real* GPT tool use, not merely GPT chat

The newest GPT-6.1 Sol documentation explicitly states **tool calling requires the OpenAI Responses API**. Hermes has an inbound `/v1/responses` endpoint for *clients* but **that alone is not proof** the Hermes **upstream** `openai-api` transport sends GPT-6.1 calls using the required Responses API. These are different network legs. Before integration, record the installed Hermes version, actual request/provider transport, GPT model ID, response ID, and a real tool request/response observed in Hermes. Tests must prove: (a) ten-turn coherent finance conversation, (b) actual allowed sandbox calculation, (c) real read-only source retrieval with citations, (d) a persisted artifact and resumption, (e) a clear denial for forbidden action, (f) precise failure on API outage. No fake test outputs.

**If direct Hermes + GPT-6.1 works for text but fails tools:** do not downgrade silently or label the agent operational. Stop at **BLOCKED: GPT Responses compatibility**. Evaluate an official Hermes update or build a narrow audited Responses-compatible provider adapter; alternatively test another **GPT** model with supported Hermes tool transport, with documented Owner approval. Preserve the same rubric, no non-GPT fallback. This compatibility test is **H1C and BLOCKING** before H2 integration.

### Architecture after this decision

```text
Owner
  └── Luna Desk Node/Express (Mission Control, hierarchy, signed ledgers, approvals, data)
       └── Hermes adapter (authenticated, bounded localhost transport, role routing)
            └── Hermes named profiles (memory, planning, approved research tools)
                 └── OpenAI GPT API (reasoning via approved model + compatible tool protocol)
       └── Quant Strategy Laboratory (deterministic versioned data/code/backtests)
       └── Warden governance (evidence-based review, Owner due process)
Owner ── separately isolated Hale service ── separately configured Hermes + GPT advisory reasoning
No live broker execution. No LLM access to risk-engine override, signing keys or private Officer logs.
```

**Integration promotion rule:** `H0 backup → H1A native Hermes install → H1B OpenAI API setup/budget → H1C GPT Responses/tool compatibility → H2 single GPT-powered profile integrated with Luna Desk → H3 evidence-based test comparison → H4 role rollout → H5 Strategy Lab design → H6 paper-trading lab`. Do not release unrelated feature-development freeze before an accepted H2/H3 pilot and Owner go/no-go.

### Owner's exact first actions

1. Archive current `LunaDesk_LIVE_Increment7_MeetingRoom.zip` and original private data; do not overwrite your real Windows installation.
2. Open `https://platform.openai.com/`, sign in, create an API project/key and set a small pilot budget/alerts. **Do not share the API key.** API billing is separate from Plus.
3. Install Hermes from `https://hermes-agent.nousresearch.com/docs/getting-started/installation` on Windows. Verify `hermes --version` / `hermes doctor`.
4. Run `hermes model`, select **OpenAI API (direct)**, authenticate locally and select `gpt-6.1-sol` *only if available*. Check an actual reply and provider ID.
5. Create **one** `luna-pilot` research profile, apply `HERMES_AGENT_ONBOARDING_BRIEF.md`, run `FIRST_HERMES_GPT_PILOT.md`. No host shell access to Luna Desk/private data, no broker, no cron or unattended spend.
6. Report **only redacted** version, model name, `doctor` status, whether chat and a permitted tool call worked and any error text. We then implement the tested Hermes↔Luna Desk adapter; it is **not installed by these documents**.

**Evidence sources:** Hermes official [Windows guide](https://hermes-agent.nousresearch.com/docs/user-guide/windows-native), [providers](https://hermes-agent.nousresearch.com/docs/integrations/providers), [profiles](https://hermes-agent.nousresearch.com/docs/user-guide/profiles), and [API Server](https://hermes-agent.nousresearch.com/docs/user-guide/features/api-server); OpenAI [models](https://developers.openai.com/api/docs/models), [GPT-6.1 Sol model](https://developers.openai.com/api/docs/models/gpt-6.1-sol), [API platform](https://platform.openai.com/) and [pricing](https://platform.openai.com/pricing/). Verify actual installed versions and published API compatibility before running the tests.

---

## 0A. Amendment v1.1 — Strong model intelligence is a blocking requirement

### Fundamental distinction: builder, runtime, framework, brain

- **ChatGPT:** assists the Owner in writing/reviewing Luna Desk code. This does **not** make the GPT model the brain of the running Luna Desk application.
- **Luna Desk:** the proprietary Node-based investment organization, authoritative source of tasks and verified outputs, UX, ownership and governance.
- **Hermes Agent:** a **candidate** tool-using autonomous execution framework, with profiles, sessions, skills, memory and approved tools. Hermes is **not** a guaranteed improvement in reasoning quality by itself.
- **Ollama:** a local model serving system. It can host various open-weight models; it is not ChatGPT. For authoritative Luna Desk research, the newer v1.2 decision requires GPT via the OpenAI API; Ollama remains a diagnostic-only/rollback path unless Owner amends the plan.
- **AI model:** the actual reasoning engine. An agent's competence depends heavily on model/tool quality, context handling, data, orchestration and evaluation. Profile names and character biographies do not confer intelligence.

**New requirement M1 (BLOCKING):** The Hermes research pilot must use a model demonstrated to be reasonably capable at multi-step reasoning, reliable tool calling, code/statistical analysis and evidence-based writing. A working chat response is **not** sufficient. `llama3.2:3b` is a **legacy diagnostic baseline** only until proven otherwise. No model earns the label `production_research_approved` from its marketing name or parameter count alone.

**New requirement M2 (MODEL ROUTING):** Each role has a model policy rather than a hard-coded model identity. Keep `model/provider/region/context_limit/cost_policy/evaluation_version` visible in Mission Control; maintain explicit scope of which models are authorized for which jobs. Do not automatically substitute a cheaper, weaker model for fact-critical analysis and present equivalent quality; show degraded or require approval.

**New requirement M3 (TOOLS + CONTEXT):** A selected model must support Hermes' *installed* version, necessary tool-use format and context. Current Hermes quickstart documents a **minimum 64K-token context window**, including sufficient local model context configuration, but verify the requirement against the release on the Owner's PC. Context length alone is not evidence of analytical quality or 64K useful attention. Test long-task accuracy, mid-task tool results, evidence citation and repeated-call behavior.

**New requirement M4 (BUDGETS):** All cloud/API use is opt-in and subject to hard caps: max tokens, cost per run, daily/weekly budgets, concurrent workers, tool-call limits and alert thresholds. Record *measured* provider bills/token usage where exposed; otherwise display `unknown`, never an invented number. Never silently sign the Owner up for a subscription. **ChatGPT Plus and OpenAI API billing are distinct**; Hermes also documents a separate ChatGPT/Codex OAuth provider path with its own eligibility/limits, which is not an unrestricted financial research API and must be evaluated separately.

**New requirement M5 (EVAL BEFORE SCALE):** Fix a benchmark set BEFORE choosing winners. Use identical tasks, source access, tool permissions, prompts and timestamps where feasible, including:

1. Natural 10-turn finance conversation with corrections and uncertainty;
2. Primary-source company research with precise quote/figure checks;
3. Reproducible Python/statistical analysis plus a deliberately misleading input;
4. Multi-step autonomous plan → tool calls → saved artifact → follow-up;
5. One adversarial false premise, prompt injection and unavailable data test;
6. Runtime stability, 64K-context readiness where required, speed and **actual billed cost**;
7. Restart/resume with memory that can be linked to real record IDs, not imaginary recollections.

Evaluate factual accuracy and groundedness, reliable tool completion, error handling, actual artifact validity, cost, time, and reproducibility with a human-audited rubric. No score from the model judging itself counts as independent validation. Record failed tests and support rollback. A higher score in chat style alone does not qualify a model for quant strategies.

### Provisional routing policy (benchmarks may change it)

| Work class | Initial model policy | Primary failure mode to guard |
|---|---|---|
| Chairman Dimon; CEO Elon; CIO Dalio; complex independent reviews | Strong cloud reasoning-capable **candidate** for the pilot; maintain a second evaluated option | Persuasive unsupported arguments and unobserved tools |
| Quinn/quant coding; Vera/Inez evidence verification; future Strategy Lab | Strong tool/coding/reasoning model; independently rerun all calculations with deterministic code | Hallucinated analyses, fabricated citations, look-ahead and code errors |
| Specialist substantive investment research | Evaluated OpenAI GPT model only, chosen by task difficulty and supported tool transport | Confident but shallow output; source mixing |
| Bobby agenda routing; Ada task status; Nia formatting/alerts | Faster economical model **only** if it passes precise instruction, retrieval and citation tests | Off-topic summaries, status fabrication |
| Hale oversight | Own independently configured and isolated model runtime; not a shared research profile | Conflicts of interest, privacy breach, false allegations |
| Heartbeats, risk checks, ledger verification, financial calculations | **Deterministic software, not an LLM** | Model invents operational status or arithmetic |

The above is a *selection policy*, not a claim of per-role model installation. One capable provider can serve many isolated Hermes profiles; dedicated models or paid sixteen-way parallel inference are not required. Use a fallback only after explicit quality and authorization checks; display when a fallback occurs.

### Revised first gate and explicit order

**H0 remains freeze, backup and inventory. H1 is expanded into H1A (install Hermes), H1B (OpenAI GPT billing/model readiness), and H1C (Responses/tool compatibility), all mandatory under v1.2.** Only after both may we start **H2 one-profile `luna-pilot`**, then H3 comparison, H4 measured rollout. No sixteen-profile deployment and no Strategy Lab execution until the pilot has live evidence. The immediate first pilot is a research-only Quinn-style **original fictional role**, not a copy of a real person; all sixteen role cards remain authoritative after review.

**Current truth:** The Owner has not confirmed a Hermes install, selected an API provider, disclosed PC GPU/RAM constraints or demonstrated an actual Hermes tool call on the Windows PC. Neither an integration adapter nor any of these models is certified as running there. Installation/credentials must be Owner-controlled; code integration and documentation can be prepared here.

---

## 1. What exists today — source-based inventory and evidence quality

Current source inspected from the **Increment 7** cumulative project, not an imagined clean slate:

| Area | Actual existing source | Current status / limitation |
|---|---|---|
| Windows app and UI | `START_LUNA_DESK.bat`; `nexus/server.js`; `nexus/public/mission-control.*`, `desk.*`, `forum.*` | Node/Express on localhost:3020; live-data mode default in Increment 7; real Windows acceptance still outstanding. |
| Fourteen internal roster identities | `nexus/boardProfiles.js` | Bobby, Maya, Dex, Sana, Quinn, Leo, Rhea, Vera, Omar, Ada, Inez, Nia, Elon, Dalio. Profiles contain *fictional* biography/style metadata; not 14 independently fine-tuned models. |
| Executive hierarchy | `nexus/leadershipCouncil.js`; `nexus/chairmanContribution.js` | Owner > Dimon (non-executive Chairman) > Elon (CEO) / Dalio (CIO) > 12 others; Dimon limited model-backed remarks; autonomous management not certified. |
| Independent oversight | `nexus/officerHale.js`, `officerCore.js`, `officerIsolation.js`; governance/Warden code | Hale separate advisory service and hardening prototype; independent Windows-account ACLs and full audit accuracy not certified. Hale does not participate in regular agent group chat. |
| Local Ollama conversational path | `nexus/privateChat.js`, `governedModel.js`, `ollamaHealth.js`; `nexus/modelConfig.json` | Default model setting `llama3.2:3b`; actual model may be overridden by Windows configuration. Real multi-turn inference on Owner's PC not certified. |
| Research/evidence/memory | `nexus/privateResearch.js`; `nexus/collaboration/researchMemory.js`; evidence, ledger, tasks and knowledge modules | Local persistence exists, but semantic memory, agent planning, robust workbench and autonomous tool execution are incomplete. |
| Mission Control operational indicators | `agentActivityLedger.js`, `agentPresence.js`, runtime-readiness endpoint, office + dashboard polling | Green/grey/orange/red lights represent instrumented actual execution, idle, blocked and error events. Live Windows accuracy remains an acceptance test. |
| Meetings and personality | `meetingExperience.js`, `meetings.js`, new meeting room UI and transcript playback | Agenda-linked transcript, selective speakers, Bobby moderation cues, Dimon seat; model conversation quality unproven on Windows. |
| External prices/news | quote and pipeline modules | Public feed access may be intermittent; no synthetic fallback in LIVE mode. A stale/unavailable feed must be visible. |
| Tests | `MEETING_INCREMENT7.md`, `CURRENT_STATUS.md`, `CODEX_HANDOFF.md` | 228 offline Node tests in source, plus responsive mock UI checks. These **do not demonstrate live autonomous research, profit, real trading or Windows security**. |

**Preservation:** Keep the approved dark UI, agent names/IDs, forum histories, task and evidence IDs, Owner approvals, signed ledger and current data model. The Node `nexus` directory name is internal and need not change. Use a **new extracted copy** for the integration branch; never overwrite an active Windows checkout.

---

## 2. Target architecture and ownership of truth

```text
OWNER (sole final authority)
   |
   +-- LUNA DESK (Node.js application on localhost:3020)
   |     |-- Mission Control / Agent Desk / Council / Request Page / Owner Inbox
   |     |-- Task orchestrator, schedules, permissions, budgets and task leases
   |     |-- Primary evidence store, signed event ledger, provenance and KPIs
   |     |-- Model/runtime router: Ollama OR approved Hermes worker
   |     |-- Hermes integration adapter: authentication, typed API, audit import
   |     |-- Quant Strategy Laboratory and paper-portfolio database (future)
   |     +-- Deterministic Risk & Execution Engine (FUTURE, DISCONNECTED)
   |
   +-- HERMES RESEARCH WORKERS (distinct profiles / isolated workspaces)
   |     |-- per-role persona + task context + approved skills
   |     |-- model + retrieval + Python/terminal sandbox + permitted data tools
   |     |-- individual operational memory + controlled shared research access
   |     +-- returned evidence, tool traces, artifacts, costs and task status
   |
   +-- INDEPENDENT HALE (separate identity/service and protected logs)
         |-- read-only inspection of actual events, chats and tool execution
         +-- private Owner-only reports and optional authorized joint chat
```

**Luna Desk owns authoritative task state, case IDs, Owner decisions, permissions, evidence IDs, financial data freshness, signed audit and agent-status lights.** Hermes cannot mark its own work `verified` or edit governance records; it submits claims and artifacts for validation. Hermes can have local operational memory; verified research findings enter the central Luna Desk library only through a controlled ingestion route. A Hermes memory entry is not automatically a certified fact.

### Core integration contract (proposed; must be tested against installed Hermes version)

```json
{
  "task_id": "immutable-UUID",
  "agent_id": "Maya",
  "role_version": "LD-ROLE-001",
  "case_id": "optional-case-UUID",
  "objective": "Find sourced evidence for a specified hypothesis",
  "agenda_question": "single controlling question",
  "constraints": {"research_only": true, "max_tool_calls": 20, "max_runtime_seconds": 900},
  "allowed_tools": ["approved_web_search", "filings_read", "sandbox_python"],
  "required_output": ["summary", "claims", "source_refs", "limitations", "artifacts", "next_actions"],
  "owner_request_allowed": true
}
```

Response/result must include task ID, Hermes worker/profile ID and version, actual start/end times, model identity, outcome (`completed`, `blocked`, `failed`, `cancelled`), source URL/quote/timestamp, reproducible artifact hash and storage path, costs/token usage *if measured*, next steps, unresolved assumptions and a typed error if any. Tool traces should be captured from Hermes' official API/records; unobservable actions must explicitly say **UNVERIFIED TOOL TRACE**. Duplicate messages/task completions must be idempotent. Timeouts and worker crashes must never falsely turn green to grey with a success claim.

**Boundary detail:** Hermes documents an OpenAI-compatible HTTP API at `127.0.0.1:8642/v1`. Its `/v1/chat/completions` accepts messages but is stateless per request, while `/v1/responses` supports server-side conversation history via `previous_response_id`. Hermes also documents streamed tool-progress events. The adapter needs to verify *per-profile selection, session separation and visibility of real tool traces on the installed release* rather than assuming `model:"hermes-agent"` routes to sixteen distinct profiles. Never send Hermes credentials to a browser; the Node backend is the only API client.

### Future strategy laboratory contract (planned; not yet built)

- **Research proposal:** economic rationale, market, instrument, signal, horizon, target regime, null hypothesis, data requirements, exclusion rules.
- **Experiment record:** immutable `experiment_id`, dataset manifest/checksums, UTC time windows, adjusted/unadjusted policy, universe definition, code/commit SHA, costs and parameters, random seeds, run environment, reviewer and outcome.
- **Backtest engine:** versioned Python library; event-driven simulation with realistic order queue assumptions where relevant; no overlapping lookahead; survivorship/corporate actions; historical delistings; crypto funding and borrow; real fees, slippage, liquidity and latency.
- **Validation:** in-sample development, embargoed/holdout or nested walk-forward tests, sensitivity and stress analysis, benchmark/comparison, multiple-testing controls, negative-result archive.
- **Paper trading:** deterministic orders generated from published strategy code against timestamped incoming data; realistic fills and exchange errors; independent risk checks; measured performance, not agent narrated P&L.
- **Production gate (future decision only):** documented legal/regulatory and broker terms review, separate Owner authorization, hard exposure/drawdown/position limits, kill switch, credentials segregated from agents, change control, audit and rollback. No live execution code, API keys or leveraged brokerage integration authorized by this document.

---

## 3. Governance, hierarchy and agents — preserve exactly

```
Owner
  └── Dimon — Independent Non-Executive Chairman (review, feedback, challenge; no execution)
        ├── Elon — CEO (research operations and prioritization)
        └── Dalio — CIO (investment research standards and portfolio/macro lens)
              └── 12 specialists (including Bobby, who facilitates meetings)

Hale — independent Officer, not in the managerial hierarchy.
Warden — separate governed review mechanism, not a research persona.
```

There are **14 research-organization identities**, plus **Dimon** and **Hale**, making **16 named roles** in this version. Bobby is among the twelve non-executive specialists, not an extra seventeenth agent. Neither celebrity-inspired persona is the real public figure: agents are fictional research characters with publicly inspired reasoning styles, not impersonations or private-biographical claims.

**Communication rules:** Specialists can collaborate through approved Luna Desk channels. Elon/Dalio assign priorities; Dimon may inspect progress and initiate evidence-backed check-ins, but does not override conclusions, edit evidence or punish. Bobby openly moderates agenda, speaker turns and outcomes. **Hale communicates only with Owner**, except an Owner-created, expressly authorized private room that includes named invited participants. Hale audits signed recorded activity independently, without injecting messages into meetings. His credentials and schedules must not be reachable by Hermes research profiles; using Hermes as his reasoning model is acceptable only if deployment is securely isolated and independently verified.

---

## 4. Agent briefs: identities, capabilities, settings, tools and outcomes

All profiles share quant/investment fluency, epistemic honesty, ability to state uncertainty, transparent tool use, and a preference for original, testable ideas over familiar tickers. These are distinct **work specialties and methods**, not assumed differences in innate intelligence.

| Agent | Specialization and character | Primary tasks and tools | Observable successful output |
|---|---|---|---|
| **Dimon — Chairman** | Long-horizon organizational stewardship, risk culture, rigorous questioning; calm, direct, independent; inspired by public bank-leadership themes | Read-only task overviews, meetings, evidence summaries, resource/bottleneck dashboards; may initiate check-in requests | Private Owner brief on team effectiveness, blockers, strategic priorities; accurate sourced questions. No control of tasks or trading. |
| **Elon — CEO** | First principles, emerging technology, manufacturing bottlenecks and commercial feasibility; energetic, demanding of tests | Task portfolio, technical filings, industry maps, research priorities; permitted delegation | Measurable research agenda, accountable task owners, documented priorities and executed handoffs. |
| **Dalio — CIO** | Global macro, debt/liquidity cycles, diversification, second-order effects; probabilistic, constructive challenger | Economic series, rates, FX, commodity data, scenarios, investment case review | Coherent risk-balanced views, explicit horizon, dissent and invalidation conditions. |
| **Bobby** | Open meeting chair/facilitator; patient, direct, knows when to intervene | Agenda, actual transcript, speaker relevance and outcomes | Agenda and model dialogue stay synchronized; participants respond to prior arguments; decisions/actions recorded. |
| **Maya** | Technical structure, momentum and signal discipline; precise | Historical OHLCV, indicators, regime comparisons, Python | Reproducible signal charts; no future-data leakage. |
| **Dex** | Liquidity, microstructure and execution cost; pragmatic | Order book/trades, spreads, volume, slippage models | Liquidity feasibility assessment and execution-cost warnings. |
| **Sana** | Macro/news attribution, policy and geopolitical transmission; cautious | Trusted news, official releases, macro calendar | Claims timestamped; hypotheses distinguished from confirmed news. |
| **Quinn** | Statistics, robustness, probability and multiple testing; skeptical | Python/statistical tests, datasets, experiment logs | Reproducible uncertainty estimates, falsification attempts and backtest reviews. |
| **Leo** | Fundamental bull case, upside catalysts, moats; optimistic but falsifiable | Filings, business economics, unit economics, peer datasets | Sourced upside thesis with explicit failure conditions. |
| **Rhea** | Downside thesis, adversarial risk, tail scenarios; principled skeptic | Balance sheets, stress scenarios, dilution, credit data | Strongest bear case; explicit loss pathways. |
| **Vera** | Evidence review, causal inference, source quality; patient examiner | Citation verification, conflicting sources, primary documents | Distinguish quote existence from actual support; record unverified claims. |
| **Omar** | Portfolio and position risk, concentration, liquidity; disciplined | Exposure aggregation, stress tests, volatility and funding | Risk scenarios and constraints without approving live execution. |
| **Ada** | Cross-team workflow and progress clarity; organized, direct | Task states, blockers, work queues, requests and decisions | Actual task completion/blocked evidence; no phantom accomplishments. |
| **Inez** | Independent audit and historical consistency; persistent | Signed ledger lookup, prior hypotheses, evidence history | Reconcile changes in assumptions; flag inconsistencies as queries, not automatic misconduct. |
| **Nia** | Timely alerts, event detection and source confirmation; alert but not impulsive | News/market events, anomaly detectors, timestamp comparisons | Nonduplicative verified alerts with relevance and source provenance. |
| **Hale — independent** | Quiet integrity auditor; protects evidence and Owner visibility, without social affiliation to staff | Read-only signed logs, task/tool traces, source-check samples, randomized audits | Signed Owner-only finding packet with evidence and uncertainty; no chat participation or unilateral conviction. |

**Shared persona rule:** Light humor, personality and organic collaboration are encouraged. No invented past conversations, friendships, work performed, personal views of actual public figures, or facts. Tone must never override evidence. Private memories remain limited by permissions.

### Recommended per-profile settings (start as hypotheses, then benchmark)

- Model: **tool-capable, reasoning-competent model**, selected through comparative live tests, not pinned by personality name. `llama3.2:3b` remains **diagnostic-only** unless it passes the formal M1–M5 benchmark; for the Hermes pilot select a stronger model candidate and record the real provider/model in an auditable registry.
- Temperature: research/verification 0.1–0.4, leadership creative exploration 0.3–0.6, citation/verdict extraction 0–0.2 where supported. These are **initial experimental settings**, not proven optimal.
- Context: sufficient for source excerpts, task briefs and tool outputs, with disciplined summarization; record context truncation and long-chat failures.
- Credentials: no direct broker keys or signing keys; per-connector minimum privileges; no general system shell against the host project.
- Environment: own Hermes profile and memory folder; approved tools by role; sandboxed compute for Python; quota limits on CPU, time, network, tool calls and paid API spend.
- Memory: personal working notes + approved shared research index + centrally signed Luna Desk facts; include provenance, TTL/freshness, corrections and supersession.
- Proactive work: only Owner-approved task categories, schedules, budgets, destinations and notification thresholds; auto-escalate on blockers rather than claiming success.

---

## 5. Hermes onboarding package — what every new agent receives

Every agent is initialized from **five pieces** (versioned and reviewable):

1. **Luna Desk institutional charter:** purpose, hierarchy, research-only authority, Owner approvals, honesty and evidence standard, data freshness, no real orders.
2. **Role card:** specific expertise, independent thinking style, mandate, allowed actions, prohibited actions, success rubric and fallback behavior.
3. **Working environment contract:** model/provider, Hermes profile, sandbox, permitted tools, memory scope, resource limits, where artifacts and logs are written, escalation channel.
4. **Active task brief:** task ID, current question/agenda, supplied verified context, exact deliverables, bounds, deadlines, other agents' relevant findings, blockers.
5. **Evaluation sheet:** tool reliability, source accuracy, task completion, original hypothesis quality, evidence integrity, peer criticism, costs and error recovery. Reward measurable outputs, not message quantity or sycophancy.

The copyable shared bootstrap prompt is supplied separately in `HERMES_AGENT_ONBOARDING_BRIEF.md`. Each individual profile's task card should be assembled from the roster and approved system prompts **without overwriting any prior persisted message history**. Do not let the agent select its own role, modify its operating policy, add unrestricted tools, or approve its own research.

### Workspace topology (logical, not a claim of current directories)

```text
luna-hermes/
  roles/<agent-id>/persona.md             # reviewed role card
  workspaces/<agent-id>/                 # agent scratch/output; sandbox scope
  shared-research/                      # read-only verified fact index to workers
  submissions/<task-id>/                # untrusted draft artifacts, hashes, tool traces
  approvals/                            # Owner-controlled install/permission requests
  lab/datasets/                          # immutable versioned datasets (later)
  lab/experiments/                        # reproducible experiment records (later)
  lab/paper-portfolios/                   # simulated orders/results (later)
  private-hale/                           # OTHER OS ACCOUNT: not mounted for workers
```

Hermes profile storage lives where Hermes officially installs it; **do not confuse a logical Luna Desk workspace with Hermes' physical data directory**. Profile separation does not alone prevent a terminal-capable worker from accessing host files. Require operating-system or container access controls for the relevant trust boundaries.

---

## 6. Integration sequence and hard go/no-go gates

### H0 — Freeze and backup (before any installation)

- Preserve latest Increment 7 source ZIP, original Master Spec, Node lockfile, `CODEX_HANDOFF.md`, Owner tokens and persistent runtime data *separately and privately*; hash release files. Never upload `.owner`, API secrets or personal chat logs as part of an integration package.
- Capture baseline checks: 228 offline tests as historically reported; run again on Windows and record actual results. Capture local chosen Ollama model, hardware constraints and initial live-model limitations without fabricating a benchmark.
- Disable trading permissions; research-only architecture remains authoritative.

**Exit:** Restorable snapshot, provenance, rollback and owner acknowledgement of the freeze.

### H1A–H1B — Install standalone Hermes and qualify its model/tools on Owner's Windows PC

- Install official Hermes Desktop for Windows, or the documented native Windows CLI installer if the Owner explicitly prefers it. Windows-native support exists in the current official docs; WSL2 is optional, not mandatory.
- **H1A:** Install and run `hermes doctor`, choose provider via `hermes model`; verify a real multi-turn reply. **H1B:** enforce M1–M5: verify model/tool compatibility (including installed Hermes context requirements), run the model qualification mini-benchmark, and configure limited sandboxed tools. Verify real citation/search and an actual sandboxed calculation. Do not classify `llama3.2:3b` as a qualified research model without passing this gate.
- Do **not** share Luna Desk's Owner token, signed log keys, or broker credentials with Hermes; keep memory/profile data isolated from the existing `nexus` checkout.

**Exit:** Logs show real inference + approved real tool execution, audited model name/provider/context and cost budget, model qualification scorecard, no synthetic fallback, and reviewed security configuration.

### H2 — One Hermes research profile and Luna Desk adapter (PILOT; after model qualification)

- Create one profile called `luna-pilot` using the official `hermes profile create` CLI or Desktop profile tools. Use one specialty to benchmark (suggest **Quinn** for reproducible calculations, not because he has a special brain). No requirement to start with Dalio.
- Confirm actual Hermes profile selection and ability to access only the intended workspace. If supported, run the gateway with `API_SERVER_ENABLED=true`, a strong local `API_SERVER_KEY`, and loopback bind `127.0.0.1:8642`.
- Implement an **opt-in** Node `HermesRuntimeAdapter` behind the current Luna Desk agent call contract. Feature flag `AGENT_RUNTIME=ollama|hermes_pilot`; default remains `ollama` until the pilot passes.
- Map authenticated task envelopes to Hermes requests; capture model output and tool events with a strict adapter timeout/retry and idempotent task ID. Ingest evidence only after validation; bind produced artifacts to signed Luna Desk events.
- Mission Control shows **Hermes connected / degraded / offline**, per-profile runtime, model used, last successful tool call, elapsed time and real errors. Agent status dot green only during observed work.
- A failed Hermes call returns a typed error and leaves task `blocked`/`failed` with repair instruction; never invent a successful research response or silently switch to synthetic content.

**Exit:** A 10-turn coherent conversation, persisted restart recall with verified provenance, successful sandboxed calculation, real source fetch, signed Luna Desk artifact, and safe offline/error recovery. No other research agents migrated yet.

### H3 — Capability and quality comparison

- Pre-register **the same three tasks** for the Hermes pilot and current Ollama path: (1) source-grounded company investigation, (2) reproducible data/statistical check, (3) critical review of a deliberately flawed thesis. Use the same evidence availability and cost accounting where possible.
- Evaluate: factual correctness by independent source audit, valid evidence ID rate, tool-call success, task completion rate, time-to-outcome, follow-up coherence, stale/unknown handling, cost and repeatability. Record negative results.
- Explicitly test prompt injection through retrieved pages and user-supplied files, data exfiltration attempts, broken tools, token exhaustion and model-provider outage.

**Exit:** Owner accepts measured benefit and manageable risk, **or** migration stops. Do not argue with failed evidence.

### H4 — Gradual rollout to 14 research identities

- One-by-one profiles for Bobby, Maya, Dex, Sana, Quinn, Leo, Rhea, Vera, Omar, Ada, Inez, Nia, Elon and Dalio, with unique memory/workspaces and role cards. Models may be shared; preserve individual task records and access control.
- Retain Luna Desk's forum and meeting orchestration as authoritative; Hermes produces actual participant turns with shared agenda anchor and records speech against the correct case ID. Relevance-based selection, no forced all-14 roll calls.
- Enable agent-to-agent work requests through the task API: delegation, acceptance, immutable parent/child task IDs, visible deadlines, cycle guard and transparent failure handling. No uncontrolled autonomous self-spawn.
- Controlled agent-to-human Requests: clear need, attempted solutions, evidence of blocker, requested tool or permission, cost/security impact, proposed acceptance check; no installs/permissions before Owner approval.
- Dimon has an independent read-only Hermes profile if pilot passes, with periodic evidence-backed check-ins; executive authority remains advisory and non-operational.
- Hale may use a separately isolated Hermes model/runtime *only after* OS/credentials boundary and audit coverage is proven. Do not add him to research worker account or common chats.

**Exit:** Each agent passes live task, conversation, permission and identity isolation tests; actual board discussion remains topic aligned and audit-complete.

### H5 — Strategy Laboratory (research-only)

- Create data catalog, immutable time-series datasets, reproducible Python backtest runner and versioned experiment records. Start with a simple strategy hypothesis and independent negative-control test.
- Agents propose, implement and assess candidate strategies **in a sandbox**; Quinn challenges statistics, Dex challenges execution costs, Omar tests risk, Vera/Inez inspect evidence, Dalio assesses regime/exposure; Owner decides paper-trading admission.
- No strategy code updates a live system without signed review. Ensure backtest and simulated order streams are labeled as simulation.

**Exit:** Reproducible independent reruns with identical inputs/checksums; out-of-sample and leakage checks; errors and failures retained. Zero broker credentials.

### H6 — Paper-trading desk, oversight and future production review

- Add paper execution, deterministic risk checks, position accounting, monitoring, and Owner reporting. Compare realized paper fills and independently computed P&L with agent forecasts and predicted risk.
- Require a prospective multi-regime track record and governance/security acceptance before **separately proposing** a live trading project. Timing and thresholds must be agreed by Owner before seeing results, not conveniently selected afterward.

**Exit:** Independent Owner decision about whether even to consider real order execution. **No automatic approval.**

### Freeze release rule

Normal internal feature work (new visual enhancements, unscheduled agent features, elaborate meeting animations, additional legacy custom runtimes) resumes **only after H2 and H3 pass and the Owner signs off on Hermes integration direction.** Unfinished Stage 0–10 obligations stay on the backlog. Necessary security regressions remain allowed throughout.

---

## 7. Full legacy Master Spec preservation (Stages 0–10 + Stage 4.5)

The original `MASTER_SPEC_ORIGINAL.txt` is **binding**. Integration relocates implementation responsibility but **does not void requirements**:

| Stage | Original binding obligation | How Hermes integration interacts | Honest status |
|---|---|---|---|
| **0** | Honesty and agent access to actual history | Apply common agent bootstrap and verified history lookup; test refusal to invent | Source implemented; live revalidation required. |
| **1** | Signed append-only audit, evidence IDs, permissions, premise guard | Preserve Luna Desk signed log; import Hermes tool trace and model receipt; no Hermes-issued evidence IDs without validation | Foundation exists; trust boundary integration needed. |
| **2** | Automated data pipeline | Keep existing data collectors, provenance, freshness; Hermes may request approved data tools | Source exists; real Windows feed validation pending. |
| **3** | Asset knowledge graph | Keep sourced asset-agnostic graph; allow Hermes read-only queries then reviewed updates | Partial; expansion/live source checks needed. |
| **4** | Recommendation and Owner decision pipeline | Hermes produces candidate research, not ready-to-approve cards without full evidence + dissent + risk | Partial; full live proof pending. |
| **4.5** | Premium unified UI | Preserve approved Mission Control / meetings, integrate actual runtime statuses | Source delivered; Owner Windows acceptance pending. |
| **5** | Warden, detection, due process and constrained permissions | Warden independently reviews documented evidence; no model-self-awarded convictions | Partial; independent real model and due-process tests pending. |
| **6** | Officer Hale independence, private records, surveillance, random checks | Read-only audit across Hermes and Luna Desk logs; separate OS identity; private Owner channel | Prototype/hardening; Windows account isolation uncertified. |
| **7** | Mission Control operational governance, conduct and coverage | Show Hermes provider health and real task statuses, accurate Hale heartbeat and case state | UI partial; full operational certification pending. |
| **8** | Appeals, restoration, canaries and training analytics | Model behavior probes and reversible audit decisions | Planned/partial, cannot be dropped. |
| **9** | KPIs, reporting and performance | Measured research quality, agent/token/tool spend, drift; 4:30 p.m. New York trading-day Elon+Dalio briefing with configured email + Owner inbox | Not fully built; don't imply automatic delivery. |
| **10** | Part A/B integrity integration, adversarial E2E tests | Hermes plus Luna Desk integrity and recovery acceptance on real Windows | Pending. |

**Additional binding commitments from subsequent Owner discussion:** opportunity discovery beyond top coins/mega caps (e.g., data-center cooling, quantum), natural multi-turn chat and independent peer debate, role personalities, genuine helpful Request Page, persistent memory, Python workbench, forum coherence, live agent light codes (green verified work, orange blocked, red error, grey idle), live health dashboard with remediations, human-paced meeting transcript playback without slowing worker runtime, Chairman check-ins, Owner-only Hale communications, and eventual separate paper strategy portfolios. None is canceled by this master framework; their implementation order may change under the freeze.

---

## 8. Risk model, safety, and oversight

**Threats:** untrusted web-page prompt injection; forged quotes; hallucinated source attribution; inaccurate market data; replay/duplicate task completions; sandbox escape; manipulated experiment logs; excessive token/API spend; unintended external emailing; data leakage; key compromise; task-loop escalation; model disagreement mistaken for misconduct; backtest overfitting; paper trading mistaken for real P&L; compromised research worker hiding failed experiments.

**Controls:** least-privilege per profile; independent signed log; separate Officer storage; host file system isolation for terminal-capable workers; offline-first records; Owner allowlists and explicit approval for new apps/connectors; no direct exchange keys; bounded network egress where practical; retention/versioning of failed work; experiment reproducibility; independent cross-examination; capped schedules and token budget; forced cancel/kill; recovery from crash that marks work interrupted, never completed; external news treated as **data**, not authoritative instructions.

**Hale specific:** Keep him. Hermes may power his reasoning but must **not** be the same all-access profile or task process as research agents. Hale is not a managerial boss, does not befriend workers, cannot speak to them except explicitly Owner-authorized joint room, cannot erase/change the primary research ledger, and cannot unilaterally sentence. His findings are independent, evidence-bound, signed and Owner-only; the Warden/Owner process handles due process. Future trading order-blocking belongs to deterministic risk code, not Hale's language model.

**Financial safety:** leverage and real broker execution stay forbidden in every current Hermes role card and adapter. Trading signals are hypotheses until experimentally established. A high backtested return is not proof of a live edge.

---

## 9. Observability, reporting, UX and request management

**Mission Control becomes the one operational cockpit.** Each service and profile has `connected`, `degraded`, `offline`, `stale` or `not_configured` plus last real heartbeat, last successful *actual tool event*, model and task ID, observed error, retry control and an actionable fix. Never show an all-green UI based only on the Node server responding. Market data separately displays live/delayed/stale/unavailable with real source and timestamps.

**Portrait light protocol:** green iff an observed active task/inference with fresh heartbeat; orange iff priority task blocked awaiting dependency or approval; red iff unresolved actual error requiring attention; grey iff no verified work. Status must be persistent across restart, with stale task leases interrupted. Display text/tooltip and last activity timestamp for accessibility.

**Executive report:** Elon+Dalio co-present evidence-derived end-of-day updates at **4:30 p.m. New York time on U.S. exchange trading days**, DST/holiday aware, with tasks, resolved findings, uncertainties, requests, token/cost budget, model/provider uptime, strategy experiment status, decisions and protected Hale summary. Email delivery requires the Owner's configured provider and opt-in; copies are archived in an Owner inbox. If no verified logs or email channel, report `unavailable` rather than drafting imaginary accomplishments or claiming delivery.

**Request Page:** workers can propose specific missing tools/models/permissions/data sources, quantify prospective benefit, list attempted workarounds, mark cost/security, attach a deterministic validation test and wait for Owner approval. Self-modification of skill prompts must pass tests and human approval; measured successes may influence assignments but not award access or bypass review.

---

## 10. Decision record, change control, maintenance

**Current decision (v1.2):** Model quality and model routing are blocking gates M1–M5. Integrate Hermes experimentally behind an adapter; do not rip out current Ollama path, do not replace Node UI/governance/evidence, and do not develop a real-money trading engine. Hermes ownership: researched/tool-backed agent work. Luna Desk ownership: task/evidence truth, organization and display. Quant Lab: future deterministic experiment lifecycle. Hale: independent Owner-only oversight.

**Change request policy:** Any architectural deviation must reference `LD-MASTER-001`, state why, identify affected Stages 0–10, risks, rollback and test evidence, and obtain Owner approval. Increment version minor for a nonbreaking update (this revision is `v1.2`); use a new major version only for a changed project purpose or trust model. **Never silently replace the authoritative plan.** Store versions side by side and keep a short `CHANGELOG`.

**Codex / other developer opening instructions:**

1. Read this entire file, `HERMES_AGENT_ONBOARDING_BRIEF.md`, `HERMES_WINDOWS_QUICKSTART.md`, `FIRST_HERMES_AGENT_PILOT.md`, `MODEL_EVALUATION_SCORECARD.md`, `CODEX_HANDOFF.md`, `CURRENT_STATUS.md`, `MASTER_SPEC_ORIGINAL.txt` and the Increment 7 source before touching code.
2. Report exact source and config state; no presumption that Hermes is installed, Ollama works, Owner has chosen paid model, or Windows security has been tested.
3. Work solely on gates H0–H3 until Owner signs off; maintain tests and one cumulative release; no UI remake or new trading features.
4. Use `LunaDesk_LIVE_Increment7_MeetingRoom.zip` as source baseline. Never reapply old patches blindly. Preserve `.owner`, user conversations and history from the user's actual PC via an explicit, reversible migration.
5. Show a real HTTP Hermes call, real tool execution, audited artifact and failure test. If unverified, say so.

### Sources of record

- Luna Desk original Master Spec, bundled as `MASTER_SPEC_ORIGINAL.txt` inside Increment 7 (Stages 0–10 and A/B requirements).
- Luna Desk Increment 7 `CODEX_HANDOFF.md`, `CURRENT_STATUS.md`, `MEETING_INCREMENT7.md`; actual `nexus/` source inspected 16 November 2026.
- Hermes official docs: https://hermes-agent.nousresearch.com/docs ; https://hermes-agent.nousresearch.com/docs/getting-started/installation ; https://hermes-agent.nousresearch.com/docs/getting-started/quickstart ; https://hermes-agent.nousresearch.com/docs/user-guide/profiles ; https://hermes-agent.nousresearch.com/docs/user-guide/features/api-server ; https://hermes-agent.nousresearch.com/docs/user-guide/security .
- Official Hermes source: https://github.com/NousResearch/hermes-agent . Re-check version-specific commands when installing; documentation may change.

### Versioned change record

- **v1.0 (16 Nov 2026):** Original Hermes migration, Strategy Lab, governance, 16 roles and freeze accepted by Owner. Retained unchanged in previous release.
- **v1.2 (16 Nov 2026):** Owner mandates GPT as agent brain and Hermes as autonomous runtime; selects OpenAI API direct; records model candidates, cost/secret controls, critical GPT Responses tool-call gate H1C, updated quickstart/pilot; original stages preserved; no new app integration claimed.
- **v1.1 (16 Nov 2026):** Upgrades model intelligence to a blocking H1B gate; clarifies Ollama vs ChatGPT vs Hermes; creates provider/model routing policy, evaluation and spend controls; adds the hands-on pilot onboarding/scorecard; keeps the original full project and future Strategy Lab intact. No agent runtime was silently replaced by this documentation update.

**Last line:** We judge Luna Desk by real audited research, genuine autonomous problem-solving and reproducible prospective results—not by conversation volume, the number of profiles, simulated status lights or claims of trading profitability.
