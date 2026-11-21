# v7.0.3 architecture, data contracts and audit boundaries

```mermaid
flowchart LR
  A[Approved public market observations] --> B[v7 Institutional Evidence Archive]
  B --> C[32 authenticated committee turns / 8 agents / 4 rounds]
  C --> D[Dimon final research direction & receipt]
  D --> E[Owner creates immutable research candidate]
  E --> F{Owner separately approves 2 Hermes calls AND paper order possibility}
  F -->|No| G[Research only / no order]
  F -->|Yes| H[Meridian actual completed paper proposal]
  H -->|No trade or different direction| G
  H --> I[Circuit independent authentic risk veto]
  I -->|Veto| G
  I -->|Approve| J[Deterministic ledger/margin validation]
  J -->|Fail| G
  J --> K[Coinbase spot-referenced FICTIONAL order]
  K --> L[Hash-verified wallet/order/position/close journal]
  L --> M[Read-only P&L and ledger reconciliation]
  D --> N[Prospective immutable forecast journal]
  M --> O[Owner outcome audit]
  N --> O
```

## Services

- `nexus/institution/tradingIntegrityV703.js`: validates genuine saved v7 completed meeting, derives stable deterministic candidate ID; archives candidate and state changes in a hash chain. Read-only audit joins order and position IDs. Runs at most one Owner-requested review in process, never auto-retries uncertain paid calls. An interrupted review becomes NEEDS_REVIEW; no new model calls are initiated by restart. Separate offline receipt-to-order reconciliation is available with Owner approval.
- `nexus/terminalAgentsV691.js`: existing dual Hermes process retained, with internal `researchContext` injection only from the bridge service (not from public `/api/terminal-v691/agents/trade`). Requires actual completed responses, keeps Meridian and Circuit raw responses and receipt IDs, rejects Meridian direction reversal rather than changing research history, and records a paper order only if approved.
- `nexus/terminalPaperV691.js`: existing single v6.9.2 cross-margin account. New optional `researchLink` follows an agent order into the open position and close event. Manual orders remain `source=OWNER_MANUAL` with no fabricated origin. Journal events retain their existing hashes; new events add a snapshot state digest. No historical event is rewritten. Quote gaps and limit-fill uncertainty are annotated, and bid/ask is respected when present.
- `nexus/institution/ledgerIntegrityV703.js`: read-only independent recomputation of OPEN fee, CLOSE net, live position / order linkage, balances, equity and used margin. Does not invent balancing entries. Blocks new paper actions if inconsistent. Calculates CLOSED paper-trade results separately from forecast accuracy.

## Localhost API

- `GET /api/v703/status`: derived ledger, financial performance, candidate register (read-only).
- `GET /api/v703/candidates`: saved candidates.
- `POST /api/v703/candidates`: `{meetingId,approval:'CREATE V703 RESEARCH CANDIDATE'}`; no model calls/trades.
- `POST /api/v703/candidates/:id/review`: `{approval:'AUTHORISE V703 TWO HERMES RESEARCH AGENTS',paperApproval:'AUTHORISE V703 FICTIONAL PAPER EXECUTION'}`; may spend up to two model calls, may create one paper order if approved.
- `POST /api/v703/candidates/:id/reconcile`: `{approval:'RECONCILE V703 WITHOUT MODEL CALLS'}`; checks existing genuine agent job and order records; zero model calls, never replays a payment-uncertain turn.
- `GET /api/v703/candidates/:id/audit`: full candidate + linked order, position, financial events, real agent receipts and event hashes.
- `GET /api/v703/ledger/reconcile`: read-only deterministic ledger status.
- `GET /api/v703/performance`: closed paper P&L statistics; NOT strategy alpha.

All routes are localhost-bound through the existing `hermesGatewayProbe.localOnly` middleware. No wallet signing, exchange credentials, authenticated trade API, or live brokerage endpoints were added.

## Persistence and migration

- Authenticated committee source: `nexus/data/committee-v70/records/v70-*.json` (existing v7 source of record).
- Research forecast journal: `nexus/data/forecast-journal-v70/journal.json` (existing v7, **separate**).
- Research candidate event journal: `nexus/data/v703-trade-integrity/candidates.json` (new; SHA-256 hash chain with stable meeting/candidate IDs).
- Terminal account: `nexus/data/terminal-v691/ledger.json` (existing; do not reset). The event chain is extended with new records only. Historical data is copy-only imported, never overwritten.
- Agent work: `nexus/data/terminal-v691/agent-work.json` (existing) and per-agent session records; no credentials copied from old runtime folders.

One server process at a time. Concurrent processes against the same files are not supported; cross-process locks and crash-safe exchange order execution are explicitly NOT present.

## Valuation assumptions and known limits

- Paper notional is synthetic crypto spot-referenced USD exposure; Coinbase ticker is **not** a derivatives mark. Account P&L is not a real perpetual-position statement.
- Open fees are debited from wallet, close gross less exit fee, carry and simulated liquidation fee is credited/debited once. Initial and reserved margin are reservations, **not debits**.
- Stop/limit/liquidation checks happen only on observed quotes. Missing intrapoll highs/lows can hide a path-dependent liquidation. The simulator records stale/gapped conditions rather than claiming to have observed a real fill.
- When public bid/ask is absent, legacy quote-touch limit assumptions are retained and flagged `limitTouchFillUnverified`; they are not represented as real exchange fills.
- Historical imported trade attribution is **UNLINKED** unless an authentic pre-existing ID exists. No retroactive matching from narrative similarity.
- Research directional accuracy, trader profitability and causal agent skill are distinct measurements. A single completed committee is not an independent set of eight trades, and paper wins are not verified alpha.
