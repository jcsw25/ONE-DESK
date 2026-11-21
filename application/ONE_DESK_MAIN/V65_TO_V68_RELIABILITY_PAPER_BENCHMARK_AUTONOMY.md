# Luna Desk v6.5–v6.8 — Cumulative Engineering & Acceptance Record

**One full application build, not four Windows-certified installer versions.** Built on complete v6.4. Hermes Messenger, the Hourly Meeting boardroom (real seated agents, centred agenda, full visible transcript), Research Pipeline, Live Intelligence, Trading Desk and 1× fictional paper ledger remain present. No broker API or real order execution.

## v6.5: reliability and traceability

- `nexus/institution/decisionAuditV65.js`: read-only case index joining proposal → Sophia/Rachel/Alex reviews → meeting → Dimon's recorded direction → CEO paper terms → Meridian/Circuit receipts → fictional trade, strictly by existing record IDs. Missing stages, invalid votes and manual/unlinked meetings are identified rather than guessed.
- Fixed handling of upstream *gateway-reported* `providerReported` and `modelReported` metadata in Messenger, Committee, Origination, Proactive Research and paper agent turns. Missing remains unknown; this is not independent OpenAI-provider or billing attestation. Real model tool use is not inferred.
- Updated three stale automated test assertions to validate current roster isolation, Mission Control readiness and canonical Windows launcher safety. Older legacy script/dependency failures remain separately reported.

## v6.6: independent paper arithmetic and safer quote sampling

- `paperVerificationV66.js`: separately recomputes fictional entry/exit fees, gross/net P&L and borrow carry from stored quote-ledger fields. Flags arithmetic mismatches, invalid fills, quote timestamp duplication, observational gaps and unavailable closures.
- Paper monitoring rejects repeated or backwards timestamp marks, so cached ticker data cannot be counted as fresh prospective observations. Second entry quote cannot be older than first.
- Nothing represents real fills. The 30-second sampler cannot reconstruct moves through SL/TP while Windows sleeps or quotes lag; exit fills use the next observed sample and assumed slippage. Additional borrowed leverage remains **0%**; no broker connectivity.

## v6.7: genuine controlled research-comparison infrastructure

- `researchComparisonV67.js`: opt-in *four paid Hermes calls* using a frozen, hashed evidence packet from an already completed eight-agent meeting. One independent single-agent reply versus three independent small-panel specialist replies. Records actual admitted completions, structured vote validity, receipt IDs and upstream-reported model/cost when supplied.
- No calls occur without explicit Owner confirmation and daily limit. Restart interrupts incomplete benchmark work; does not silently replay paid requests.
- This is **retrospective analysis**, not a blinded prospective prediction or proof of factual accuracy/profitable alpha. A prospective multi-market data-collection programme remains required for calibrated forecasts and returns.

## v6.8: stronger durable agent initiative and observability

- Proactive v6.4's opt-in scheduler now writes a durable, hash-covered, due research task when an actual specialist completed a report identifying a specific evidence gap. The same approved source and model daily caps govern follow-up calls. Source failures defer without model spending; failed research is marked for review rather than auto-retried.
- Owner can view **full actual Hermes model text** of individual proactive jobs through a local-only read endpoint, and a visible follow-up queue on Agent Initiative.
- New **Decision Audit** left-nav page `/decision-audit-v68.html`: case traces, votes, sources, CEO and trading-agent replies, trade marks, independent fictional P&L consistency, retrospective benchmark. No fabricated replies or status.

## Windows installation and exact verification boundary

1. Extract this ZIP into a **new** folder; preserve older versions and their private data. Source ZIP **does not include local chats, keys, receipts or live data**. Existing data is not automatically migrated.
2. Run `VERIFY_RELEASE.bat` for the signed source manifest, integration audit and selected offline regression suite. It uses controlled fixtures; passing it does not certify external source truth or Hermes.
3. Stop older Luna Desk server on port 3020, start `START_LUNADESK_HERMES.bat`. Your existing Hermes CLI should be discovered as before.
4. `RUN_WINDOWS_V68_ACCEPTANCE.bat` checks new read-only endpoints and requests one Coinbase public BTC reference price. This does **not** submit paid model calls or simulated entries. Results saved locally as `v68_windows_acceptance_result.json`.
5. Open **Decision Audit** and **Agent Initiative**. Comparing an archived meeting via the v6.7 form costs **four model calls** and requires separate explicit approval.
6. Enabling autonomous work and fictional paper trading remains separate, explicit Owner action. No paid activity silently resumes on reboot. No real-money trades.

## Gaps not certified by this release

- We could not access the Owner's Windows Hermes gateway, real provider billing, a real Coinbase quote, or private paper-ledger archive in this build environment. **A live end-to-end BTC paper open → multiple actual time-advancing quotes → SL/TP/expiry close is unverified.**
- Unresolved legacy `node --test` failures still include Ollama-only script, missing historical/demo fixtures/installers, and Express not installed in the clean testing environment. They are not silently counted as passes.
- The score shown by an agent is not an empirically calibrated win probability; no alpha or sustainable profitability demonstrated.
- Approved source access is bounded (not unrestricted live web for 30 independent agents); GPT model and tool provenance must be reconciled independently with the provider. The ongoing scheduler stops while the PC sleeps or the server is off. Officer Hale's OS-level isolation remains unverified.
