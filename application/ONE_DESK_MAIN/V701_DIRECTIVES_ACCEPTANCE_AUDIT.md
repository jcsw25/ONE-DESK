# Luna Desk v7.0.1 — Implementation and Acceptance Audit

**Review date:** 19 November 2026 (Sydney). **Baseline:** v7.0, itself based on v6.9.2. **Scope:** Directives 001, 002 and 003 only. **No new live trading permissions.**

## Owner-facing conclusion

All three directives are represented by implemented, callable source modules and tests, but **v7.0 was not ready to be declared fully functional**. A critical v7.0 defect meant the new committee's evidence-rich prompts often exceeded Messenger/Hermes's 6,000-character limit, so otherwise valid model calls could be rejected before reaching Hermes. Another source-preflight path could independently block prompts despite v7.0 already providing its own market-data evidence. **Both defects are corrected in this complete v7.0.1 release.**

**Current qualification:** Local source/static and fixture-based functionality validated. Live Windows Hermes 32-turn completion, real provider availability, durable migration using the Owner's local records, and eventual forecast-settlement accuracy are **not yet independently witnessed**. Do not treat offline green tests as those live acceptance gates.

## Directive 001 — Institutional Market Intelligence

**Code:** `nexus/institution/marketIntelligenceV70.js`, using approved `nexus/terminalMarketV691.js` and the v5.8 evidence service. **UI:** `nexus/public/institutional-intelligence-v70.html` and `.js`.

| Required market input | Current v7.0.1 evidence path | Honest limitation |
| --- | --- | --- |
| Current spot price | Coinbase Exchange public ticker with timestamp checks | Reference only, not executable trade fill |
| OHLCV | Coinbase public candles; open candles flagged | Latest open candle is not a completed historical return |
| Volatility/technicals | Deterministic calculations from **closed** bars | No demonstrated predictive edge; sample assumptions apply |
| Volume | Coinbase 24-hour stats | Venue-specific, invalid/missing volume is UNAVAILABLE |
| Book depth | Coinbase top 12 bid/ask levels | Truncated; not full-depth executable liquidity |
| Funding/open interest | Hyperliquid public info | Cross-venue perps, not Coinbase spot; missing values UNAVAILABLE |
| Liquidations/positioning | No approved current feed | Explicitly UNAVAILABLE |
| Macro | BLS via v5.8 | Provider-name mismatch fixed; aged report marked STALE |
| News | GDELT discovery leads | UNVERIFIED until independently checked |
| Issuer filing | Issuer and SEC via v5.8 | No invented equity market prices |

**Evidence provenance:** Each observation records field/status/market/provider/source URL, normalized-data SHA256, retrieval and observation timestamps where known, cache policy, units where available and missing reasons. Hashes of normalized summaries are not raw-provider-byte archives; the legacy official-source service separately archives its own payloads. All agents receive the same verifiable common snapshot with specialist-specific responsibilities; any unsupported claim is to be labelled as such.

**Defects corrected:** Missing funding/open-interest fields no longer parse as numerical zero. Missing volume/book integrity does not receive VERIFIED status. Historical bars are flagged open/closed. Indicator computation uses the injected observation clock. BLS official source name is recognized. A quote used for a forecast has a separate normalized quote-source digest and URL.

**Remaining acceptance:** Independently compare real live feeds against provider responses on Windows; exercise source failure, provider downtime and aged-price scenarios.

## Directive 002 — Advanced Investment Committee

**Code:** `nexus/institution/committeeV70.js`, `nexus/hermesMessaging.js`. **UI:** the Debate workspace.

**Sequence:** Eight independent LONG/SHORT opening ballots, eight substantive named challenges, eight responses, eight final LONG/SHORT ballots (32 authorized model calls). No abstention. The opening phase has no other participant's opening responses; Rachel's final position is recorded before Dimon's CEO decision. Subjective percentage is explicitly **not calibrated win probability**. Original positions, challenges, response text, final positions, evidence IDs, genuine gateway completion messages and reported receipts remain recorded. Live streamed drafts are not counted as completed.

**Critical corrections:** The specific internal Owner-authorized, research-only scheduled Hermes workflow now permits up to 35,000 characters; ordinary Messenger user messages remain capped at 6,000 characters. Its *already-retrieved* v7 market-evidence pack bypasses a second unrequested and potentially contradictory v5.8 market-information preflight. Typed source labels are required in ballots; all five methodological fields (thesis/countercase/invalidation/uncertainty/change reason) must be present. Incoming named challenges are sent to each targeted respondent; addressed/unanswered challenge status is recorded and displayed. A genuine completed vote **must** be committed to the forecast journal or the meeting blocks visibly, rather than silently finishing with missing forecasts.

