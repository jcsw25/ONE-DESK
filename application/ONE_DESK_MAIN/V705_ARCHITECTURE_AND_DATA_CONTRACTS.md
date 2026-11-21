# Luna Desk v7.0.5 — Architecture & source-of-record contracts

## Goal and boundaries

One coherent but strictly Owner-authorised fictional paper process, without replacing or rewriting the original v7.0.4 systems. **No live exchange execution or private signing** is implemented. Read-only Hyperliquid `/info` is a public market-information endpoint, not a brokerage account.

```mermaid
flowchart TD
  Market[Institutional market evidence + provenance] --> Committee[8-agent v70 committee / 32 authenticated turns]
  Committee --> CIO[Rachel CIO final ballot]
  CIO --> CEO[Dimon CEO research direction]
  CEO -->|Owner creates candidate| Candidate[v705 immutable Mode B candidate]
  Candidate -->|Separate Owner consent: up to 2 paid calls| Meridian[Meridian genuine Hermes completion]
  Meridian -->|NO_TRADE| NoTrade[Research record only; zero orders]
  Meridian --> Circuit[Circuit independent Hermes risk review]
  Circuit -->|BLOCK| Blocked[Blocked; zero orders]
  Circuit -->|APPROVE + deterministic check| Approved[Risk-approved record]
  Approved -->|Separate Owner authorisation| Exec[Local fictional Mode B order service]
  Derivatives[Public Hyperliquid mark & L2 book] --> Exec
  Exec --> Risk[Deterministic sizing, ledger and quote checks]
  Risk -->|PASS| Paper[Derivatives-referenced ledger v704; hypothetical fills]
  Risk -->|FAIL| Blocked
  Paper --> Eval[Research / decision / provisional finance metrics, separate]
  Legacy[Mode A legacy v703 research and spot terminal] --> Spot[SEPARATE existing $100K paper ledger]
```

## Trust and authority invariants

- Committee is read via the authoritative v7 service, checked for complete 8×4 stage receipts, stable digest, intact text hashes, genuine-looking completion IDs and final Rachel/Dimon order. Neither the committee nor its subjective confidence authorises an order.
- Candidate includes an immutable `original`, `digest`, meeting and case IDs, eight final receipts, provenance IDs, a marked derivative instrument and first observed perpetual source digest. User must select Mode A or Mode B explicitly.
- Mode A routes to retained v703 bridge; Mode B uses the new v705 bridge. Two wallets are **independent** and balances must never be added as an investment portfolio or merged.
- Meridian can return `TRADE_PROPOSED` or `NO_TRADE`; its proposed terms are bounded: 25–2,500 fictional USD notional, 1–5× leverage, fixed stop and take ranges, direction cannot silently oppose the CEO direction. Manual leverage 1–50× in Mode B remains separate.
- Circuit can return `APPROVE` or `BLOCK`; the deterministic simulator's independent risk and available book checks can block even a model-approved trade.
- The two paid Hermes turns require one Owner approval. A **second, separate** Owner permission is mandatory for paper order submission. An unsuccessful/uncertain model request never auto-retries.
- The local Node server accepts localhost API routes only. No broker keys, wallet signing, `/exchange` or real order routes were introduced.
- Model completion IDs are stored from the application-observed Hermes `done` callback. They are not independently signed receipts from a financial exchange. Offline test fixtures include an explicit `testFixture` marker.
- Server restarts never replay paid model turns or automatically resubmit paper orders. RUNNING reviews become NEEDS_REVIEW; ORDER_SUBMITTING records require explicit read-only ledger reconciliation.

## Persisted stores

- **Mode A legacy paper:** `nexus/data/terminal-v691/ledger.json`, unchanged by v705. Historical balance can differ from $100K. Model = synthetic spot-referenced leveraged paper.
- **Mode B derivatives paper:** `nexus/data/v704-perp-paper/ledger.json`, inherited v704 paper format and accounting. Public perpetual order-book synthetic fills remain provisional; actual venue funding settlement is not known.
- **Mode B candidate audit:** `nexus/data/v705-institutional-execution/lifecycle.json`, appended hash-chained activity events, full-candidate-state digests, immutable original research snapshot, model text hashes and approvals.
- **Forecast journal:** `nexus/data/forecast-journal-v70/journal.json`, unchanged and separate from simulated trading P&L.
- **Committee records:** `nexus/data/committee-v70/records/`, authentic completed prompts/receipts audited by committee service.
- **Hermes session records:** managed by the existing Hermes integration; credentials/attach tickets must never be shipped in source packages.

### Idempotent order lineage

An approved Mode B candidate produces exactly one deterministic client order ID:

`v705-` + first 32 hex characters of SHA-256(candidate ID)

The v704 ledger stores the ID together with `researchLink` containing committee ID, CEO receipt, Meridian and Circuit receipts, explicit Owner paper authorisation, research evidence digest and risk-check digest. The ledger is the source of truth. On ambiguous startup/persistence outcomes, read-only reconciliation searches the complete journal, not just the last 100 UI rows. A second model request or simulated order is **never** inferred from a missing browser reply.

### Research / trade / outcome distinction

- **Research:** v70 forecast journal: direction, subjective confidence, horizon and independently settled observed market outcome when available.
- **Decision:** candidacy, model proposal, separate risk approval, deterministic risk outcome, approval count and rejection rate.
- **Simulation:** hypothetical entries/exits, realized paper P&L, still funding-unsettled and not proven executable at a venue. This is not real-market profitability.

`GET /api/v705/performance` deliberately keeps these categories separate. A long forecast correct at seven days does not prove a leveraged entry profitable.

## REST and owner controls

| API | Action | Paid calls / paper side effects |
|---|---|---|
| `GET /api/v705/status` | Read local status, both account balances separately | None |
| `GET /api/v705/readiness` | Read readiness and actual check timestamps | None |
| `GET /api/v705/accounts` | Independent wallet summary | None |
| `GET /api/v705/performance` | Research/decision/provisional paper metrics | None |
| `POST /api/v705/probe-market/:symbol` | Explicit live **read-only** public perpetual quote validation | Public network only |
| `POST /api/v705/candidates` | Owner-created Mode A or B candidate (Mode B checks public quote) | No model, no paper order |
| `GET /api/v705/candidates/:id/audit` | Persistent source/review/order/evidence audit | None |
| `POST /api/v705/candidates/:id/review` | Owner-approved Meridian then Circuit genuine Hermes turns | Up to two potentially paid calls; no paper order |
| `POST /api/v705/candidates/:id/paper` | Separately Owner-approved Mode B fictional order | No model calls, one idempotent simulated order if all checks pass |
| `POST /api/v705/candidates/:id/reconcile` | Read-only authoritative order lookup, repair lifecycle status | No paid call, no paper order |

The Owner interface is `institutional-execution-v705.html`. Original terminals and pages remain present. The Mode B chart UI remains `derivatives-terminal-v704.html` and the original spot paper UI remains `trading-terminal-v691.html`.

## Known model limitations

1. Public mark context does not include an exchange mark timestamp; observed L2 book has its own provider timestamp. Mark precision and exchange-equivalent positions are not assured.
2. L2 snapshots are not guaranteed executable depth, venue queue priority and full liquidation/stop paths cannot be reconstructed from periodic sampling.
3. Synthetic fills use documented marketable book-walk / slippage / assumed fee model; funding rates remain indicative and not settled in accounting.
4. Cross-margin and 50× Mode B manual simulation are **not** representations of a real trading account.
5. Live Hermes, live provider and actual Windows interaction require a separate Owner acceptance exercise. Offline fixture tests are not live proof.
