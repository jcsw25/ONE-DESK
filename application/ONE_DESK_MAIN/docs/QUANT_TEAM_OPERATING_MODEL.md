# Quantitative Desk — Operating model, v2.2

## Identity and access
Meridian and Circuit are specialized **desk pilot** identities, not new canonical executive seats. The 29-seat institutional source of truth remains frozen; there are now 30 ordinary Messenger contacts (28 institutional + 2 trading desk specialists), and Hale is still excluded.

A name and research charter do not confer professional credentials or validated model performance. The same GPT family may power both. Each agent receives distinctive mandate and a separate constrained research session. Their reports and local chat histories must be archived as *model-origin text* with date, session and digest.

## Responsibilities
**Meridian** — Signal methodology: determine forecast target, data vintage, baseline, falsification, chronological validation, costs and position constraints. Every answer must show what data was actually observed versus what still requires retrieval.

**Circuit** — Execution reality: identify exact instrument and venue, test costs, liquidity, fill and stale-data outcomes, require deterministic pre-trade risk, position and cash reconciliation, API auth, dedupe and cancel/kill controls. Circuit is expected to object where contracts or market data are inappropriate.

## Required trade research lifecycle
1. Owner specifies an instrument and research question.
2. Meridian writes falsifiable, non-promotional hypothesis; a result is **not** an order.
3. A deterministic Strategy Lab runner must independently reproduce the experiment with costs, leakage checks, benchmarks, OOS results and failure logs.
4. Circuit performs independent venue/cost/instrument review, including failure and outage scenarios.
5. The server performs a deterministic PAPER risk preview using a fresh server-side reference quote. All `BLOCKED` responses are explicitly visible. A pass means **paper plan eligible**, not profitable and not actually submitted.
6. Human owner must separately enable and confirm PAPER-only simulation, and review resulting ledger.
7. Testnet API integration, credential/OS isolation, signed owner approval, independent risk service and order/fill reconciliation are **not implemented** and cannot be inferred from previous steps.
8. Real-money trading cannot be enabled under this v2.2 release or LD-MASTER-001 v1.2. No exchange keys, wallet recovery words or signers are permitted in Luna Desk source files.

## Limitations
The quant team page is presentation + deterministic preflight + real opt-in model report API. It does not prove true quant strategy competence. Market quote sources can be stale, blocked, incompatible with an actual tradable contract, or unlicensed. Fee/slippage assumptions are illustrative; stop losses cannot guarantee capped realised loss through market gaps. Historical failure scenarios are not production risk certification.
