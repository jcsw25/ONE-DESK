# LD-MASTER-001 v1.2 — v1.8 milestone review and acceptance record

**Release:** Luna Desk Studio 1.8, five-asset Trading Desk. **Date:** 18 November 2026.
**Normative source:** `../../reference/LD-MASTER-001_v1.2.md` in the release ZIP; original Stage 0–10 obligations preserved in the cumulative prior project and not superseded here.

This is a **development release candidate**, not an installation of an independently certified autonomous trading firm. Source implementation and tested acceptance are different states. No live exchange execution, wallet connection, key handling, trade sign-off, or unattended trading is authorised or implemented.

## v1.8 delivered source components

1. Premium 5-asset Trading Desk, with prominent top-right navigation in Mission Control and Community. Each of S&P 500, BTC, gold, WTI oil and NVIDIA has its own clear instrument definition, scenario/driver framework, real-reference quote diagnostic, source links, RSS headlines, calculation service, TradingView embedded chart, factual caveats, specialist analyst report slots, Owner notes and paper view. S&P index is not an orderable asset; GC=F and CL=F are futures references, not spot gold or oil; BTC is Coinbase spot reference; NVDA is common equity.
2. Two **new provisional desk specialist roles**: Meridian (strategy/macro/quant hypothesis) and Circuit (execution/venue risk). Each can be invoked by explicit Owner click, then creates an isolated GPT/Hermes research session with no tools and no trading capabilities, saves only returned model text/receipt. Their presence is **not an amendment to the canonical signed 29-seat institutional registry**. They are not preexisting Hermes Desktop bots and no fabricated conversations were inserted.
3. Hyperliquid public API *read-only* market discovery (`POST /info` for native and all publicly enumerated builder DEXes (bounded at 60)); visible comparison with MetaMask + protocol-specific DEX and a traditional broker API. Hyperliquid signed `/exchange` order API deliberately **not implemented**.
4. Deterministic manual **fictional-paper** order simulator: opt-in toggle, quote freshness guard, per-order USD caps, exposure guard, daily realised-loss limit, fixed modelled fee and slippage, chain-linked local event history. No LLM route can place a paper order; Owner uses the paper form with explicit acknowledgement. This paper journal does not prove fills, executable prices, capital adequacy or strategy profitability.
5. Current legacy v1.7 Community, 28-agent group chat and Strategy Laboratory preserved. Six-stage pilot not resumed.

## Honest H-gate status

| Master gate | Status | Remaining acceptance criteria |
|---|---|---|
| H0 freeze / backup / rollback | **PARTIAL** | Restore-test real Owner Windows `.owner`, runtime histories and signed governance ledger; verify fingerprints and migration before MAIN replacement |
| H1A Hermes gateway | **WINDOWS CONNECTIVITY OBSERVED** (prior owner-provided result) | Reconfirm under this candidate, with upgraded gateway tool policy |
| H1B approved GPT provider/model | **PARTIAL** | Hermes Desktop selected OpenAI API GPT in screenshot; request receipt/budget tests not independently attested |
| H1C actual GPT tool execution and recovery | **PARTIAL** | User demonstrated tool activity on NVIDIA annual report; persistent artifact/resume, forbidden action, outage, and full official transport evidence remain open |
| H2 authenticated authoritative research worker | **PENDING** | Canonical assignment/session/evidence mapping, idempotent admissions, owner-authenticated mutations, signed artifacts, bounded error recovery |
| H3 pre-registered quality comparison | **PENDING** | Baseline head-to-head, factual scoring, reliability, tool receipts, injection evaluation, cost, repeatability and Owner go/no-go |
| H4 institutional rollout | **PARTIAL SOURCE ONLY** | 28-person social fanout and 29-seat reference exist, but all live Windows agent identity, role separation, permission and conversation checks not accepted; two desk pilots not registry seats |
| H5 Strategy Laboratory | **EARLY SOURCE BASELINE** | Multi-strategy immutable datasets, independent reruns, leakage controls, robust walk-forward, multiple regimes, experiment review/permissions |
| H6 paper-trading desk | **INITIAL MANUAL SIMULATOR IMPLEMENTED** | Realistic exchange feeds, partial fills, broker-reconciled simulated orders, funding/margin rules, trade lifecycle, risk-engine separation, multi-day prospective performance validation |
| Live autonomous execution | **OFF / OUTSIDE CURRENT AUTHORITY** | Separate future authorisation and deterministic executor review, broker account testnet pilot, OS-level isolation, legal/access and wallet security evaluation. Never implied by a report or UI button |

