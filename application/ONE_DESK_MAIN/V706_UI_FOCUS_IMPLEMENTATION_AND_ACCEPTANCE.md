# Luna Desk v7.0.6 — Focused UX and Functional Reliability

**Release:** v7.0.6 · UI Focus & Functionality  
**Baseline:** complete, verified v7.0.5 cumulative application  
**Scope:** aesthetic, navigation, interaction fixes. NO trading-model, paper-financial or Hermes API changes.  
**Status:** IMPLEMENTED + OFFLINE TESTED. Actual Windows browser/Hermes/provider acceptance PENDING.  

## What was wrong (direct source audit)

1. **Navigation sprawl.** Mission Control displayed 20 main links plus 9 more links, several historical versions and multiple links to substantially overlapping workspaces. Other primary pages had divergent menus pointing to obsolete pilot/demo routes.
2. **Visual distraction.** The home page displayed a non-operational staged case study, agent introductions, social activity, duplicated toolbar actions, and a floating legacy research shortcut alongside actionable service health and research progress.
3. **Action lifecycle bug.** In `public/institutional-execution-v705.js`, the generic action wrapper disabled a clicked button but never reenabled ordinary Refresh, Create candidate, Refresh outcomes or Verify provider buttons. A failed input could leave Create candidate permanently disabled. Fixed by restoring non-state-gated controls *after* reconciliation, and leaving agent approval/order buttons gated by authoritative backend state.
4. **Missing-account UI crash.** The same execution page dereferenced `modeB.balanceUsd`/`riskHalt` even when the API did not include a Mode B account. It now reports unverified/unavailable status rather than throwing in the refresh path.
5. **Unnecessary manual copying.** Execution required typing a machine-like committee ID with no assistance. The meeting field now offers read-only suggestions sourced from the actual `/api/v70/status` completed-meeting history. The Owner may still enter an archived ID when not present in the recent list. Suggestions do not fabricate meetings or make any model request.
6. **Too many sensitive controls shown simultaneously.** The committee recovery panel, execution audit JSON, readiness diagnostic panel and detailed performance panel are now progressively disclosed. Original backend controls, DOM IDs, event handlers, approval confirmations and data remain intact.

## Core navigation after v7.0.6

Eight directly accessible workspaces: **Overview, Research, Committee, Execution, Trading (Mode B), Messages, Community, System**.  
Core menu is consistent on the key primary pages, with the same destination URLs. Additional/legacy modules including Mode A, Grey, Strategy Lab, pipeline and prior case viewers remain fully shipped and are discoverable under **Advanced & archives**. They are not erased, because doing so would destroy existing workflows and links.  

## Aesthetic and interaction changes

- Home page prioritizes observed Hermes/queue readiness, public market-watch and actual system-health signals. Removed distracting showcase/social/intro panels from the *default display* without removing controller-owned DOM IDs.
- Home header now offers two purposeful shortcuts: **Open research** and **Review execution**.
- Unified shared spacing, quieter panels and accessible keyboard focus rings in `core-ui-v706.css`.
- Cleaner primary navigation on Research, Committee, Execution, Derivatives, Spot, Messages, Mission Control and System pages; community's own feed/chat/profile category tabs are retained because they are functional.
- One old fixed-position legacy shortcut removed from the home and system pages.
- Old visible release labels were updated where they implied the current application was a previous release; historical module filenames, links, data IDs and implementation histories remain intentionally unchanged.
- Advanced 28-person meeting option is expandable rather than a prominent primary button. This is a potentially costly action; it remains available with original approval handling.
- Finance and paper-trading controls remain **real UI actions to existing local backends**, not decorative simulations. No new exchange/live trade route was added.

## Verification actually performed

- **5/5 new v7.0.6 tests passed:** consistent main links, preservation of owned control hooks and services, progressive disclosure and archived destinations, plus a VM-run action failure test verifying missing Mode B handling and button recovery.
- **49/49 selected tests passed:** UI-focused tests + v7.0.5 institutional execution + messaging/design stability.
- **846/851 full historical Node tests passed.** The exact same **five historical failures** from v7.0.5 remain: `liveDesktopReadiness.test.js`, `messaging.test.js`, `researchHandoffsViewer.v14.test.js`, `step5ServerPatch.v14.test.js`, `step6bInstaller.v14.test.js`. These involve missing historical files/private fixtures and unavailable Express dependency in this isolated environment. Do not interpret as a passing full suite.
- `scripts/integration-audit.js` passed. All primary HTML link targets were checked to exist on disk; updated JavaScript passed `node --check`.
- **Browser limitation:** A local Playwright/Chromium navigation attempt was blocked by the development environment's administrator policy (`net::ERR_BLOCKED_BY_ADMINISTRATOR`) for both localhost and file URLs. Therefore pixel-level browser rendering, real clicks, interactive chart testing and mobile device acceptance remain **PENDING**. No fabricated screenshots or claims of live click testing.
- **Actual Windows / Hermes / live quote providers / owner runtime migration:** **NOT TESTED** on the user's environment.

## Data preservation and safety

No backend market, Hermes, investment committee, finance, paper accounting, agent governance, model billing or risk code was changed by this UI-only release. Keep both fictional $100K accounts separate; real exchange execution remains disabled. Old routes and pages remain in the source. Private runtime files are not shipped in this archive, and the v7.0.5 safe copy-only import script is reused. No model API keys or historical account balances are embedded in the release.

## Installation / rollback

1. Extract this entire ZIP to a **new folder**, not over the current v7.0.5 installation.
2. Run `VERIFY_V706_RELEASE.bat`. The offline suite can pass even when the real Hermes/market provider is unavailable.
3. Stop old/new Luna Desk servers; back up the existing folder and runtime data. Run `IMPORT_V706_HISTORY.bat` using your prior `LunaDesk_MAIN` path. Examine the dry run and explicitly approve only if the previous balances/history are correct.
4. Run the existing `START_LUNADESK_HERMES.bat`. Open `http://127.0.0.1:3020/mission-control.html`, then inspect Institutional Execution and Derivatives Terminal.
5. Validate the new 8-link navigation, open the Advanced archive, test an unsuccessful Create candidate and Refresh action, and verify the button becomes available again. Check browser console and chart updates on your Windows computer.
6. Compare both paper ledgers, positions and pending orders before/after import; do not reset any paper balance. Roll back by stopping v7.0.6 and restarting your preserved v7.0.5 folder with its unchanged data if acceptance fails.
7. Retain all paid Hermes/paper-order approvals and never submit real exchange orders. Full operational acceptance is pending until these checks are observed.

**Release acceptance level:** UI CODE IMPLEMENTED + SOURCE/OFFLINE REGRESSION TESTED; LIVE WINDOWS UX UNVERIFIED.
