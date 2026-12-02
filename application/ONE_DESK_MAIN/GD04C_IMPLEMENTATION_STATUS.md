# ONE DESK — JARVIS GD04-C / Directive 024-C

**Release classification:** Additive, cumulative SOURCE-LEVEL DEVELOPMENT CANDIDATE. **Not a full 024-C acceptance or a verified live research institution.**

**Starting point:** the complete cumulative GD04 archive supplied in the same ChatGPT working environment. The inherited 022/024 and original V830, Hermes, JARVIS, committee, Hale, synthetic-paper controls, and historical backups are preserved.

## What was actually implemented in this new development iteration

1. **Watchlist in ONE DESK left navigation** between Research Committee and Hourly Meeting Room. It is embedded within the original unified shell, not a second application. New page: `/watchlist-v024c.html`.
2. **Persistent opportunity intelligence pipeline:** new `nexus/institution/watchlistV024C.js` persists research leads, source references, independent CEO/CIO reviews, approval receipts, state transitions and a SHA-256 chained event journal. It survives restart. An attributed headline is labelled `ATTRIBUTED_ONLY_NOT_VERIFIED`—not a verified company fact.
3. **15-minute public-news discovery cadence:** a real Node interval can process up to ten operator-configured HTTPS RSS/Atom feeds, up to eight headlines from each per cycle, deduplicate and retain scan outcomes. Zero-feed cycles are reported `NO_FEEDS_CONFIGURED` rather than pretending market surveillance is running. **A public feed discovery cycle is NOT proof Rachel and Diamond personally analyzed its articles.** No external feeds are preconfigured in the package.
4. **Existing Hermes, not fabricated leadership messages:** Rachel and existing CEO `Dimon` (the Owner's current label “Diamond”) can each produce an independent 100-point assessment on a lead via the existing V830 Hermes adapter. A finite, explicitly accepted Owner mandate is required for spending, and is disabled on each restart. Dispatch intent is recorded before every potentially paid call; only an observed receipt-backed completion can be admitted as a review. If delivery or parsing is uncertain, the attempt becomes NEEDS_REVIEW and is never automatically resent.
5. **Hard cap of three research slots, unanimous approval:** no slot may be activated without both independent leader approvals, their receipt IDs, source-linked reasoning, and at least two publisher origins among cited source leads. Activation creates a **GD04 Research Room intake** linked to the Watchlist; this does not itself dispatch a live specialist, schedule a committee or authorize trading. Fourth case promotion is rejected. Valid meeting completion must be linked to this exact research case; the legacy V70 meeting journal does not yet provide that case link.
6. **Native one-on-one and group chat:** the Watchlist opens the existing authenticated Messenger in Rachel, Dimon, or a dedicated persisted two-member group. It reuses existing Messenger endpoints and model execution; no fabricated replies. The group is created only when the Owner clicks the joint-chat button.
7. **Deeper desk inspection:** the existing Living Research Room agent inspector now shows an execution/assignment origin, actual model-completion timestamp where recorded, a direct existing Messenger link, and an Owner task-intake request. A requested task is explicitly **intake only**, not an autonomous execution claim.
8. **Daily CEO intelligence report preview:** `/api/v024c/report` presents all current watchlist items, both leadership assessments if genuine, active slots, recorded meeting references and research-case links. **There is no authenticated 6 PM Sydney email sender installed here.** No delivery receipt is invented. Distinct Jamie assessment is PENDING; the canonical CEO roster contains Dimon, so a second independent CEO opinion must not be fabricated as another agent.
9. **Original trading/Hale architecture retained:** no new broker endpoint, no automatic paper authority, no change to deterministic risk engines, no novel research scheduler replacing V830. The special invisible owner-only Hale monitoring extension remains unimplemented and must not be represented as accepted.
10. **Regression tests updated for Owner-approved eighth Watchlist nav shortcut:** legacy tests still assert the original seven shortcuts are present; they now also assert the new Watchlist. This is a real changed requirement, not suppressing a failing regression.

## Setup / user operation

1. Keep original GD03 and GD04 archives. Extract this cumulative release to a **new** folder. Do not copy or overwrite `nexus/data` private financial journals, credentials, email tokens, or `.owner` files from any other installation until you have independently backed them up.
2. Run `VERIFY_JARVIS_GD04C.bat`, then `START_JARVIS_GD04C.bat`. It delegates to the unmodified original V900/Hermes launcher and still uses port 3020.
3. In ONE DESK use **Watchlist** (new left navigation). Record a lead with a thesis, inspect attributed source links, or run a configured public-feed scan. Use existing Messenger for chats.
4. Configure public feeds at your **server shell**, not the browser, for example in PowerShell before launch: `$env:GD04C_NEWS_FEEDS_JSON='["https://your-public-provider.example/rss"]'`. Supply real, permitted HTTPS RSS/Atom endpoints and comply with access terms. With no feeds, scheduled scans show `NO_FEEDS_CONFIGURED`.
5. Only after connecting Hermes and explicitly approving an expiry-bound, call-count-limited research mandate, use **Request Rachel assessment** and **Request Diamond/Dimon assessment**. Every request may consume credits. The result should show individual score/100, explanation, risk and receipt; without the two valid approvals and independent source origins, slot promotion stays BLOCKED.
6. Read the report preview on the Watchlist. The 6 PM automated email requires a separately authenticated sender and live delivery acceptance; this package does not send email or claim delivery.

## Tests actually executed (source-level, Linux / Node)

- **Focused GD03 + GD04 + GD04-C tests:** 41/41 PASS (`node --test tests/gd03V022.test.js tests/gd04V024.test.js tests/gd04CV024.test.js`). The six new GD04-C tests use explicit fake feeds and fake model adapters. They are **not** authenticated Hermes/provider acceptance.
- **Full Node suite after local Git test fixture was configured:** 1,159 PASS / 1,165 TOTAL, with **5 FAIL and 1 SKIP**. Five failed files are the inherited GD03/GD04 environment failures: `liveDesktopReadiness.test.js`, `messaging.test.js`, `researchHandoffsViewer.v14.test.js`, `step5ServerPatch.v14.test.js`, `step6bInstaller.v14.test.js`. No additional failures occurred. See `GD04C_FULL_NODE_TEST_RESULTS.txt`. For worktree-dependent evolution tests, the offline test environment used a separately created temporary local Git checkpoint; this does **not** mean the Owner's computer or GitHub main was changed.
- **Windows startup, actual Hermes completions, web feed licensing, source freshness, actual email delivery:** NOT TESTED.
- **GitHub:** Remote development branch update previously returned 403. No new push or merged release is claimed.

## Directive 024-C acceptance summary (PASS / BLOCKED / PENDING)

| Requirement | Status | Evidence / blocker |
| --- | --- | --- |
| New Watchlist and original left-nav integration | PASS SOURCE | Static source and regression tests; live visual/Windows check pending |
| Durable source-based watchlist cases and reload | PASS OFFLINE | New unit tests |
| Independent 100-point CIO/CEO reviews with model receipts | PASS CONTRACT / PENDING LIVE | Genuine Hermes adapter wired, real authenticated call not run here |
| Maximum three active cases and unanimous acceptance | PASS OFFLINE | Denial and fourth-slot tests |
| News discovery every 15 minutes | PASS CODE / BLOCKED LIVE | Real interval and feed parser; no configured or live-verified feeds |
| Autonomous CEO/CIO discovery -> validated industry research | BLOCKED | No verified live source cross-check/financial-data suite |
| Full CEO/CIO-to-eight-agent meeting cycle | BLOCKED | Original committee lacks a verified case-linked scheduling/handoff primitive |
| Two-person joint persistent chat | PASS EXISTING BACKEND / PENDING LIVE | Native Messenger groups reused; Hermes runtime unverified |
| Source-linked clickable desk inspector | PASS SOURCE / PENDING LIVE | Existing V830 event projection, added task intake and links |
| Hidden Hale owner-only global monitoring | BLOCKED | Preserve existing deterministic V022; new stealth/Owner-auth enforcement not built |
| Daily 6 PM Sydney email + separate Jamie assessment | BLOCKED | Report preview only; sender and independent assessor role unverified |
| Quantum 5+5 ranked listed companies | BLOCKED | No verified provider fundamentals/valuation analyst pipeline |
| Benchmark collaboration improvement | PENDING | No prospective frozen cohort |
| Paper and live trade safety | PASS SOURCE / PENDING WINDOWS | Original gates untouched; real broker remains disabled |
| Full regression | FAIL / INHERITED | Five historical failures remain, one skipped |

## Leadership identity / governance discrepancy

The repository's canonical agent directory includes `Dimon` as CEO and `Rachel` as CIO, not a separately authenticated `Diamond` persona. This release uses **Diamond** as a display alias for existing `Dimon`, not a newly invented agent. The previous request for an independent “Jamie” assessment needs a genuinely separate existing evaluator and distinct receipts. The code deliberately refuses to present the CEO reviewing themselves twice as independent opinions.

## Next engineering priority

Complete the CEO/CIO case-linked autonomous research handoff into the original eight-agent committee and genuine multi-agent asynchronous research, attach licensed live fundamental data, implement a real Owner-authenticated hidden Hale cross-room audit service, and enable verified 6 PM Sydney email delivery through an authenticated sender. Only then can the broader Directive 024-C be considered for live acceptance.
