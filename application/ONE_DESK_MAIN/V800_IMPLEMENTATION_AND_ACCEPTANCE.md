# Luna Desk v8.0.0 — ONE DESK
## Institutional Platform Consolidation: Implementation & Evidence-Based Acceptance

**Target directive:** LD-DIRECTIVE-010. **Baseline:** v7.0.9. **Release type:** cumulative source application, installable for local Windows validation. **No real exchange orders.**

## Executive summary

v8.0 introduces a new coherent ONE DESK application entrance and five-workspace information architecture while keeping the two existing ledger engines and all established Hermes, committee, trade, supervision, forecast, strategy and community services. A new read-only backend source projection links committee progress, trade candidates, positions, model-work status, operational checks, strategy records and supervision audit references. Existing native Trading Desk controls and Dimon/Meridian/Circuit chats are preserved and receive a shared institutional navigation and restrained visual refresh. Research-to-committee and committee-to-candidate controls are now available from the same Research workspace with existing Owner approval rules.

**This is a major UI/consolidation implementation, not proof that all Directive 010 acceptance gates are live verified.** It should be considered **OFFLINE TESTED / WINDOWS ACCEPTANCE PENDING**. The underlying engines were not rewritten and financial outcomes remain fictional.

## Implemented components

| Workstream | Implementation | Classification |
|---|---|---|
| Five primary workspaces | New `nexus/public/one-desk.html` shell, responsive reusable layout and hash navigation; canonical root `/` redirects to it; Trading Desk opens the existing fully functioning native terminal | IMPLEMENTED / browser fixture tested |
| Visual system | `one-desk-v800.css`, `one-desk-trading-v800.css`, shared nav injection; dark high-contrast typography, chart-and-chat focus, reduced clutter, keyboard focus and mobile reflow | IMPLEMENTED / browser fixture tested |
| Command Center | Shows separate account equity, real saved meeting index, current candidates, unresolved attention, recorded activity, lifecycle trace; no fictitious live-agent dots | IMPLEMENTED / offline tested |
| Research & Committee | Native agenda selector backed by actual `/api/v70/status`; explicit confirmation before 32 potentially paid model calls; candidate creation via existing `/api/v705/candidates`, selectable Mode A/Mode B, no implied execution authority | IMPLEMENTED / UI fixture tested; actual paid meeting PENDING |
| Trading Desk | Preserve v7.0.4 candlestick/order ticket, v7.0.7 three-agent Hermes chat, v7.0.9 Dimon supervision; shared five-workspace nav and consistent compact layout | IMPLEMENTED / source preservation and selected tests; full live browser PENDING |
| Performance | Registry/shadow summaries from existing Alpha source; existing Grey Auditor and Strategy Lab via clear shortcuts. Distinguishes research evidence from fictional paper results | IMPLEMENTED / offline tested |
| Operations | Audited, source-linked status indicators from actual local services. Hermes and market provider remain UNVERIFIED absent actual completion/quote evidence | IMPLEMENTED / offline tested |
| Unified backend | `nexus/institution/oneDeskV800.js` GET-only local-guarded cross-service read projection with explicit error status; no financial or Hermes writes | IMPLEMENTED / offline tested |
| Windows launch | `START_ONE_DESK_V800.bat`: Node 22+ check, occupied-port fail-closed, explicit `npm ci` permission, separate logs, launch canonical page; old Hermes launcher preserved and points to new entrance | IMPLEMENTED / Windows execution PENDING |
| Safe upgrade | `IMPORT_V800_HISTORY.bat` reuses original validated copy-only importer, with dry run, explicit approval, no credential transfer, and separate paper-account integrity checks | IMPLEMENTED / actual Owner history import PENDING |
| Legacy compatibility | All historical pages and services retained, old Mission Control available under advanced tools; prior valid visual-launcher tests changed only where new v8 expected behaviour superseded v7 canonical route | IMPLEMENTED / offline tested |

## Actual test evidence

- **Source SHA-256 integrity:** 715/715 source files pass `scripts/verify-release.js`; private runtime data excluded.
- **Core targeted regressions:** 110/110 passed for ONE DESK plus original Dimon supervision, Hermes chat, derivatives, Alpha and original research-to-trade integrity.

- **Dedicated ONE DESK backend + static interface tests:** run `node --test nexus/tests/oneDeskV800.test.js`. The tests check independent accounts, missing/stale reader handling, provenance, read-only service isolation, local-only API, no paid call or order mutation, new application navigation, and all essential existing Trading Desk controls.
- **Selected core tests:** run `VERIFY_V800_RELEASE.bat` / source equivalent. Includes v7.0.9 position supervision, v7.0.7 chat, v7.0.4 derivatives, v7.0.8 Alpha, v7.0.3 original bridge, and v8 source projection.
- **Browser fixture clicks:** Chromium was unable to navigate localhost due to `net::ERR_BLOCKED_BY_ADMINISTRATOR`. A separate Playwright test instead injected HTML/CSS/JS into Chromium with controlled API fixtures. It passed *desktop 1440px* and *mobile 390px* navigation, account status presentation, agenda loading, 32-call approval gated form, candidate form, operations view and read-only refresh. Screenshots are visual fixtures, NOT actual running application/provider acceptance.
- **Full historical Node test suite:** `928 total / 923 passed / 5 failed` (`node --test tests/*.test.js`). Five older failures remain, as described below. No tests removed or disabled. Two previous v7 canonical-launcher assertions were updated to reflect the deliberately changed v8 root and launcher while preserving other assertions.
- **Actual Windows/Hermes/market-data acceptance:** **PENDING**, not simulated.

