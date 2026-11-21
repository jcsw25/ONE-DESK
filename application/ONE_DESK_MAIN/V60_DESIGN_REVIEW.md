# Luna Desk 6.0 — Investment Committee Design Review and Master-Plan Alignment

**Reviewed against:** LD-MASTER-001 v1.2, approved organisational reconciliation v1.3, live-evidence module v5.8, and the actual v5.9 meeting backend and page.
**Status:** v6.0 implemented and offline unit-tested; Windows/Hermes and external data acceptance remain separate.

## A. What was strong in v5.9

The prior build did enforce actual Hermes-completed statements, source preflight, a voting ledger, an hourly scheduler, Owner cost acknowledgement and historical meeting archives. It also respected the current Dimon CEO / Rachel CIO hierarchy and excluded Hale from normal shared council meetings. The new polished boardroom was a useful presentation starting point.

## B. Structural weaknesses corrected in v6.0

1. **Premature polling and herding.** v5.9 generally passed the prior speaker's answer to the next model; this can encourage agreement and amplify early mistakes. v6.0 introduces a blind first round of four specialists, without earlier within-meeting answers, followed by adversarial challenges and leadership synthesis. A fresh per-meeting Hermione/Hermes message directory also avoids carrying the preceding committee's entire conversation transcript into a supposed new independent ballot. Institutional shared research memory is not deleted.
2. **The research question lacked an investment mandate.** v6.0 records a market, catalyst, horizon, approved agenda, minimum source inputs, selected participants, Owner directive (optional) and meeting initiation type. Automatic hourly meetings rotate through four preapproved market mandates; Owner-chosen agenda/directive affects separately confirmed manual meetings.
3. **Model-written leverage was mistaken for quantitative sizing.** v5.9 aggregated the agents' suggested percentages into an apparently quantitative borrowing proposal without verified portfolio/stop/volatility data. v6.0 removes that authority entirely. The deterministic risk layer explicitly returns **0% additional borrowed leverage** until independent price, stops, volatility, liquidity, costs, existing exposures and an Owner risk budget exist. These are not implicitly supplied by the user or an LLM.
4. **Opaque confidence.** The earlier figure averaged agent opinions and directional agreement, which could look like a calibrated win probability. v6.0 provides a plainly labelled **unvalidated opinion-conviction index** with a documented deterministic rubric based on support votes, recorded subjective confidence, citation coverage, and documentary readiness. It is never described as an actual success probability.
5. **Weak minimum-input disclosure.** v6.0 records source count, publication/retrieval timestamps, source IDs/hashes, verified documentary coverage, quote availability, missing volatility, borrow costs, exposure, stop and other prerequisite information. A dated official document is not confused with a tradable market quote.
6. **Unstructured deliberation.** v6.0 makes stage boundaries visible: (1) official-source preflight, (2) blind first-round opinions, (3) adversarial and risk challenge, (4) Dimon/Rachel review, (5) deterministic ballot and risk summary.
7. **Dissent was not decision-grade.** Every completed ballot now has an explicit directional lean, subjective confidence, thesis, strongest countercase, invalidation, horizon, uncertainty and valid source IDs where cited. The CIO conclusion and dissent remain in the authentic archived text. The system never rewords missing responses as votes.
8. **Insufficient budget limits.** The older schedule could make 192 hourly model calls/day plus full-council meetings. v6.0 defaults to four eight-agent **automatic** meetings per Sydney calendar day (32 potential paid calls), with deliberate choices of 2/4/8/12/24 meetings/day. Full council always requires separate confirmation for its 28 calls, stays inside the fixed total call cap and never runs automatically. Model calls may incur API charges.
9. **No prior-decision continuity.** v6.0 records a pointer to the latest earlier completed hypothesis on the same market, including earlier stance, conviction, as-of time and source hashes, as historical context rather than proof of forecast accuracy.
10. **Insufficiently explained outcomes.** The decision page now distinguishes LONG/SHORT research lean, independently recorded vote breakdown, non-calibrated conviction, strongest countercase, specific invalidation, documentary quality, current reference quote (if available), missing input list and leverage/risk rejection.
11. **Old/new scheduling collision.** Only v6.0's new scheduler runs by default. The v5.9 API and page are preserved for legacy history/diagnostics but their automatic scheduler is not started. The older 14-seat Ollama meeting scheduler also remains disabled by default.
12. **Presentation polish.** The v6.0 meeting route now includes a cinematic but restrained eight-seat boardroom, sequential stage strip, observed speaker lighting, live turn archive, participant ballot badges, compact evidence source register, risk scorecard and decision archive. Reduced-motion and mobile layouts are supported. No animation fabricates a model reply.
13. **Fail-closed research discipline.** Missing required official data, an unavailable Hermes gateway, incomplete model completions, failed participants or malformed voting lines create visible blocked/needs-review records. A valid, fully supported completed meeting returns a directional LONG or SHORT **hypothesis**. The app refuses to invent a directional verdict when it cannot establish even the prerequisite evidence.
14. **Source integrity and security.** Evidence is restricted to the v5.8 allowlisted live-source adapters. Model opinions are marked unverified. Raw source claims cannot grant credentials, new tools, permissions or broker authority. Meeting records are checksummed (tamper-evident for accidental/local edits, not independent authentication).