## Legacy Stage 0–10 and 4.5 preservation

| Stage | Status note |
|---|---|
| 0 — Actual history / honesty | Existing history and explicit provenance behavior retained; Windows test pending. |
| 1 — Signed ledger / permissions | Existing governance source preserved; new paper event hashes are **not** signed governance receipts. Trust boundary incomplete. |
| 2 — Automated data pipeline | Existing source retained; five new public reference feeds and RSS, not licensed production feeds. |
| 3 — Asset graph | Existing scaffolding, not accepted as a comprehensive verified source graph. |
| 4 — Recommendation / Owner choice | Existing source retained; no automatic LLM-to-order conversion. |
| 4.5 — Premium UI | Premium Studio and new Trading Desk implemented and visually QA-reviewed with **mock-only** screenshots, not Windows accepted. |
| 5 — Warden | Prior code retained; independent live governance due-process work incomplete. |
| 6 — Independent Officer Hale | Role separation preserved; no new joint room or shared profile access; OS identity and ACL certification pending. |
| 7 — Mission Control operational governance | Observability inherited; some statuses need runtime source verification and remediation checks. |
| 8 — Appeals / restoration | Partial inherited; new Trading Desk does not alter this requirement. |
| 9 — KPIs / executive briefing | Prior source partly present; scheduled New York close reports with delivered evidence not verified. |
| 10 — Integrity/adversarial E2E | 23/23 Trading Desk targeted tests passed (18 core + 5 route); wider historic regression 11 failures, Windows/integration tests still outstanding. |

## Recommended disciplined next development milestones

**A. Accept v1.8 on Windows:** validate sources, install dependencies, actual server startup, TradingView widget access, five source freshness states, forum / group chat and Hermes consent flow in isolated candidate; preserve MAIN untouched.

**B. Restore H2/H3 gates:** canonical signed task integration, actual Hermes source/tool receipts, authenticated Owner-control API, observed provider request billing and denial/outage testing, pre-registered competing research baseline. Do not imply that v1.8 desk commentary makes H2/H3 complete.

**C. Establish venue/testnet planning:** compare actual instrument listings with primary docs, choose testnet account architecture without storing any real wallet keys, design deterministic pre-trade risk, authentication, audit and reconciliation as separately approved future work. Review legal access and derivatives risk before progressing.

## Operational invariants

- Network-sourced news and quotes are subject to latency, outage and independent entitlement checks; if unavailable, display failure rather than synthetic fallback.
- No model-generated posts, recommendations, trades, live balances or fills are created without actual observed execution.
- No private keys, wallet seed phrases, `.owner` credentials, Officer files or personal account state in release ZIP or model prompts.
- No market-specific claims of profitability, predictive advantage or live execution authority.
- Do not merge this candidate over real `LunaDesk_MAIN`; staged migration needs separate backup and acceptance.
- Screenshots in `PREVIEW/` are labelled **VISUAL QA FIXTURE; NOT LIVE** and must not be represented as real market data or agent research.

### Dossier and venue-retrieval refinement

- The five asset pages now include distinct structured research data, risk, catalyst and scenario frameworks rather than a shared generic paragraph. These are **static methodology** until independent model/tool evidence and fresh primary-source data are ingested.
- Native and HIP-3 market discovery now uses official `perpDexs` and `allPerpMetas` in two read-only public calls, instead of assuming an `xyz` builder name. Returns coverage counts, source time, exact ticker and warnings. Market names are not instrument-equivalence verification.
- These changes improve the analysis user experience but do not advance the H2 canonical task/evidence gate or authorise any real-money execution.
