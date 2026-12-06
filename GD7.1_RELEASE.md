# GD7.1 | Release notes

GD07 cumulative application with a meeting-linked paper execution ticket, an automatic single-order mandate, a per-meeting ledger readout and a reorganised trading cockpit. See GD7.1_OWNER_MANUAL.md for setup, instructions, execution modes, observed fill and limitations. Existing account IDs, private user records and legacy risk limits are preserved by the application. No account history or credential from testing is included in the archive. This build has not been published to GitHub.

## Test results

- Paper and operating tests: 16 passed. VERIFY_JARVIS_GD04C.bat: 41 acceptance tests passed, application integrity and integration audit passed.
- Full Node regression (node --test --test-concurrency=1 --test-reporter=tap tests/*.test.js): 1196 tests, 1178 passed, 17 failed, 1 skipped. 0 failure names absent from the GD07 log. The suite is not completely green.
- Windows desktop and narrow viewport verified in Edge. Actual live-quote paper fill on a synthetic meeting in a disposable installation; persistence and cross-page display checked. Automated new board debate used controlled Hermes replies. Paid live model behaviour and migration of a personal installation unverified.

## Full suite failures

- Independent HTTP service rejects main Owner token, cross-origin requests and unauthenticated chat
- Messaging sidebar and Hermes-powered composer are available while preserving legacy chat view
- blocked generated JS tests remain manual-only until real sandbox preflight becomes ready, then resume without paid retry (fixture)
- bounded multi-file source modification, genuine Git worktree, independent test and verified commit
- controlled defect is actually detected, repaired, independently tested, committed, and learned
- existing boardroom layout and animations are preserved; optional overlays are additive
- failed first attempt is recorded and corrected on second pass, within bounded attempts
- historical v24 design remains preserved, and ONE DESK 8.4 consistently overrides Messenger on active route
- integrated JARVIS tick advances Genesis source patch through constrained verifier and staging, never production (fixture model and fixture isolation only)
- messaging inbox lists genuine agent identities and saved previews without touching other chats
- model-assisted UI source proposal edits only isolated worktree, after bounded explicit approval and independent original regression tests
- real Genesis tools: fixture coding model patches detached source, runs independent Node test, commits verified candidate; baseline remains untouched
- restart pauses mandate, reconciles workspace without duplicate source edit
- tests\\liveDesktopReadiness.test.js
- tests\\researchHandoffsViewer.v14.test.js
- tests\\step5ServerPatch.v14.test.js
- tests\\step6bInstaller.v14.test.js

## Changed application files since GD07

- ONE_DESK/application/ONE_DESK_MAIN/nexus/institution/investmentCommitteeV60.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/institution/prospectivePaperDeskV62.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/board-orders-gd07.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/chart-gd05.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/derivatives-terminal-v704.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/flight-gd71.css
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/hourly-meeting-room.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/investment-committee-v60.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/investment-committee-v60.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/meeting-flight-gd71.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/terminal-gd05.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/server.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/tests/prospectivePaperDeskV62.test.js
