# ONE DESK v8.4.0 — Source Audit / Defect Register

## Baseline

**Source used:** latest working ONE DESK v8.3.0 development tree: `ONE_DESK_MAIN`. This tree includes v8.2 Institutional CONNECT and the v8.3 research autonomy/memory modules, although no final v8.3 release ZIP was found locally. All code was copied non-destructively into v8.4; original source untouched.

## Verified source-level causes

1. **Dual themes:** `one-desk.html` used `one-desk-v800.css`, a dark institutional palette; `messaging.html` loaded `mission-control.css`, `messaging.css`, `core-ui-v706.css`, `one-desk-trading-v800.css`, and then `luna-design-v24.css` (a different dark/purple layout); the Hourly Meeting Room loaded `mission-control.css`, `hourly-meetings-v59.css` and `investment-committee-v60.css`; the derivatives terminal had its own shell. Navigation left the main page for these disparate shells. The result was a repeatable *route-dependent design switch*, not evidence of a timing race or browser storage defect. No evidence of service-worker or React hydration causation in these pages.
2. **Sidebar instability:** each legacy page owned a different header/sidebar layout. Navigating across HTML documents replaced the entire shell. Desktop ONE DESK's existing rail was sticky but the legacy pages had differently sized/positioned sidebars. New v8.4 primary shortcuts only change hash state within a persistent shell.
3. **Fragmented research vs hourly room:** ONE DESK's research page linked to `/hourly-meeting-room.html`, a second full document with its own shell. It reused the same backend research data but forced a disconnected user experience.
4. **Messenger:** previous Messenger lived as a separate main document with its own navigation. It nevertheless uses the authoritative `/api/luna-messenger` services and must not be reimplemented.
5. **Slogans/visual clutter:** `one-desk.html` contained “One institution. One command center.” and “Evidence before conviction.” plus three duplicate research navigation cards.
6. **Autonomy source:** `institution/autonomousIntelligenceV830.js`, `institution/intelligenceMemoryV830.js` and the retained v8.3 test modules exist. No changes were made to the autonomy service, Hermes gateway, paper ledgers, committee engines, account data or risk rules.

## Fixes

- Installed `one-desk-v840.css` last in the ONE DESK shell: neutral/white surfaces, single teal accent, precise layout, consistent statuses and fixed desktop rail.
- Reduced `#primaryNav` to **Command Center, Research Committee, Hourly Meeting Room, Messenger**. Trading, Performance, Operations, Community and specialist work remain under contextual/compact utilities.
- Combined research and hourly meeting as sibling subviews *within one* `#view-research`. A single existing `investment-committee-v60` page is lazily mounted as a same-origin embedded pane, keeping actual Hermes, schedule, transcripts and meeting archive. No duplicate meeting service, database or paid call is introduced.
- Embedded existing Messenger as a single lazy loaded same-origin view backed by its original API. Historical groups and chats are unchanged.
- Added a context-preserving Trading Desk secondary view with original paper engine, charts, agent conversations and Dimon supervision, without a new top-level shortcut.
- Added allowlisted specialist-tool framing inside ONE DESK. Retained specialist routes and archives continue working; direct primary route URLs redirect into the shared shell unless `?archive=1` or `?embed=one-desk` is specified.
- Updated legacy visual regression assertions where they tested an obsolete five-shortcut specification, dark colour priority or the previous product name. The test suites remain enabled.

## Remaining limits / observed gaps

- A full conversion of every historical standalone tool's internal controls to native shared components was **not** undertaken. Secondary screens mount the existing source with light skin; some nested legacy components may retain residual local styling. This is a deliberate preservation boundary, not a claim that all ~47 legacy pages have been rebuilt.
- Embedding uses same-origin iframes within the **single application shell**. These reuse the same backend and persistence, but do not share ephemeral in-memory JS objects. The research workflow and meeting journals remain authoritative. An in-progress meeting cannot be interrupted by an Owner instruction unless its existing backend supports that operation; the Research directive UI creates a separately authorised research assignment.
- Real Windows server startup, live Hermes completions, scheduled paid meetings, user private records, external prices, browser-to-live-backend test and installed-browser cache behaviour require Owner-site acceptance.
- The isolated complete Node suite retains five known historical failures: `liveDesktopReadiness.test.js` missing historical startup file; `messaging.test.js` Express not installed; `researchHandoffsViewer.v14.test.js`, `step5ServerPatch.v14.test.js` and `step6bInstaller.v14.test.js` missing historical fixtures/scripts. They are preserved, not masked.
- Chromium testing was performed with injected page markup, CSS and JS; attempts to navigate `one-desk.local` were blocked by administrator policy. Layout/hash navigation tests passed; nested live iframe/Hermes interactions were **not** exercised against an actual HTTP server.

## Preservation

Both separate $100,000 fictional paper engines, research journals, agent identity maps, research scheduler, original Hermes gateway, v8.3 autonomous runtime and evaluations remain in the cumulative source. The release does not contain or overwrite the Owner's private account history or credentials.
