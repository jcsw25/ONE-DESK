# Luna Desk v6.1 — Research Origination & Investment Selection

## What changed compared with v6.0

**Previously:** every authorised hour the committee chose one of four hardcoded topics. There was no independently evidenced recommendation from an originating analyst, no Research-head screening or CIO ranking decision, and no link between the original source lead, the eventual meeting and a future outcomes register.

**Now:** an approved public-source watch and Owner proposal form feed a durable, scored opportunity queue. In a separately authorised Hermes research review, the assigned **originating specialist** writes a real proposal, **Sophia** independently decides whether to escalate it, **Rachel** decides whether it warrants portfolio-level committee attention, and **Alex** drafts a six-specialist + Dimon + Rachel dossier. Every stage records an actual completed Hermes reply and message identifier. No silent fallback to fabricated approvals. The **automatic hourly committee no longer rotates static topics**: it selects the highest-ranked prepared dossier younger than 24 hours and, if none is ready, skips that hour with **zero paid model calls**. A manually selected legacy meeting remains possible with explicit Owner confirmation.

### 1. Source Watch and Owner submissions

- Approved watchlist for v6.1 consists of four source questions covering **NVDA, BTC and SPY**. On-demand scan uses v5.8 allowlisted primary-source adapters. An opt-in *public-source-only* timer can check about once per hour while the local application is running.
- Source-watch output is identified as **automatic source-delta candidate**. A changed document hash is a lead worth checking, not proof of alpha, a timely catalyst or an agent recommendation. Repeat identical hashes are deduplicated. An initial scan establishes a baseline and may create candidates from already-known documents; these must be reviewed before attention is earned.
- The Owner can submit a specific question, horizon and catalyst. v6.1 supports NVDA/BTC/SPY as committee instruments because these have predefined source coverage and a compatible existing meeting protocol. Do not mislabel coverage for other markets.
- New proposals are **unreviewed** until source preflight succeeds; stale/partial/unavailable evidence blocks model review.

### 2. Triage score

A deterministic 0–100 maximum score ranks **attention to research**, not expected profit, probability of success or trading certainty. Separate factors: source quality (20), source-corroborated catalyst (20), portfolio relevance (15; **0 while actual exposures unknown**), question specificity (15), timeliness (10), research feasibility (10), source novelty (10). Each score has a saved breakdown, evidence-as-of date and warnings. The score is supplemental: **no algorithm pretends to replace Sophia and Rachel's authorised opinions**. A high score alone cannot schedule a meeting.

### 3. Real, serial Hermes review

With explicit Owner agreement for **up to four paid requests per proposed review** and six proposals/day budget limit:

1. **Assigned specialist** (e.g. Isabel for NVDA, Delta for BTC, Lucas for SPY) produces a specific, source-bounded LONG/SHORT *research lean*, gaps and an actual Hermes receipt.
2. **Sophia**, Head of Research, sees the actual opening idea and gives `ESCALATE`, `WATCHLIST` or `REJECT` with rationale. Rejected/watchlisted items stop; no call to Rachel or Alex.
3. **Rachel**, CIO, sees Sophia's review and gives `APPROVE`, `DEFER` or `REJECT` based on portfolio relevance, urgency, conflicting evidence and information value. Deferred/rejected items stop; no call to Alex.
4. **Alex**, COO, drafts the meeting question, required evidence, agenda and **exactly six approved distinct specialists**, including at least one risk role and one quantitative challenger. Dimon and Rachel complete the eight-seat committee. Malformed rosters or missing actual completions produce a visible error, not a manufactured dossier.

All external texts are treated as untrusted data; agent outputs are *recommendations*, not permissions. Future risk/trading decisions remain subject to separate Owner and deterministic controls. The source pack is retrieved again by the committee for freshness and will block a meeting if it has become unavailable.

### 4. Hourly scheduler and debate

- The new pipeline is injected into the v6.0 committee engine. **The old static agenda rotation is removed from actual v6.1 scheduled meetings.** Hourly meetings only run against a selected, prepared and unexpired queued dossier. Missing proposals mean no paid meeting.
- The existing Owner-selected **2/4/8/12/24 scheduled-meetings-per-day** limits and explicit confirmations remain. Manual meetings require separate consent; the 28-seat full council remains a separately approved cost.
- The existing v6.0 blind first-round, adversarial review, CEO/CIO synthesis, verified ballots, deterministic decision and zero-borrowed-leverage policy are retained. The archived meeting now references its originating proposal, the screening authority and evidence hashes.
- Upon a completed meeting, the proposal is linked once to the record. A failed or interrupted meeting is marked for review rather than automatically replaying paid calls.

### 5. Forward outcome register

- Each genuinely completed LONG/SHORT committee research record creates an auditable forward hypothesis containing source hashes, subjective conviction, vote agreement and research horizon.
- A starting spot-reference price is captured **only if** the original meeting input actually contains a verified Coinbase quote. Without it, status is `NO_VERIFIED_STARTING_PRICE` and performance is unscorable rather than invented.
- For **BTC only** in this release, an explicit Owner action can retrieve a fresh later Coinbase reference, older than five minutes after the original sample, and compute raw directional *reference-price movement*. It is **not** a net or executable P&L calculation; no funding fees, stops, spreads or live positions are assumed. Equity and SPY outcome scoring awaits licensed reliable quotes.
- Future releases must extend validated price history, investment benchmark comparisons, live forward-paper fills, confidence calibration and experimental significance tests before claiming alpha.

### 6. Persistence, access, compatibility

- Versioned checksummed records stored under `nexus/data/research-origination-v61`. Checksum validates local consistency, **not** who published a source or who actually responded beyond an integration receipt. Bad records fail closed; existing private histories from earlier versions aren't bundled.
- Owner actions use the existing loopback-only HTTP boundary. No unrestricted URL fetching, broker keys, trade permissions, fake news or automatic paid model discovery.
- Direct Messaging/Hermes, v5.8 Live Intelligence and existing v6.0 meeting archives are preserved. Old v5.9 schedule remains off.
- Source-watch checks take place only while Windows/Node is running. No background task is promised when the application is closed. Currently supported source coverage is **not comprehensive live market data**.
- Legacy v6.0 manual static agendas remain available for Owner-directed research, but actual **automatic** selection is now sourced from approved proposals.

### 7. Known acceptance and release gates

Offline unit/integration tests cover scoring, approvals, malformed replies, actual role turns, saving/restart checks, source failure, automatic-skip, committee record linking and no-trade outcome restrictions. Remaining tests for installation-dependent external source coverage, Windows launch, actual model provider identity, live Hermes receipts, real source freshness, source-licensing and complete return calibration require actual deployment evidence. **No live broker trading.**

**Master alignment:** LD-MASTER-001 v1.2 and approved organisation v1.3; distinct authority of originating specialists, Sophia, Rachel, Alex, CEO Dimon and independent risk/quant reviewers; Owner-governed spending; permanent evidence; decision outcomes recorded but not yet validated as forecasts.
