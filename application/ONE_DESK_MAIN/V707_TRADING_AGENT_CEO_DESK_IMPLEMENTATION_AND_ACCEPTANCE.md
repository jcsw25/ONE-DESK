# Luna Desk v7.0.7 — Trading Agents & CEO Command Desk

## Purpose and implementation

A cumulative UI/interaction upgrade on verified source lineage v7.0.6. The new primary Trading page places **Meridian, Circuit and Dimon** alongside the derivatives order ticket and charts. The application maintains its independent original Mode A paper account and derivatives Mode B account. **No live broker/exchange execution** is implemented.

### Direct communication

- Owner chooses Meridian, Circuit, Dimon, both trading agents, or all three for direct research conversation in the Trading terminal. Each message requires explicit approval of the relevant number of potentially billed Hermes turns. Messages are sent through the existing `hermesMessaging.converse` authenticated-gateway workflow, with `safeResearchOnly` and recorded completed-event receipt IDs. Missing completions are never displayed as agent replies.
- The chat is persisted with an append-only hash-linked event journal and a signed-in-app state digest (hashes detect accidental disk tampering but are **not provider-signed attestations**). A restart during an unresolved paid call changes status to NEEDS_REVIEW; no automatic paid retries.
- **Dimon's CEO review:** server reads its own actual Mode B and Mode A paper-account summaries, full active position inventory, orders, unrealized paper P&L, initial margins, stop/take levels, simulated fee assumptions, source timestamps, origin/research links, and recent closed results. The relevant selected symbol/timeframe and derived indicator state are fetched from the public provider if available. Dimon can **review/re-evaluate** all active trades or a selected trade without executing an order. If the provider is unavailable or information is stale, the context explicitly states unavailable; it cannot invent prices.
- Dimon receives a **server-derived context snapshot**; no model can literally see all on-screen pixels or external browser tabs. Financial facts come from source-of-record server services, not user-editable page content. The Owner can inspect exactly what the server exposes using the read-only context view, without a paid model call.

### Manual versus agent orders

- Every derivatives order and open position has **Origin: MANUAL · OWNER** versus **AGENT · MERIDIAN + CIRCUIT** using the durable derivatives ledger `source` and `researchLink` records. The origin appears in the orders table, positions table, closed-trade history, and a manual/agent order counter. Owner-originated trades never inherit fabricated committee or agent receipt references.
- Agent paper fills retain the original Owner mandate ID, Meridian completed receipt ID, Circuit completed receipt ID, source digest, risk digest and local paper order ID. Source-of-record links do **not** imply a live exchange execution.
- The order ticket remains a **separate manual action** and does not require the investment committee or agent chat.

### One instruction to a fictional trade

- The new chat has a separate **One-shot paper trade** mode: Owner enters a bounded request, sets maximum fictional notional (USD 25–2,500) and max agent leverage (1–5×), separately approves two potentially paid model calls and one fictional order, and confirms the summary.
- Meridian must return a strict trade proposal or NO_TRADE; Circuit then independently APPROVES or BLOCKS; a deterministic risk check validates account reconciliation, contract specifications, book freshness, available cross-margin and existing exposure. Only then can the Mode B derivatives simulator record **one** fictional paper order, with deterministic idempotent client order ID.
- Agent maximum 5× remains distinct from the manual 50× control. The app will not silently execute real-money trades, and Dimon cannot bypass Circuit or place an order from research chat.
- This chat mandate does not pretend to originate from a committee; its provenance is `OWNER_DIRECT_CHAT_NO_COMMITTEE`.

### Visual and workflow upgrade

- Elevated responsive professional dark trading desk with chart, paper-account risk summaries, manual ticket, three-person AI chat, a read-only server context inspector, activity audit, agent/owner origin labels, per-position estimated paper P&L and clear synthetic-execution disclaimers.
- 'Review all active trades with Dimon' and row-specific 'Ask Dimon' pre-fill a question **without initiating a paid model call**; the Owner approves before sending. The question and the corresponding timestamped server context become inputs to the actual Hermes gateway.
- No new unrelated workspaces. All existing HTML chart functions and manual paper controls remain in place.

## Tests, scope and limitations

- Offline v7.0.7 feature tests: 8/8 passed, including Dimon with live-source-shaped fixture context from BOTH paper accounts, three-agent chat, independent paper mandates, manual-vs-agent source labels, Circuit veto, disconnect safety, explicit permissions and client-order idempotency.
- Selected existing regressions passed. Full historical Node suite after a legitimate restored descriptive HTML title: **854/859 passed** (five existing unresolved historical test failures; see below).
- `scripts/integration-audit.js` passes. HTML and JavaScript source parsing have been verified.
- Remaining historical suite failures: `liveDesktopReadiness.test.js`, `messaging.test.js`, `researchHandoffsViewer.v14.test.js`, `step5ServerPatch.v14.test.js`, `step6bInstaller.v14.test.js`. Do not claim full regression success.
- **PENDING:** Real Windows browser functional and responsive acceptance, genuine Hermes gateway messages from all three agents, real public market-data access, protected runtime-state migration, full paper-account reconciliation and live order placement. Offline authenticated-looking fixtures are not real model completions. This release is **not production-certified**.
- Chat questions and agent mandates can incur provider/API costs and are off until separately approved. Model-generated commentary cannot directly bypass simulated account controls.
- The Mode B market feed is a public Hyperliquid derivatives reference. Order fills, fees and funding remain simulated; the account is entirely fictional and separate from Mode A. Nothing in this release establishes profitable live trading or reliable predictions.

## Offline installation and acceptance

1. Extract the COMPLETE ZIP into a new folder; back up v7.0.6.
2. Run `VERIFY_V707_RELEASE.bat`. This verifies all file hashes, integration audit and focused automated tests.
3. Shut down old and new servers. Back up both paper ledgers and conversations. Run `IMPORT_V707_HISTORY.bat` for a copy-only dry-run and approve migration after checking both balances/positions; credentials are never imported.
4. Start `START_LUNADESK_HERMES.bat`. Open `http://127.0.0.1:3020/derivatives-terminal-v704.html`.
5. Run `RUN_WINDOWS_V707_ACCEPTANCE.bat` to exercise **read-only** endpoint checks; this does **not** initiate paid Gemini/Hermes calls or paper orders.
6. Verify the chart is rendering actual provider candles, all manual controls work, and orders/positions display origin badges and P&L. Inspect the server-derived context without spending on a model call.
7. Independently authorise one paid **Dimon** review; confirm that Dimon cites the actual active trade IDs and account values, and missing data is marked unknown. Then approve only a small paper order in separate one-shot mode if desired and verify Meridian/Circuit receipts and a single order in the Mode B paper ledger.
8. Restart the local server. Confirm the journal persists, no paid requests repeat, manual versus agent origins are unchanged, both account balances reconcile, and paper trading remains safely gated.

Rollback: Stop v7.0.7 and restart the saved, original v7.0.6 folder with unchanged local data. Do not overwrite the old ledger or alter the private Hermes credential store.