**Security:** No paid auto-retries, no paid run without Owner's explicit 32-call confirmation and day cap, no Hermes privileged tools enabled for research, no brokerage or real-trading actions. False completion is never fabricated.

**Remaining acceptance:** On the Owner's Windows machine, verify gateway model/provider receipt identity, 32 actual completed replies, source quality and transcript integrity after restart. Independent adversarial reasoning quality needs outcome-based evaluation.

## Directive 003 — Agent Performance & Forecast Evaluation

**Code:** `nexus/institution/forecastJournalV70.js`. **UI:** Forecast Auditor in the new intelligence workspace.

**Supported:** Append-only forecast entries on completed opening/final ballots, spot reference and provenance, fixed horizons, source hash and citations, source-retrieved subsequent **closed Coinbase candles**, directional scoring, before/after debate pairs, per-market, horizon and volatility-heuristic cohorts, Wilson 95% intervals, minimum 30 observations before provisional ranking, same-event committee consensus and agent comparisons. Research outcome is separate from order execution, leverage, and the $100,000 cross-margin wallet.

**Corrections:** Quote-source SHA256 is stored where the adapter provides it; forecast journal failures now stop and expose the failure rather than being silently swallowed. Descriptive diagnostics flag sufficiently sampled underperforming methodologies and potential debate degradation; the Owner can create a versioned methodology proposal and approve/reject its *review*, leaving runtime agents unchanged until a separately verified change is deliberately implemented. All reviews are persisted with hashes.

**Important limits:** No mechanism automatically retrains model weights. 30 correlated forecasts do not equal 30 independent market trials. Accuracy is not profitability; neither a confidence vote nor committee agreement estimates a calibrated success probability. Equity outcomes remain unavailable without an approved equity price provider. An unverified/absent entry price prevents scoring. Data or venue outages leave forecasts pending. Some historical archive invariants depend on local disk integrity and backups rather than an independent externally signed audit service.

**Remaining acceptance:** Accumulate genuine **future** predictions; verify at least one horizon settlement after its date, compare with authentic recorded market history and reproduce confidence/accuracy summaries. Independently compare against a properly designed smaller or single-agent control before claiming multi-agent benefit.

## Automated verification (Node 22 / Linux test environment)

- v7.0.1 + v7.0 **focused unit and mocked-gateway tests: 19/19 PASSED**. Covers input provenance, rejected/stale feeds, real Hermes `converse` protocol stub with >6K trusted research prompt (ordinary chat limit preserved), refusal of a second live-source preflight, strict ballots, safe methods approvals, completed debate sequence, settlement and immutability checks.
- Full source test discovery: **746/751 passed; 5 failed**. Five are the same legacy failures present in the v6.9.2/v7.0 baseline and are **not** being hidden: `liveDesktopReadiness.test.js` (missing older demo BAT); `messaging.test.js` (Express not installed in isolated test environment); `researchHandoffsViewer.v14.test.js` (archived private research fixture missing); `step5ServerPatch.v14.test.js` and `step6bInstaller.v14.test.js` (retired v1.4 installer scripts missing). These tests need an explicit migration/retirement decision rather than fake passing test stubs.
- Browser graphical smoke testing against local loopback was **blocked by the container browser's administrator policy**. No browser pass is claimed.
- No live broker/exchange order endpoints were added. All trading stays fictional and Owner-controlled.

## Mandatory live acceptance — **do not move on before these are met**

1. **Directive 001:** Launch on Windows, confirm at least one fresh verified Coinbase market observation, one unavailable source, correctly labelled BLS metadata when available, full-source digest and one specialist-specific evidence prompt.
2. **Directive 002:** Give explicit authorization for one 32-call research-only BTC meeting. Prove each completed message came from Hermes, independent first-round opening, challengers and addressed/unanswered challenges, revised LONG/SHORT percentages, Rachel-before-Dimon order, no fabricated ballots and state persistence across restart.
3. **Directive 003:** Show 16 opening/final forecasts recorded for the eight-person session, with verified quote provenance or explicit UNAVAILABLE when not supplied. Preserve the archive over restart; only after the horizon matures can a genuine outcome, paired comparison, and scored agent performance be certified. Verify paper margin, positions and $100,000 wallet remain unchanged by research.

### Install/rollback

Extract beside—not over—v7.0 or v6.9.2. Keep private data out of release ZIP. Use `VERIFY_V701_RELEASE.bat`, then, **while both servers are stopped**, copy-only `IMPORT_V70_HISTORY.bat` from the actual previous installation, confirming no overwrite of existing data. Configure Hermes locally; keep previous installation for rollback. No credentials, private chats, tickets or saved wallet state are shipped inside this ZIP.