## C. How this advances the broader master plan

- **H0 / governance:** complete cumulative release, no bundled personal chats/secrets, no broker execution, source integrity manifest, Owner-authorised scheduled spending.
- **H1/H2 / genuine GPT/Hermes pilot:** real Hermes-completed messages are mandatory. A model name or completion receipt does not independently certify the approved GPT provider or actual tool compatibility. Remaining verification gates stay open.
- **H3 / evidence-based quality:** structured recorded votes, citations, countercases and hypotheses create testable meeting artifacts. The subjective conviction score requires later empirical calibration.
- **H4 / role rollout:** standard eight-seat agendas invite relevant specialists; all 28 normal agents remain eligible for a separately confirmed full council. The isolated Officer Hale is never included.
- **H5 / Strategy Laboratory:** hypotheses, time horizons, source hashes and invalidations provide input for a future deterministic, out-of-sample strategy test. A meeting itself does not prove an edge.
- **H6 / paper-trading controls:** deterministic market data/risk gate blocks borrowed leverage until independently sufficient inputs are present. No broker order, API key, portfolio transfer, or production approval occurs.

**Deviation note:** Master v1.2 originally imposed a feature-development freeze pending H2/H3 pilot approval. The Owner later explicitly commissioned the v5.9/v6.0 committee feature. This release implements that requested research workflow but does **not** certify H2/H3 completion or reinterpret the original approval gate.

## D. Important remaining gaps

- The v5.8 external data sources and Hermes Windows integration have not yet passed live v5.8/v6.0 acceptance on the Owner's computer. Availability and source timing vary.
- The source layer has no validated intraday US-equity execution feed, portfolio holdings, futures-depth/derivatives book, stop-loss calibration, realistic margin costs or independent volatility series in this new committee workflow. Hence borrowed leverage remains **0%**. This is intentional honesty, not a strategy conclusion.
- A ballot is a *model-produced viewpoint*, not a trained portfolio manager's expertise. Committee conviction is not an observed win rate; no market performance has been demonstrated.
- Meeting records are per local installation. Installing v6.0 into a new folder will not automatically migrate the old application's private chats and archives. Preserve previous folders and backups.
- Scheduled meetings run only while Luna Desk and Hermes are up; no cloud background jobs and no automatic catch-up. Manual full-council work can be costly/slow.
- Local Owner controls are based on a loopback/local-interface contract plus explicit confirmation; they are not a hardened multiuser authentication perimeter. Treat the Windows computer and local process trust boundary accordingly.
- The independent first round prevents **within-meeting** peer-message contamination but cannot prove independent training or complete informational isolation from shared institutional context.

## E. Acceptance criteria for a real deployment

1. `VERIFY_RELEASE.bat` must pass and the server must display v6.0, not an old app on port 3020.
2. `RUN_WINDOWS_V60_ACCEPTANCE.bat` must confirm read-only UI and local status without issuing paid model calls.
3. The Owner explicitly enables a bounded meeting budget; scheduled meetings at a future top-of-hour must occur once, with no catch-up.
4. A live NVIDIA or BTC meeting must retrieve real, timely primary-source evidence; record all eight authentic Hermes responses, with source citations and specialist dissent. The app must expose any missing/dated inputs.
5. All eight ballots must parse from actual completed responses and yield a recorded LONG/SHORT research lean plus conditional/risk-rejected leverage percentage. An unavailable source must block before inference, not create fake facts.
6. The meeting report must survive browser refresh and a controlled Windows restart; previous v5.9 archives must remain unmodified.
7. Before declaring an institutional-quality market recommendation, independently verify the exact model/provider, tool traces, costs, citation correctness and a held-out research benchmark corpus. No real-money trading is authorised.
