# Luna Desk v7.0.5 — source audit of v7.0.4 (before modifications)

Source inspected: unmodified v7.0.4 archive/working tree, 19 Nov 2026.

## Confirmed wiring

- `server.js` mounts v7 committee (`committeeV70`) and v7.0.3 research-to-execution (`tradingIntegrityV703`) against `terminalRoutesV691`, an independent Coinbase spot-reference ledger.
- `derivativesRoutesV704` mounts independent `market` and `paper` instances under `/api/derivatives-v704`. Its manual `/paper/order` calls `market.quote` then `paper.submit`. It is not wired to `terminalAgentsV691` or to the v7 committee.
- `terminalAgentsV691` uses authentic completed Hermes `done` events through `hermesMessaging.converse`, parses Meridian/Circuit, and sends accepted candidates to `terminalPaperV691`, **not** derivatives paper. It performs its own implicit paper fill after successful review rather than separate Owner order approval at that time.
- `tradingIntegrityV703` authenticates an 8-agent completed v70 committee via stored receipt IDs, hashes, position and evidence digest; it generates immutable original candidate snapshots and sends reviewed candidates into `terminalAgentsV691`.
- `derivativesPaperV704` independently persists synthetic paper events to `data/v704-perp-paper/ledger.json`, with 100,000 USD fictional seed, 1–50× manual leverage, hash-chained events, state digest, book-walk simulated order fills, sampled risk halt, and read-only reconciliation via `ledgerIntegrityV703`.
- The original spot paper account uses `data/terminal-v691/ledger.json` and must never be merged with the derivatives account.

## Engineering gaps

1. Missing committee → authenticated Meridian → independent Circuit → v704 derivatives ledger workflow. No derivatives agent review service/routes or data provenance in derivatives orders.
2. No post-review Owner paper execution decision for derivatives agent candidates.
3. No durable research-to-perp candidate lifecycle, model receipt audit, idempotent cross-crash submission, or resume reconciliation.
4. Derivatives `submit` labels every paper order `OWNER_MANUAL` and `OPEN.origin` `OWNER_MANUAL`; currently no internal-only trusted research-linked submission API.
5. No consolidated view showing both account identities *separately* or investment-to-derivatives provenance.
6. Only partial readiness checks and fixture-based Windows acceptance exist; configured Hermes ≠ authenticated model completion; provider HTTP success ≠ validated market data.
7. Five baseline historical full-suite failures remain; investigate individually without manufactured fixtures.
8. Provider market reference is public Hyperliquid `/info` with mark/context, L2 book and candles. Simulated fills and funding remain provisional; never assert exchange equivalence.
9. `derivativesPaperV704` writes the order SUBMIT before OPEN in separate persistent steps: on crash a PENDING market order is BLOCKED on restart; recovery must inspect ledger rather than submitting another order.
10. v704 account pauses paper mode on startup; explicit Owner enable is still required. Risk halt may persist after missing mark observations.

## Remediation plan

- Add a dedicated append-only, hash-verified `institution/derivativesExecutionV705.js` lifecycle service and local routes with explicit Mode B selection and authorisations; retain the Mode A legacy interface.
- Use existing Hermes gateway and completed `done` receipt pattern, with explicit limitations; never invent completion IDs.
- Extend paper engine with internal-only research provenance and deterministic client order ID; expose existing orders for read-only reconciliation. Keep public/manual route unchanged.
- Provide a functional dark Owner execution workspace and a read-only dependency/ledger readiness monitor.
- Add fixture-based failure injection plus independent source/ledger tests, Windows read-only acceptance script, migration/rollback and exact acceptance status.
