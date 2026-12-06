# ONE DESK — GD13 candidate implementation report

**Classification: partial implementation, not fully accepted.**  
**Baseline:** GD12 candidate source commit `7e9d4da768900e516ee431a2c9b7eff7906b9c6c`, branch `gd12-candidate`. Original GD12 ZIP retained unchanged.  
**GD13 source commit:** `c85e89bed33da82496359c34179e208826e16e30` (local only, not pushed).  
No deployment or paid model calls performed.

## Changes
- Integrated live meeting dashboard into the existing Open World. The existing canvas and speech layer remain mounted. First confirmed seated participant in the current active meeting triggers the presentation while other participants arrive; this is a presentation rule, not a backend attendance or decision rule. The HQ camera crops to the original upper-right boardroom, the surrounding view reflows into a purple dashboard with a short fade, and the boardroom remains upper-right on desktop. Return to HQ suppresses automatic reopening for that meeting, and Live meeting opens it again. Narrow layouts reflow. No replacement meeting engine, fabricated trade or authorization path introduced.
- Read-only meeting panels use current canonical committee record, world remarks/attendance, recorded ballots, actual committee conclusion, and only paper journal rows whose meeting ID exactly matches. Missing values show Not recorded. Drafts are labeled. No separate model calls or trades. The page keeps existing outer shell; dashboard is within Living World rather than a redesign of the institution's global sidebar.
- Meeting speech remains sourced from GD12 records and existing bubble rendering. Updated to favor the most recent observed remark and avoid overlapping meeting bubbles; short body movement is tied to visible speech. Multiple remarks arriving between snapshots may be represented by only the latest bubble; full transcript remains available. Stream timing, visual speech placement and refresh restoration are not verified.
- Victor/Kyle and Eva/Minnie use the existing stable IDs and canonical Messenger identifiers. Updated world roster, meeting UI, Messenger labels, party addressing aliases, and wishlist invocation mapping. Historical storage not rewritten. Broader historical/legacy report and directory surfaces not comprehensively audited; some can still display legacy names.
- Extended existing server-persisted avatar editor with left/right selectors, direction and pose previews, randomize/reset and Edit Character settings. Existing appearance save preserves position and party. The current renderer is retained with front/back/side approximations for Owner and guest; no new high-quality full directional sprite atlas. Existing agent art preserved, including Bobby's feline appearance. Agent lower art split into alternating foot/leg sections and small body motion; facing inferred from movement snapshots; full four-direction agent sprite art, full sitting/standing transition and genuine lip animation remain incomplete. Guest facing travels as validated state, not per-frame animation. No visual certification.

## Verification
- `node --test --test-concurrency=1 tests/livingWorldGD13.test.js tests/livingWorldGD12.test.js tests/livingWorldGD11.test.js tests/livingWorldGD111.test.js tests/livingWorldVisitsGD111.test.js tests/livingWorldLocalBoardGD11.test.js`: **30 passed, 0 failed**, including four new tests for first-seat trigger, aliases/record mapping, exact meeting-order filtering and persisted appearance/position/party. Existing tests cover world actions, meeting records, guest admission and local multiplayer. They do not prove public Internet or genuine model behavior.
- Node syntax checks passed for modified JS modules. Full inherited suite was not rerun for GD13. GD12's four documented inherited failures remain unresolved.
- Chromium navigation attempts failed with `ERR_BLOCKED_BY_ADMINISTRATOR`; running-application screenshots, actual animation visuals, real speech rendering, two-browser cross-network acceptance and real Hermes tests are not verified. No screenshots or recording are claimed. The original visual reference is included, clearly labeled reference only.
- Original GD12 historical log files retained byte-for-byte from the baseline ZIP; two of those historical files differ in the local Git test checkout, but archive verification uses the original untouched historical copies. Application manifest verified inside delivered ZIP (see release evidence). No historical logs were regenerated or substituted to make a passing result.

## Remaining acceptance gates
1. Start the Windows application with the user's configured real Hermes gateway; convene an authorized research-only meeting. Confirm first actual seat triggers transition, original boardroom remains visible, subsequent arrivals and actual speech are visible, returning/reopening uses the same ID, and no duplicate meeting/turn is created.
2. Inspect exact rendering and animation quality against mockup; create a fully directional agent sprite atlas if required. Verify guest/Owner appearance editing and movement in two browsers. Verify all alias surfaces, including institutional directory and reports.
3. Test public invitation and live shared party chat across independent networks; repeat GD12 real agent world-action, event reaction and security acceptance. Verify unsupported ticker research and paper-execution safeguards. Full regression and live acceptance remain necessary.

## Launch
Extract into a new folder. Close the previous ONE DESK. Run `OPEN_ONE_DESK_GD13.bat`. Keep the GD12 folder and data backup. Existing Windows launcher prerequisites still apply. No migration of the user's live local data was performed.

## Exact changed files
- `ONE_DESK/application/ONE_DESK_MAIN/RELEASE_SHA256.json`
- `ONE_DESK/application/ONE_DESK_MAIN/START_ONE_DESK_V900.bat`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/institution/world/routes.js`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/institution/world/store.js`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/institution/world/visits.js`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/institution/world/wishlist.js`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/public/investment-committee-v60.js`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/public/meeting-dialogue.js`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/public/messaging-legacy.js`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/public/messaging.js`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/public/open-world.html`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/public/world/avatar.js`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/public/world/client.js`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/public/world/friends.js`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/public/world/gd13-meeting.js`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/public/world/gd13.css`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/public/world/scene.js`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/public/world/social.js`
- `ONE_DESK/application/ONE_DESK_MAIN/nexus/tests/livingWorldGD13.test.js`
- `ONE_DESK/docs/GD13/DIRECTIVE.txt`
- `ONE_DESK/docs/GD13/RELEASE_NOTES.md`
