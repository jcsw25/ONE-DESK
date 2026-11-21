# ONE DESK v8.5.1 — Emergency Dark Teal UI Correction

**Source baseline:** ONE DESK v8.5.0 cumulative application (retains v8.4.0, v8.3 autonomy, and OD-EVOLUTION-014).
**Scope:** UI/theme fix and two navigation shortcuts. No new trading or investment services.
**Status:** Implemented and offline tested; Windows/Hermes live acceptance pending.

## Confirmed cause

v8.4.0 explicitly declared `:root{color-scheme:light}`, white page/panel variables in `nexus/public/one-desk-v840.css`, and another white/light override in `one-desk-embedded-v840.css`. The v8.5 Evolution panel stylesheet also retained light control and input colours. The parent page requested a white browser theme colour. These files, rather than Hermes or ledger data, caused the white foreground and inconsistent contrast. The root cause was a mistaken design interpretation, not browser preference.

## Corrections

1. Replaced the active v8.4.0 light theme with a unified **dark navy / teal** token system, high-contrast headings and appropriately coloured form controls/status indicators.
2. Replaced embedded light overrides for the preserved Hermes committee, Messenger, Trading terminals, Community and secondary tools with dark-teal rules. Embedded pages keep the original services and journals.
3. Updated the v8.5 Evolution Center panels, forms and labels to dark mode to prevent mismatched surfaces.
4. Updated the primary sidebar from four to **six** destinations: Command Center, Research Committee, Hourly Meeting Room, Messenger, Community, Trading Desk. Community and Trading are pinned, not buried in Tools & archives.
5. Mounted Community once through the same lazy iframe strategy as Messenger and Trading; reused `/community.html?embed=one-desk`, original JS, data and backend.
6. Extended the existing client-side router (`one-desk-v800.js`) to support `#community`, including selection highlighting, browser hash history and mobile menu interaction.
7. Redirected standalone Community visits to the shared shell unless `?embed=` or `?archive=` was explicitly selected, avoiding duplicate navigation.
8. Changed cache query strings to `?v=851` for corrected CSS/JS and browser theme colour to dark.

## Important touched files

`nexus/public/one-desk.html`, `one-desk-v800.js`, `one-desk-v840.js`, `one-desk-v840.css`, `one-desk-embedded-v840.css`, `one-desk-evolution-v850.css`, `community.html`, and 12 other embedded specialist HTML pages.

No underlying paper-account ledger, agent roster, Hermes gateway, order API, risk engine or evolution executor was modified.

## Actual verification

- Dedicated ONE DESK unified UI tests: **15/15 passed**, updated to match the Owner's six-shortcut request rather than deleting obsolete tests.
- Evolution/Hermes-patch isolated Git-worktree tests: **2/2 passed** after updating the release Git checkpoint so the test baseline matches the corrected source.
- Full Node test suite: **1,049/1,054 passed**. Five inherited failures remain: `liveDesktopReadiness.test.js` (legacy demo launcher), `messaging.test.js` (Express unavailable in isolated runtime), `researchHandoffsViewer.v14.test.js` (missing historical pinned fixture), `step5ServerPatch.v14.test.js` (missing historical patch source), `step6bInstaller.v14.test.js` (missing historical installer). These were not deleted or manufactured.
- Desktop and mobile Chromium fixtures: **PASS**, real page markup/scripts/styles injected with controlled API data; confirmed exact six navigation items, selected-route highlighting, fixed desktop sidebar, community/trading/meeting/messenger frames, and computed dark body/rail/card/heading colours. Page JavaScript errors: **0** in the fixture harness.
- Observed computed colours: canvas `rgb(7,20,29)`, sidebar `rgb(9,26,37)`, cards `rgb(14,36,48)`, main title `rgb(238,248,248)`.
- Fresh-extraction source manifest: **803/803 hashes**. The Evolution source-patch test requires the optional Git bootstrap; it passed **2/2** after `node scripts/bootstrap-evolution-git.js` on the extracted archive. ZIP CRC and per-source hash checks passed. `VERIFY_V851_RELEASE.bat` does not require Git.

The browser checks were performed by injecting the UI code with **fixture responses**. They do not constitute an actual Windows backend/browser live acceptance of embedded Messenger, Community or the trading chart. All external model calls and private histories remain **PENDING**.

## Preservation / upgrade / rollback

Extract alongside the old version; do not overwrite old source or credentials. Use `VERIFY_V851_RELEASE.bat`. Stop both servers and back up the previous installation before using the `IMPORT_V851_HISTORY.bat` copy-only script with dry-run. The application does not combine or reset the two fictional paper accounts. Roll back by stopping v8.5.1 and restarting your previous complete version with its original history and credentials. Never run both on port 3020.

## Remaining limitations

- Some archival specialist pages use their own dark components and may retain historical accent colours outside the active shell; they are not fully rebuilt.
- Actual Hermes messaging and meeting execution, live market-data, Windows rendering and financial-account migration have not been verified in this environment.
- The five historical regression tests remain unresolved.
- The Evolution Engine is still a bounded, offline-tested development prototype, not unrestricted self-deployment.
- Investment alpha and real exchange execution are not established. No real-money execution exists.
