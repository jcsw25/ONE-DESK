# ONE DESK v8.5.2 — Technical Source Audit, Implementation & Acceptance

## 1. Source audit (baseline v8.5.1)

Inspected the actual cumulative source in `nexus/institution/derivativesExecutionV705.js`, `nexus/derivativesPaperV704.js`, `nexus/tradingAgentChatV707.js`, `nexus/hermesMessaging.js`, `nexus/institution/workflowV810.js`, `nexus/public/derivatives-terminal-v704.*`, `nexus/public/trading-desk-v707.js`, `nexus/public/institutional-execution-v705.*`, `nexus/public/one-desk-v800.js`, `nexus/institution/portfolioSupervisionV709.js`, tests and Windows launch scripts.

**Confirmed defects and gaps:**

1. The trading position button **Ask Dimon** in `trading-desk-v707.js` set an input field, agent selection and focus position, but did not send a request to the backend. The user understandably observed no live response.
2. The canonical Mode B research-to-paper order bridge required TWO paid Hermes assessments: Meridian then Circuit. The `RISK_APPROVED` state from these reviews was a mandatory prerequisite for its legacy `executePaper` operation.
3. The v8.1 workflow and old execution detail page enforced the same double-reviewed path. Correcting only the Trading page would leave system-level bottlenecks intact.
4. The Hermes conversational adapter had an additional general live-source preflight even when source-classified paper-market context was already provided. A portfolio review could fail due to that unrelated preflight. The new chat call explicitly passes locally captured market context and does not misrepresent it as independently fetched news.
5. The user-selected dark teal ONE DESK shell, six primary shortcuts, separate paper accounts and autonomous evolution features must remain intact.

## 2. Changes implemented

**CEO-to-paper order pathway (Mode B only)**: A 32-turn completed committee with genuine saved receipt IDs and recorded Rachel/Dimon decisions produces a source-backed candidate via existing v705 `propose`. The new `dimonDirective(id)` spends at most one explicitly approved Hermes call to existing `Dimon`, and records the actual completed model text, receipt and immutable proposed terms. Meridian and Circuit do not provide paid approval votes. Dimon may reject the trade. The backend enforces original market/direction, maximum notional $2,500, leverage 1×–5×, stop distance 0.2%–5%, take distance 0.2%–15%, current public perpetual market digest and account reconciliation. These are **synthetic paper-policy limits**, not financial advice or proof of an edge.

**Separate fictional execution**: `executeDimonPaper` requires additional explicit Owner authorisation. It validates source freshness (including the 15-minute meeting expiry), the last reference market movement, current independent margin/risk checks and the original CEO receipt. The paper engine's `submitReviewed` accepts a second **Dimon-only** provenance contract, keeping the former dual-receipt schema valid for historical orders. Only the existing Mode B ledger creates the fictional order and fill. Its deterministic client-order ID and original-ledger uniqueness checks prohibit duplicates. The paper account is independent of Mode A and remains fictional. Any uncertain persistence is `NEEDS_REVIEW`; there is no automatic replay.

**Order quality**: The recorded Dimon stop/take zones are captured as absolute reference prices. At submission, the simulator computes the hypothetical executable book-fill and aligns the allowed stop/take percentages with the original zones. If current market movement, cap compatibility or price-path evidence cannot support the instruction, it declines rather than shifting the CEO stops silently.

**Working chat**: The position **Ask Dimon** and **Review all active trades with Dimon** buttons now dispatch `/api/trading-agent-chat-v707/message` upon explicit confirmation. Focused requests contain the actual recorded `positionId` and selected instrument, persist their user question and await a genuine completion. The chat renderer polls authoritative job/turn records. A failed or unavailable Hermes gateway is reported, not replaced with a fictional message. An independent supervisory review and paper position-management workflow remains available below the chat.

**System integration**: v8.1's coordinator now supports the new one-call CEO and separate fictional-order path. Its historic double-reviewed route is retained only for backward compatibility. Existing ONE DESK workflow controls and the original execution-details page now default to CEO orders. The canonical Mode A legacy spot-paper bridge remains untouched; it **has not been converted** to Dimon-only execution.

