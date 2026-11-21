# LD-MASTER-001 — v5.1 research-mission acceptance

**Baseline:** Original v5.0 `LunaDesk_Studio_v5_0_Operational_Integration_FULL_APPLICATION.zip`, source downloaded from Owner’s Google Drive on 19 November 2026.

## Implemented

- Explicit four-person sequential stages, one canonical role per stage, never Hale. Role assignment does not claim autonomous tooling or genuine human expertise.
- Independent passes each see only Owner brief and deterministic evidence; adversarial review sees earlier results; Rachel sees specialist critique. Every stage requires an observed Hermes admitted/completed event and stores SHA-256 of the returned actual text.
- Two safe evidence sources only: hard-coded NVIDIA SEC companyfacts FY2025/2024 (read and parse with v5 deterministic tool) and Owner-provided numeric statistics. Sources/derived results are recorded with hashes.
- Mission statuses, local journal, source preservation, read-only local evidence search and hash-checked memory identifiers are persistent in `nexus/data/research-missions-v51`; never modify v5.0 `nexus/data/h2-v50`. No automatic replay after partial execution or restart.
- Same-origin/loopback API, server-side Hermes gateway tickets and no browser access to any gateway credentials. No real order endpoint.

## Windows signoff sequence

1. In a fresh extracted copy run `VERIFY_RELEASE.bat` and confirm SHA-256 hashes, integration audit and selected regression tests pass.
2. Launch `start.bat` on Windows with Node.js 22+; run `RUN_WINDOWS_V51_ACCEPTANCE.bat` (read-only). Review `WINDOWS_V51_ACCEPTANCE_RESULT.json`.
3. In `/research-missions-v51.html` save a numeric example; verify no Hermes call occurs on draft.
4. If willing to incur four model calls, explicitly start the numeric mission; watch four *actual* Hermes receipts and unaltered evidence (Ethan / Sigma / Axiom / Rachel). No duplicate replies, invented sources or fake completion permitted.
5. Inspect saved mission again after a refresh and Windows app restart; check `verify` and evidence IDs. Confirm provider/cost are marked **UNVERIFIED**, and no live trades are placed.
6. Only if the numeric scenario succeeds, try the NVIDIA SEC scenario. An unavailable SEC response must produce a blocked mission; never invent data.
7. Review private backup recovery, exact live Hermes/provider metadata, H3 comparative quality and security gates separately before further expansion.

## Failure handling

Each mission requires an explicit confirmation string. Up to 2 admissions/UTC day; 4 model calls/mission. A timed-out or interrupted run remains blocked/interrupted, with any completed replies retained; no automatic retry of uncertain billed tasks. Inspect logs privately before creating a new mission. Saved data and credential files should not be shared in bug reports.

## Current gate status

Offline engine and source integrity: implemented with fixture-based tests. Live Windows startup, paid Hermes execution and per-agent performance: **PENDING OWNER ACCEPTANCE**. H1B/H1C upstream provider/tool attestation: **UNVERIFIED**. Owner-signed H2 approval: **UNVERIFIED**. H3 benchmark and full H4 specialist autonomy: **NOT COMPLETE**. Live trading: **OFF**.
