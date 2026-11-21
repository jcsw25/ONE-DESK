# Luna Desk v6.2 — Confirmed Investment Decision and Prospective Paper Execution Flow

**Document status:** Implementation contract and offline test record. **Not live Windows acceptance**; exact GPT model/provider and executable broker fill capability are not attested.

## Authority and delegation

**Owner**: approves the research and scheduled-model budgets, controls whether the prospective paper desk may automatically open fictional positions, and retains ultimate permission over any future live capital and connected accounts. **No real trading permissions exist.**

**Originating specialist**: authors a real, evidence-backed initial proposal using a verified Hermes completion. Source-hash changes by themselves are **research leads**, not proven investment ideas.

**Sophia (Head of Research)**: screens value of further investigation (ESCALATE/WATCHLIST/REJECT), sources, information value and feasibility. Her quantitative triage score ranks **research attention only**, not predicted alpha.

**Rachel (CIO, preliminary)**: decides whether the dossier warrants the investment committee (APPROVE/DEFER/REJECT). Her preliminary approval authorises research, **not** a direction or trade. After debate, she synthesises all specialist arguments for the CEO.

**Alex (COO)**: writes an actual meeting brief with a market, objective, catalyst, horizon, required evidence and six relevant specialists, including risk and quant reviewers. Rachel and Dimon make eight total committee seats. Can produce an agenda, **not** vote on behalf of other agents or authorise trades.

**Committee**: participants independently establish positions from the SAME source evidence snapshot; later reviewers challenge assumptions and recorded dissent; participants submit individual authenticated LONG/SHORT ballots with subjective confidence, source references, counterarguments and invalidation conditions. Missing source coverage/gateway/ballot leaves meeting blocked or incomplete.

**Rachel (CIO synthesis)**: speaks penultimately, reconciles evidence and dissent, and recommends her direction.

**Dimon (CEO FINAL decision)**: speaks last and must issue `CEO FINAL DIRECTION: LONG` or `SHORT` and `CEO DECISION RATIONALE` in a real completed Hermes reply. His recorded final vote determines the **research direction**, even if he overrides the majority. The report preserves vote tally, dissent and a support percentage measuring support **for the final CEO direction**; subjective conviction is not a probability of return.

**Meridian (Strategy / first trading agent)**: after the CEO decision and paper-owner consent, uses an **actual Hermes reply** to propose MARKET entry, bounded stop-loss %, take-profit %, maximum hold hours and rationale. The bracket cannot change Dimon's direction. The engine refuses malformed or missing responses. Meridian is a specialist trading-desk profile outside the canonical 29-seat governance roster.

**Circuit (Execution / second trading agent)**: independently reviews the bracket, 1x exposure, assumed venue costs, liquidity and funding risks in an **actual Hermes reply**, explicitly APPROVE or BLOCK. Circuit is also outside the canonical 29-seat institutional governance roster. Neither agent has a broker API, private key or authority to execute external orders.

**Deterministic Paper Executor**: after those validated receipts, obtains a **new fresh external quote** rather than copying a past meeting quote. Rechecks all hard limits and simulates a market order with adverse slippage and fees. It then records simulated entry, units, stop, target, horizon, mark-to-market P&L, closing reason, expiry and source timestamps. No agent can overwrite deterministic P&L or force a record to appear filled.

## End-to-end sequence

1. Approved public source watch or Owner-submitted research question → opportunity record.
2. Assigned genuine specialist Hermes originator → proposed LONG/SHORT thesis, evidence gaps.
3. Sophia actual recorded screen → escalate/watchlist/reject.
4. Rachel actual recorded research prioritisation → approve/defer/reject.
5. Alex actual meeting dossier, six selected specialists + Rachel + Dimon.
6. Authorised hourly meeting (if a prepared dossier exists) or explicitly approved manual meeting; no automatic arbitrary topic rotation.
7. New official source preflight and provenance; incomplete coverage blocks model research.
8. Four blind opening theses; adversarial and risk challenges; genuine recorded ballots.
9. Rachel penultimate synthesis; Dimon ultimate evidenced decision, even against the majority.
10. Separate OWNER opt-in enables **future automatic paper simulation**, including up to two extra paid Hermes requests per eligible entry (one Meridian, one Circuit) and max 4 simulated new entries per UTC day. OFF by default.
11. An authentic CEO meeting creates a paper **candidate** (not a fill); it expires after 60 minutes. If the desk is off, sources are missing or the market isn't supported, no execution is claimed.
12. Fresh timestamped quote → Meridian's bracket proposal → Circuit's decision → second fresh quote and deterministic risk recheck → simulated 1x entry.
13. Every 30 seconds **while the local server is running**, source quotes are sampled to mark all open fictional positions. Estimated P&L is displayed with fees, estimated exit slippage and hypothetical short borrow carry.
14. First *observed* stop-loss, take-profit or time expiry triggers a fictional closing fill at the **observed quote**, not an idealised limit; adverse slippage and closing fees are charged.
15. Persist entry, individual source timestamps, actual model reply hashes and IDs, price observations, P&L and a chained event audit. Reconcile after a server restart without inventing intrapoll fills. Closed trades feed cumulative realised/net return analysis.
16. After enough closed trades and forward time, study forecast calibration, execution limitations, drawdown and risk-adjusted performance. No historical/backtest or win-rate claim is substituted for forward evidence.

