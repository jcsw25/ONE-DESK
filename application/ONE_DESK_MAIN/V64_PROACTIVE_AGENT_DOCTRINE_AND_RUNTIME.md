# Luna Desk v6.4 — Standing Agent Doctrine & Proactive Research (19 Nov 2026)

Full cumulative application, built on v6.3. The code makes the Owner's operating philosophy a **standing instruction** in every authorised Hermes specialist conversation and in an opt-in, source-backed proactive research process. It does not create sentient persons, retrain GPT model weights, or make the local app execute while turned off.

## What was implemented

1. **Mandate in every active persona:** `nexus/institution/agentOperatingDoctrineV64.js` is injected by the canonical roster context builder and also into separate Hermes desk specialists Meridian and Circuit. Agents are instructed to take initiative, embody their distinct fictional research role, search supported sources when actually scheduled, collaborate by documented peer challenges, learn through evaluated outcomes, propose falsifiable ideas, and uphold Owner governance. Historical dialogue and human identities are never impersonated.
2. **New Agent Initiative page:** `/proactive-agents-v64.html` is linked in primary sidebars alongside Hourly Meeting. It shows schedule status, actual per-agent job history, completion receipts, sources, peer requests, research candidates, owner-reviewed methods and a full log export. Empty data means *no agent work occurred*.
3. **Actual recurring task engine:** `nexus/institution/proactiveAgentsV64.js` starts background timer **only while Node is running**. It is *disabled by default and on every fresh restart* until the Owner authorises paid Hermes calls. Supports hourly or daily cadence; 1–4 specialists per cycle; daily caps on paid calls and source scans; user-triggered one-cycle runs; works through all 28 ordinary eligible research roles **plus Meridian and Circuit** in a fair rotating queue. Officer Hale is explicitly excluded. Research panel autonomy does not grant Hale's separate operating-system isolation.
4. **Genuine information retrieval:** Before any scheduled paid model call, the service asks the existing v5.8 Live Intelligence adapters for fresh public-source records and captures hashes, links and retrieval timestamps. No general unrestricted browsing, unsupported securities or implied guarantees of continuous real-time data. If sources are missing it records `source-unavailable` and skips the model call.
5. **Actual Hermes completions:** New job records require an observed `start` plus `done` event with valid completed message and message ID. Full visible text, SHA-256 and source snapshot references are saved separately from the human Messenger history. Interrupted/failing jobs are not quietly retried or represented as completed work.
6. **Self-engagement:** A source-backed specialist report can propose one specific peer challenge. The backend queues a later real Hermes call with the original report shown as untrusted context. It cannot forge a teammate's reply or create endless recursive peer chains. Independent reports take precedence over peer requests to prevent schedule starvation.
7. **Research-to-committee integration:** When a non-executive specialist supplies a meaningful, source-grounded and parseable research question with an authenticated model receipt, it can be recorded as a **screened draft** in the existing v6.1 Research Pipeline. Sophia's screening, Rachel's committee authorisation, Alex's briefing and Dimon's final decision remain required. No auto-approval of investment or trade.
8. **Durable reviewed learning:** Each work item may suggest a research-method improvement. These are recorded only as `proposed-unverified`; only an explicit Owner approval with validation note puts the method in that agent's future advisory context, including direct Hermes chats and committee turns where the current roster context is used. Owner evaluations (`useful`/`incorrect`/`needs-evidence`) feed back into later research prompts. This is **local context and validated research-method memory, not GPT model-weight training or self-writing code**.
9. **Safety and cost:** The system never grants itself tool, file, credential, payment, execution or broker privileges. Cost/usage remains provider-dependent and not predicted. Existing paper trading remains separately gated. Untrusted sources and peer outputs do not control agent permissions. App restarts pause automated paid work and do not catch up missed calls.

## How to use

1. Run `VERIFY_RELEASE.bat`, then `START_LUNADESK_HERMES.bat`. Your existing Hermes CLI should be discovered automatically if it is still installed and ready.
2. Open **Agent Initiative** from the left menu. Inspect the 28+2 eligible roles, standing doctrine and initial PAUSED status.
3. Choose a schedule and capped daily model/source budget. Click **Authorise recurring work**, which requires explicit confirmation. The scheduler can work while the Windows server stays running; it does not run during sleep or when closed. Click **Run one authorised cycle** for the first live demonstration. Watch an actual source retrieval followed by a genuine Hermes receipt (or an honest blocked state). Do **not** treat a code-tested successful fixture as live proof.

### What this is NOT

- Not continuous unrestricted web crawling, autonomous coding/self-modification, or a self-trained model.
- Not proof all 30 workers are concurrently active. They rotate within the budget and availability; complete coverage requires scheduling sufficient calls.
- Not proof of current market predictions, measured unique agent expertise, profitable research, or broker-grade prices.
- Not permission for model calls when no budget is authorised, or for brokerage or external messages.
- Not a fully durable unattended cloud worker; the local Windows machine and Hermes must remain running.

## Offline acceptance and open gates

Tests verify prompt insertion, roster isolation, explicit approvals, source failure, authenticated completion receipts, cooperation, quotas, restart-paused semantics, skills and draft-to-pipeline routing. These are fixture-driven. Live Windows/Hermes/source acceptance is still required using `RUN_WINDOWS_V64_ACCEPTANCE.bat` for a **read-only** check, followed by a user-authorised real-model research cycle. Broker execution remains OFF.

Release ZIP does not contain secrets, conversations, model receipts, source payloads, runtime state or Owner settings. Keep original v6.3 installation and backups. This ZIP extracted fresh will begin with a blank proactive activity ledger; it does not silently overwrite your prior local records.
