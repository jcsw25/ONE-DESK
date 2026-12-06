# GD08 | Release notes

The cumulative GD7.1 application now uses a common neon cockpit theme on all locally served pages. The meeting and linked paper-order forms share an expiring, revocable local browser credential. Paper parameters get field-level feedback before model admission, with a server-side equity check. No account limits were raised. The application preserves its existing ledgers and historical release files.

## Verification

- Original GD03/GD04 acceptance: 41 passed. Focused operating, order and meeting/access tests: 18 passed. Application integration and file integrity checks passed.
- Full regression: node --test --test-concurrency=1 --test-reporter=tap tests/*.test.js: 1198 total, 1180 passed, 17 failed, 1 skipped. 0 unmatched failure names compared with GD7.1.
- All 52 public HTML files reference the shared theme. Edge checks covered the main routes, validation and session controls. Detailed steps and boundaries are in the Owner manual. Pixel-level inspection of every legacy screen and a paid Hermes meeting were not performed.

## Full-suite failures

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

## Files changed from GD7.1

- ONE_DESK/application/ONE_DESK_MAIN/nexus/governanceRuntime.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/meetingSessionsGD8.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/alpha-validation-v708.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/community.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/connected-research.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/data-quality.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/decision-audit-v68.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/derivatives-terminal-v704.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/desk.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/flightdeck-gd08.css
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/forum.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/grey-performance-v69.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/hourly-meeting-room.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/hourly-meetings-v59.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/index.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/institutional-execution-v705.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/institutional-intelligence-v70.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/integration-center.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/investment-committee-v60.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/investment-committee-v60.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/investments.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/knowledge.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/live-intelligence-v58.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/macro.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/meeting-access-gd8.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/meeting-flight-gd71.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/messaging-legacy.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/messaging.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/mission-control-classic.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/mission-control.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/one-desk.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/operations-v3.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/paper-bracket-gd8.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/paper-desk-v62.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/pipeline.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/primary-sources-v54.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/proactive-agents-v64.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/profile.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/pulse-v41.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/quant-team.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/quant-terminal.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/quant-validation-v55.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/requests.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/research-handoffs-preview.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/research-missions-v51.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/research-missions-v52.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/research-operations-gd07.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/research-ops.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/research-pilot-v50.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/research-pipeline-v61.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/research-room-v024.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/research.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/solar/index.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/strategy-lab.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/trade-integrity-v703.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/trading-desk-v63.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/trading-desk.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/trading-terminal-v691.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/public/watchlist-v024c.html
- ONE_DESK/application/ONE_DESK_MAIN/nexus/server.js
- ONE_DESK/application/ONE_DESK_MAIN/nexus/tests/gd08Meeting.test.js