## Capital and risk mechanics (v6.2)

- Fictional initial account: **USD 100,000**; no real broker connection or order transmission.
- Additional borrowed leverage **0%**, gross exposure **1.00× maximum on any individual position**. Synthetic short references hypothetical borrow financing; they cannot certify real short availability.
- Maximum 10% fictional equity notional per trade; 30% aggregate paper position gross notional; four simultaneous positions and four new entries per day.
- Maximum 0.5% of fictional account equity at the **planned stop distance**, before uncertain gap, slippage, fees and market shocks. This is not a guaranteed maximum realised loss.
- Pre-entry drawdown limit 5% and daily loss lockout 2%; all position sizes computed in deterministic code.
- Default fee assumption **10 bps each side**, entry/exit adverse slippage **5 bps each side** and synthetic short borrow cost **500 bps per annum** prorated by actual elapsed hours. All are illustrative assumptions, not independently validated venue terms.
- Stop/target percentages from Meridian constrained to 0.5–10% and 1–30%, hold duration 1 hour–30 days and no greater than the committee's horizon.
- If data are delayed, unavailable, suspicious or nonverifiable, entry and marking are withheld with a clear error. A missing quote never produces a fabricated P&L sample.

## Real-time quote coverage and caveats

**BTC, ETH, SOL, DOGE:** Coinbase Exchange "/ticker" live public reference quote. Require valid price, supported instrument, source timestamp within 90 seconds, and retrieval timestamp within 90 seconds. Coinbase API outages prevent new entries and mark updates.

**NVDA and SPY:** Finnhub authenticated quote only, requiring a separately supplied `FINNHUB_TOKEN` in the Windows process environment. Provider timestamps older than 90 seconds are **rejected**—many free stock feeds are delayed. When no truly fresh equities source is available, these markets cannot produce a forward paper position, even if the committee successfully makes a research decision. No invented data or fallback to a delayed historical bar as a current quote.

**Gold and oil:** not yet supported for prospective paper orders. Historical replay and independent research still exist.

This engine samples **every 30 seconds** (best effort), **not** every trade, and cannot observe market movements between polls or while the computer is off. A stop price may be surpassed before the next sampled quote. Stop/TP triggers, fees and fills are simulated; any actual exchange could reject or fill at a worse price. Equity-marked P&L and win-rate are **hypothetical**.

## Failure semantics / trust boundaries

- No eligible source or CEO receipt → **no candidate**.
- Authenticated CEO decision, but paper desk disabled → **pending candidate**, no model calls and no fill.
- Unsupported/late quote → **WAITING_QUOTE** or **BLOCKED**; no quote invented.
- Unparseable Meridian or Circuit answer, missing message receipt or Circuit blocks → **BLOCKED**, no order.
- If gateway/server restarts during paid agent review → **BLOCKED**, no automatic replay that might spend twice.
- If market observations are unavailable while a position is open → retain latest actual mark with **stale/unavailable** status; do not close at a fictional stop.
- Source hashes and records are checksummed; audit entries are hash-chained. A corrupted archive **fails closed**, not wiped.
- Real-money trading and broker integration are **absent**.

## Acceptance and evidence status

The v6.2 features have injected-source deterministic tests for CEO override, timing, real Hermes completion receipt gating, signed records, bracket validation, both directions, target/stop/time exits, unavailable quotes, persistence and tampering. These are **offline tests**, not evidence of real Hermes paid model calls or external provider uptime on Windows. Live Windows acceptance and a completed paper lifecycle must be observed before treating the desk as operational.
