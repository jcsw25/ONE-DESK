# Luna Desk Studio v7.0 — Institutional Market Intelligence, Adversarial Debate & Forecast Evaluation

**Release status:** Complete cumulative source application built from **v6.9.2** (not v6.10 Telegram); new features have **offline fixture test coverage**; not independently live-tested on the Owner's Windows Hermes gateway. **Real brokerage execution remains OFF.**

## What changed and where

- `nexus/institution/marketIntelligenceV70.js`: Direct Coinbase Exchange reference ticker, public candles, L2 depth (first 12 levels), 24h stats; client-side numerical features from *closed* bars; Hyperliquid public **cross-venue** funding/OI where available; v5.8 official issuer/SEC and BLS observations where retrievable; normalized observation digests and explicit statuses. Liquidations, institutional positioning, reliable equity market quotes and corroborated current news remain **UNAVAILABLE** unless a provider actually returns validated evidence. The GDELT service produces discovery leads marked **UNVERIFIED**, not facts. This design refuses fake values.
- `nexus/institution/committeeV70.js`: **separate v7.0 research workflow**, preserving the existing historical v6.0 Hourly Meeting service without silently converting its old records. Owner submits a named agenda, acknowledges a 32-completion paid-call budget, and sees all 8 independent opening opinions, all 8 named challenges, all 8 responses, and all 8 mandatory final LONG/SHORT ballots. The final round keeps Rachel before Dimon. Authentic Hermes completion is required; an invalid ballot/challenge halts the meeting and preserves prior stage text. There is no silent paid retry or automatic paid scheduling.
- `nexus/institution/forecastJournalV70.js`: Append-only immutable forecast and outcome event collections (hash verified on read). Records each completed opening/final directional ballot, time, horizon, real reference price where available, and cited source IDs; retains records without a verified price as **UNAVAILABLE reference** (not a fake market-price outcome). Crypto outcomes settle from a Coinbase closed historical candle near target, **not** the current ticker or an assumption of an order fill. Background evaluation checks matured supported forecasts every 15 minutes while server is running. Provider or time gaps remain pending. Aggregated audit includes Wilson 95% intervals, a 30-settled-observation rank minimum, asset, horizon, model phase, volatility-regime and confidence-bucket performance. Committee consensus uses 8 actual final ballots and a single shared underlying event, not eight independent trades. No claims of positive expected net returns, calibrated odds, or paper-account attribution.
- `nexus/public/institutional-intelligence-v70.*`: New responsive dark-theme three-workspace UI: source register with provenance/status; Owner-budgeted research debate timeline and each agent's opening-to-final confidence change; prediction journal with real reported outcomes. Linked from Mission Control and the older Hourly Meeting page.
- `scripts/import-v70-history.js` / `IMPORT_V70_HISTORY.bat`: Owner-led, copy-only migration of stored conversation, meeting, research and paper-account data from the **actual previous installation**, excluding secrets/settings/tickets and never overwriting destination records. Separate migration from v6.9.2 is necessary; project ZIP deliberately excludes private runtime data.

## Distinction from existing v6.9.2 features

The v6.9.2 paper wallet, cross-margin $100,000 starting balance, leverage selection, manual market/limit order ticket, Meridian/Circuit paper workflow, social/community, Grey auditor, previous investment committee, research missions and integration modules remain in their original files. v7.0's new committee makes **research decisions only**. **No v7.0 endpoint writes into paper margin, sends a real order or changes the balance.**

## Market-data access & accuracy audit

| Research input | Direct adapter | Handling |
|---|---|---|
| Spot price | Coinbase public ticker | VERIFIED only with accepted timestamp/schema; spot reference ≠ executable fill |
| OHLCV | Coinbase candles | Past closed bars only for derived indicators; source and range recorded |
| Realized volatility | local deterministic 20-return statistic | derived, sample/period documented; annualisation assumption shown |
| Volume | Coinbase public stats | venue-only volume, cannot infer total market |
| Order book | Coinbase public L2 | first 12 levels per side in existing adapter; truncated depth noted |
| Funding / OI | public Hyperliquid info | different derivatives venue; do not equate with Coinbase spot |
| Liquidation events | no approved live source | UNAVAILABLE, not invented |
| Macro | existing v5.8 BLS reader when question matches | official observations with underlying period; not live if stale |
| News | existing GDELT discovery | UNVERIFIED headline leads; no primary-source confirmation |
| Market positioning | no approved current source | UNAVAILABLE |
| Technical indicators | deterministic closed-bar functions | SMA20/50, EMA20, RSI14, historical annualized realized vol |
| Issuer filings | v5.8 verified issuer/SEC document records | documents are verified only if matched and recorded, price remains unavailable without quote feed |