**Financial attribution**: New researchLinks preserve `ceoReceiptId` (board), `ceoOrderReceiptId` (Dimon executable instruction), `ownerAuthorizationId`, account, source market digest, deterministic risk digest, exact requested market/direction/size/leverage and approximate stop/take zones. ExecutionDesk metadata labels Meridian and Circuit as order-handling roles rather than independent model votes; **no fictitious agent completion record is created**.

**Design**: The ONE DESK dark-teal interface, Command Center/Research/Meeting/Messenger/Community/Trading shortcuts, v8.5 evolution and research archives are preserved. The new board order panel is in the existing derivatives trading page and is visible when embedded in ONE DESK; no additional top-level dashboard was created.

## 3. Test evidence and classification

- **Implemented**: Source code, routes, browser controls and Windows verification scripts listed above.
- **Offline tested**: Source-level new CEO integration tests including no-op without Owner authorisation, one model receipt, direction and instrument enforcement, leverage/size caps, missing receipt, NO_TRADE, ledger idempotency, restart, stale/moved source, account separation and manual vs institutional attribution.
- **Offline browser fixture tested**: Real Trading Desk frontend JavaScript mounted at desktop and mobile viewport sizes with injected REST responses. Confirmed that a click on **Ask Dimon** actually POSTs to `/message` with `agent=Dimon`, `focusPositionId`, selected market; confirmed candidate selection and CEO paper-order button endpoints. No live Hermes model or real provider responses were used.
- **LIVE VERIFIED**: **None**. This build environment did not have access to the Owner's Windows installation, configured Hermes gateway, private financial ledgers, or live browser session.
- **Pending**: A genuine Dimon completed Hermes response, correct source-context retrieval and independent risk checks on Windows, an Owner-authorised paper order entered exactly once on the actual ledger, the full in-browser chat reply and persisted data after restart.

## 4. Known limitations

- The model's JSON output may be invalid or decline to trade. Such a result is recorded as `NEEDS_REVIEW` or `NO_TRADE`; no retry is initiated automatically.
- The current primary CEO order process supports **Mode B derivatives paper**. Mode A retains its historical bridge, and manual orders remain independently Owner-attributed.
- Additional actual Gemini/OpenAI/provider/Hermes interaction validation is not established by offline fixtures. Gateway configuration alone does not prove working completions.
- No real exchange equivalent: hypothetical order-book walks, incomplete market paths, provisional funding and no real broker execution.
- The five historical full-suite failures inherited from v8.5.1 remain documented; none is concealed or fixed with fabricated fixtures.
- A new Dimon order requires a genuine paid-capable Hermes completion following the original board conclusion because earlier committee votes contain direction/confidence but **do not have required executable size/leverage/stop/take terms**. There is deliberately no fabricated translation of a bare LONG/SHORT vote into a financial order.
- Broker credentials, exchange routes and wallet signing remain absent.

## 5. Recovery, upgrade and rollback

1. Keep your existing ONE DESK v8.5.1 installation and independent backup of both paper account ledgers and historical research files.
2. Extract the v8.5.2 full application **next to** the previous installation; do not replace the old directory in place.
3. Run `VERIFY_V852_RELEASE.bat`; only after successful verification run `IMPORT_V852_HISTORY.bat` with both app servers closed. The importer dry-runs, copies only absent user history, excludes credentials and never rewrites an existing destination record.
4. Launch `START_ONE_DESK_V852.bat`. Open `http://127.0.0.1:3020/one-desk.html#trading`. Run `RUN_WINDOWS_V852_ACCEPTANCE.bat` for read-only HTTP checks. **No paid Hermes call or fictional order is initiated by verification scripts**.
5. To check the fix, use a very small existing fictional position, click **Ask Dimon**, approve ONE potential model charge and verify the saved response and model receipt appear. For a board decision, request CEO order terms and separately approve one small fictional order if comfortable; inspect `/api/v705/candidates/{id}/audit` and original ledger.
6. Stop the new server and restart the unchanged earlier directory to roll back. Historical records already copied into the new folder do not modify the old one. Any new v8.5.2-generated paper operations remain exclusive to the new installation's copy and must be reconciled before any later upgrade; never merge financial journals by overwriting.
