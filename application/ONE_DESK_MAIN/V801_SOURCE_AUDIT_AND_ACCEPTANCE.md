# Luna Desk 8.0.1 — ONE DESK Source Audit, QA Fixes & Acceptance

## Scope and baseline

**Baseline:** original complete v8.0.0 ZIP. Full source extracted and audited, then modified without changing either financial-engine implementation, private runtime histories or Hermes permissions.

**Review focus:** ONE DESK read projection, account read contracts, workflow source mapping, Mode A/B candidate visibility, recorded activity, client error handling, mobile menu, shared navigation, Windows scripts, existing regression evidence, security boundaries.

## Confirmed implementation defects corrected

1. **Unverified financial data could appear READY.** `oneDeskV800.js` accepted any nonthrowing paper summary and displayed a ready badge even if required balance/equity/position/order fields were absent. Now blocks `INVALID_FINANCIAL_SOURCE_CONTRACT`, never substitutes $100k, and surfaces account attention.
2. **Mode A research candidates missing.** v8 projection read only the v705 derivatives candidate index even though the Research form offered both Mode A and B. The original v703 bridge journal is now read separately and both lists retain explicit account provenance. No account is merged.
3. **Trade attribution could be incorrect.** Earlier projection treated any position without `researchLink` as OWNER_MANUAL. Now checks original order source when available and returns `UNVERIFIED_ORIGIN` when provenance cannot be established; does not forge original ownership.
4. **Misleading workflow stage.** A v705 `RISK_APPROVED` candidate was not appropriately recognised, while old unrecognised statuses were treated as completed. New projection marks approval separately from confirmed paper-order evidence and displays account-specific review route.
5. **Missing real financial activity.** The Command Center advertised financial chronology but omitted underlying paper-ledger events. It now reads bounded recorded event metadata from each separate original account; no fabricated outcomes.
6. **Mobile navigation defect.** `#menuToggle` existed in JS but was hidden at all widths and had no working `.mobile-expanded` CSS. The button is visible on mobile and expands/collapses the primary navigation, including after route changes.
7. **Incorrect shared-nav active state.** A full path was compared against URLs containing hashes; the nav now compares URL path and page hash appropriately.
8. **Snapshot errors left old financial numbers visible.** On polling failure, the client now explicitly resets headline financial metrics to UNVERIFIED while showing the existing error notice.
9. **Windows startup safety:** `START_ONE_DESK_V801.bat` no longer uses parse-time-expanded `%errorlevel%` inside the dependency-install block, which could hide an `npm ci` failure. The new launcher fails closed if installation fails.
10. **Mode A candidate confirmation feedback** now retains the requested account label and actual identifier when returned.

## Architectural finding — highest priority outstanding issue

The five-workspace shell is **not** a durable, authoritative end-to-end research/trade workflow. It primarily consumes a read-only state projection and opens legacy controls. A status badge is not a source-of-truth transition. More importantly, some state-changing endpoints with potentially billed Hermes calls or fictional order authority rely on local-only host/origin plus textual approval, rather than a comprehensive authenticated Owner capability and CSRF-safe session boundary. The separate governance routes already demonstrate token authentication, but that protection is not uniformly applied to all trading/research POST endpoints. It is a security and reliability gap, not proof of exploitation. Do not grant unbounded autonomous mandates before it is addressed. See the accompanying Directive 011 proposed in conversation.

## Tests and evidence

- Baseline full suite: **928 total / 923 passed / 5 failed**. After QA modifications: **940 total / 935 passed / the same 5 failed**. Selected targeted checks: **122/122 passed**. Those five are historical prerequisites or missing fixtures/installer: `liveDesktopReadiness.test.js`, `messaging.test.js` (Express unavailable in offline runtime), `researchHandoffsViewer.v14.test.js`, `step5ServerPatch.v14.test.js`, `step6bInstaller.v14.test.js`.
- QA coverage: 12 additional `nexus/tests/oneDeskQaV801.test.js` tests malformed account snapshots, missing order arrays, origins, both candidate modes, genuine financial event projection, lifecycle state, and mobile navigation contract.
- Chromium scripted UI fixture: desktop 1440px and mobile 390px, with locally injected HTML/CSS/JS and deliberately simulated API responses. Tests both account metrics, mobile navigation expansion/collapse, Research page changes and Refresh. Real localhost browser navigation was blocked by `net::ERR_BLOCKED_BY_ADMINISTRATOR`, so **NOT genuine running-backend browser acceptance**.
- No genuine Hermes calls, market-provider requests or paid model work were performed during this audit. Live Windows tests, history migration, actual server startup and realistic market behaviour remain **PENDING**.
- The source still has two distinct $100,000 initial **fictional** paper accounts, with no real exchange submission.

## Disposition

v8.0.1 is a targeted, cumulative QA release, not a claim that every Directive 010 objective is complete. It improves presentation correctness and discoverability but does **not** solve the outstanding Owner-authentication and durable workflow orchestration gap. Retain v8.0.0 as a rollback copy and use the Windows smoke scripts with historical data backed up before any migration.