## Five unresolved historical failures

1. `liveDesktopReadiness.test.js`: an old demo launcher fixture (`START_LUNA_DESK_DEMO.bat`) expected but not shipped in historic release; do not invent a demonstration launcher to green the test.
2. `messaging.test.js`: `express` is not installed in the isolated Linux test runner; user Windows launcher explicitly offers installing the pinned dependencies.
3. `researchHandoffsViewer.v14.test.js`: historical source transcript/fixture missing, including pinned original SHA evidence. Do not fabricate a real transcript.
4. `step5ServerPatch.v14.test.js`: historical `scripts/patchStep5Readiness` not in current cumulative source. Rebuilding an unrelated historic patch may falsify prior evidence.
5. `step6bInstaller.v14.test.js`: missing legacy `scripts/install-step6b.js` and its historical pinned baseline. Do not manufacture a replacement.

## Evidence-to-capability matrix

| Directive objective | Release assessment | Remaining work |
|---|---|---|
| 5 principal workspaces | IMPLEMENTED / OFFLINE TESTED | Real Windows click-path + accessibility study |
| Common visual language | IMPLEMENTED / FIXTURE VISUAL TESTED | Check actual Windows fonts, browser and table density |
| One research-to-trade lifecycle | PARTIALLY INTEGRATED | Existing model and paper actions still require explicit approvals and use retained specialist control pages; unified timeline is read-only and not a new durable automation scheduler |
| Native Trading Desk charts/agents/supervision | PRESERVED / SELECTED TESTED | Genuine quote, Hermes and order management on installed Windows |
| Read-only operational checks | IMPLEMENTED / OFFLINE TESTED | Live provider and Hermes probe outcomes, independent Owner security review |
| Full backend contract migration | NOT DONE | Existing route schemas preserved; only new cross-service summary is standardised |
| Security hardening | PARTIAL | Localhost restriction verified in unit tests. CSRF/Owner authentication and trusted-client threat model require further dedicated audit. |
| Visual usability improvement metrics | NOT MEASURED | Cannot invent page-load or click-count improvements; capture baseline and post-change figures on Windows |
| Safe non-destructive history | SCRIPT PRESENT / SELECTED TESTED | Actual private Owner ledger import, backup and rollback not performed |
| Full operational acceptance | PENDING | Complete paid research meeting, agent proposal, paper entry, Dimon supervised exit, independent ledger reconciliation and restart |

## Financial and model-use boundaries

- Mode A and Mode B remain separate original paper engines, with no new combined portfolio or additional financial source of truth.
- The canonical ONE DESK `/api/v800/snapshot` is read-only. Even if called repeatedly, it does not initiate a model call or submit a paper order.
- An Owner who deliberately submits the research form authorises exactly the existing server-side 32-call committee workflow after a second browser confirmation. A timeout may mean the provider has billed or the meeting persisted; *do not blindly retry*. Existing journal controls are the source of truth.
- Candidate creation calls existing V705 backend, checks saved research, fresh public quote and contract evidence; an accepted candidate is not a paper trade or AI completion.
- Original `/api/v705` and `/api/portfolio-supervision-v709` enforce separate permissions, deterministic risk checks and audit journals. No shortcut bypasses them.
- Financial marks and hypothetical fills remain provisional and do not demonstrate trading profits or exchange-equivalent execution.

## Release acceptance / upgrade

1. **Before import:** keep v7.0.9 installed, copy its full folder to a separate backup, stop its server, verify v8 with `VERIFY_V800_RELEASE.bat`.
2. **Copy-only history:** run `IMPORT_V800_HISTORY.bat` and inspect the dry-run report. Type the confirmation only if the two account balances and planned copied files are correct. Existing destination records are not overwritten and credentials are excluded by the importer.
3. **Launch:** run `START_ONE_DESK_V800.bat` and open `http://127.0.0.1:3020/one-desk.html`; validate Command, Research, Trading, Performance and System.
4. **Read-only checks:** run `RUN_WINDOWS_V800_ACCEPTANCE.bat` after launching. Confirm that Mode A/Mode B ledger balances in the dashboard match original `/api/terminal-v691/status` and `/api/derivatives-v704/status`.
5. **Explicit optional live tests:** with the Owner's consent to potentially billed Hermes calls, run one committee, candidate, Meridian/Circuit paper approval, and Dimon on-demand review, followed by a strictly bounded fictional management action. Independently verify balances and restart persistence. Do not perform fault injection against Owner's existing financial history.
6. **Rollback:** stop v8, restart the untouched v7.0.9 folder. Keep the v8 folder and any new journals as separate test evidence. Do not copy newer v8 live journals back to the old app without a separately reviewed migration.

## Known limitations

- Browser test was **mock-backed** due to localhost navigation restriction; no real browser-server integration was measured.
- A full long-running 32+2+1 Hermes call and provider-quote cycle was not performed. No paid model calls were initiated by this release build.
- The Windows launcher is source-reviewed, not executed in this Linux environment. Windows environment, dependency install, network and Hermes gateway may differ.
- Unified workflow status intentionally does not invent completed stages when candidate linkage is absent. Existing archives still have older UX under Advanced Tools; removal is deferred until proven dependency-safe.
- No statistical evidence establishes profitable strategies or better Dimon exit decisions.
- Critical security considerations of state-changing Owner routes still require a dedicated audit before granting broad unattended execution authority.

**Disposition:** The cumulative v8.0.0 source may be downloaded and tested in a separate folder. It is not classified as fully operationally accepted or production-ready.