**Legacy UI caveat:** the v6.0 Hourly Meeting's agenda “required inputs” list represents *requirements*, not verified availability. A tick-decoration must not be read as source verification. The new v7.0 source register shows **observed statuses** separately and explicitly.

Market evidence hashes apply to normalized observations, **not independent raw provider-byte archives** (v5.8 retains separate raw publisher payloads for its own official records). Coinbase candles/book/stats may use the bounded caches in the existing v6.9.2 adapter; the new v7 display labels those cache policies. The legacy v6.0 checklist enumerates needed data rather than proving it was fetched.

**Paid model guardrails:** explicit 32-call confirmation per meeting; at most 64 v7 research calls per UTC day; no automatic retries or automatic paid v7 meetings. Real model costs are provider-dependent.

## Voting, research and evidence policy

Every agent **must choose LONG or SHORT** and give a 0–100% subjective confidence percentage in the opening and final rounds. There is **no abstain** option. Very weak evidence should result in a direction with low conviction, explicit uncertainty and citation gaps; it is not a 1% mathematically calibrated success probability. Agents cannot grant themselves spending/tools/order privileges. Every model response remains clearly marked as gateway-reported rather than independently provider-attested. Any missing receipt or invalid structured response blocks the research workflow rather than inventing an answer. The meeting is journalled and never auto-resumed after restart.

## Prediction scoring caveats

- Horizonte: `1–7 days` is scored at the deterministic **7-day** endpoint; `1–4 weeks` at **28 days**; `1–3 months` at **90 days**. These are deliberately set at forecast creation to avoid look-ahead selection.
- Score uses nearest accepted **closed** Coinbase hourly candle within a bounded target window; otherwise the forecast stays unverified/unsettled.
- Returns used for directional correctness are not trade returns; there is no entry slippage, funding, leverage, portfolio capital at risk, or execution cost in research scores.
- Highly overlapping research questions are correlated and should not be treated as independent statistical trials.
- Market regimes use declared crypto volatility thresholds, not a proven economic regime classifier. Equity regimes and under-sourced history remain UNKNOWN. No claim of edge or live profitability.
- The $100k paper ledger remains entirely separate from all research outcome data.

## Testing

`VERIFY_V70_RELEASE.bat` checks release hashes, existing integration checks, the new fixture suite and key existing paper/committee tests. A full Node suite can be run with `cd nexus && node --test tests\\*.test.js`. Previous v6.9.2 has five historical cross-version/environment failures. Report any new failure without hiding the original.

## Windows acceptance before promoting v7.0

1. Install v7.0 beside v6.9.2; run `VERIFY_V70_RELEASE.bat`. **Do not delete v6.9.2.**
2. Stop old server. Run `IMPORT_V70_HISTORY.bat`, inspect dry run, confirm, and verify original cross-margin wallet and conversation archives. Never copy `.owner`, API secrets, gateway tickets, or automations settings from an old installation. Set up Hermes separately.
3. Launch via `START_LUNADESK_HERMES.bat`, visit `http://127.0.0.1:3020/institutional-intelligence-v70.html`. Check one real Coinbase quote and a stale/unavailable field; run a single explicitly approved eight-person v7 committee and verify 32 actual **completed** Hermes responses, challenge attribution and unaltered positions/receipts; then inspect forecast journal after restart. These steps are **not yet evidenced by offline tests**.

## Next engineering milestones

1. Windows integration acceptance + five historical failing legacy tests triage; permission and cost-attestation review.
2. Add verified equities/market-session and liquidation providers only with licensing, timestamp rules, and source tests.
3. Evaluate longitudinal accuracy against one-agent and small-panel controls, using real forward non-overlapping observations; consider governed methodology improvements only when validated. Keep live order execution OFF.
