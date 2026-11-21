# Luna Desk — LD-MASTER-001 v1.2 implementation review (18 Nov 2026)

**Authority**: LD-MASTER-001 v1.2 (unchanged); this is an implementation review, **not** a silent replacement or approval for trading.

## Current acceptance and evidence rule

For each feature report separately: (1) source code exists, (2) offline tests pass, (3) Windows local live test passes, (4) owner acceptance, and (5) independent evidence/provenance. A ZIP cannot establish stages 3–5 by itself. Do not confuse a registered roster entry with an operating agent or source status with fresh execution data.

## Master plan H0–H6 and concrete next gates

| Gate | Current evidence | Missing mandatory check | Owner decision |
|---|---|---|---|
| H0 Source/backup | full code archive, hash checker, prior backup inventory | offline Windows restoration, signing key provenance, verified safe storage | retain prior secure backups |
| H1A Hermes | prior owner-observed gateway `reachable` | v2.3 installed executable attach, real `runtime.describe`, approved Desktop version | opt-in |
| H1B GPT | Hermes Desktop UI showed OpenAI API / gpt-6.1-sol | verify actual provider transport/usage, $ budget and account entitlements | keep GPT-only |
| H1C Tools | prior Python statistics/official PDF retrieved in Hermes Desktop | actual tool receipt into Luna Desk, persistence, denied actions, outage and restart tests | no unsupervised tool rights |
| H2 One worker | Messenger adapter and per-person local transcripts | signed task envelope from Luna Desk to Hermes, model request ID, source & tool receipts and retry semantics, Windows E2E | no promotion before complete |
| H3 Compare | four-stage research pilot transcript exists | same pre-registered tasks vs legacy baseline with correctness, evidence, failure rate, cost, latency & injection tests | mandatory go/no-go |
| H4 Rollout | 29-seat registry, 28 non-Hale active roster, two additional desk pilots, owner-created custom groups | per-role live responses, consented memory isolation, real cross-agent debate scored objectively | incremental rollout |
| H5 Lab | deterministic single-strategy CSV experiment, walk-forward scaffolding | immutable sources, timestamp integrity, leakage controls, portfolio tests and independent reruns | research only |
| H6 Paper desk | local simulated orders and pre-trade preview | broker/testnet event lifecycle, deterministic independent risk, fills/position/cash reconciliation, kill switch, replay | no broker credentials |
| LIVE | order route intentionally absent | requires new separately authorised project, signed gates & prospective track record | **OFF** |

## Stage 0–10 master obligations remain binding

Source truthfulness and history (0), signed immutable audit and permissions (1), real source lineage (2), source-linked asset graph (3), governed recommendation + dissent (4), validated Mission Control (4.5), Warden due process (5), independent Hale isolation/Windows ACL (6), operational health (7), canaries/appeals (8), decision reports/timezone-aware EOD email (9), and adversarial Windows end-to-end and recovery (10). All remain at partial/pending acceptance.

## New engineering acceptance sequence

1. Preserve 2.2 previous known source and 2.3 full release plus privacy backups. Verify manifests.
2. Run 2.3 source audit, then Windows startup. Do NOT run two server copies on port 3020.
3. Open Integration Center, record timestamp/status. `reachable` = gateway authenticated; not a model completion.
4. Check one real Rachel conversation and actual `complete` reply, then persistence after restart.
5. Test one custom group of Rachel + one other selected pilot: two separate genuine responses, separate receipts; preserve failures.
6. Confirm news and reference quote observability on each of five assets, source timestamps, delayed/stale warning and no fabricated fallback.
7. Do an owner-approved H1C deny, tool failure and provider interruption test in a controlled isolated environment; never test credentials in a normal chat.
8. Implement and independently audit signed Hermes task/evidence adapter and identity mapping with replay-safe task IDs.
9. H3 preregistered research benchmark; evaluate factual citations, statistical calculations, cost, speed and adversarial resilience.
10. Build long-range Strategy Lab tests, paper venue/testnet adapter and deterministic position/cash ledger, then revisit approval.

## Explicit high-priority gaps

**Do not treat the following as complete:** live multi-agent rollout, persistent autonomous agent availability after app closes, provider model attestation, signed and replay-safe task submission, independent Hale OS isolation, licensed executable market data, prospective quantitative edge, live brokerage integration.

**Risk exception**: the older server contained a legacy `/api/ask` direct non-GPT provider route. v2.3 disables that endpoint under the GPT-only master contract; data context inspection remains separate.

**UI direction**: preserve premium Mission Control and WhatsApp inbox, make true runtime state inspectable, and eliminate redundant "everything green" claims. No cosmetic expansion before reliability gates.
