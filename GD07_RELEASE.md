# GD07 | Board paper orders and research operations

Local cumulative Windows candidate. Parent GD06-02, Git commit e9aa45e606ba0c64559deea2cbc8388b2e3480cb. Parent archive SHA-256 6a92b11c20ec05c258870bdd6384a4d4b91560859bc8e749db7cc4daca1f6e90. The previous release is preserved. No live trade, GitHub publication, production migration or paid model request was performed for this release.

## What changed

- A typed research topic previously used a generic RESEARCH symbol and skipped the paper router. An explicitly commissioned instrument-bound meeting now records its selected instrument, collects a fresh quote, and sends a covered, signed final CEO decision to the existing prospective paper ledger. Each meeting can produce one candidate. The final CEO decision governs ties and disagreements. A majority tally alone has no order authority.
- The paper plan requires an explicit market entry, CEO size, stop, target and maximum holding time, plus Meridian and Circuit receipts. Repricing or expired evidence can block a fill. Tracking includes entry, bracket, size, timestamps, current mark and P&L, closing price and reason. Manual orders remain in their separate account.
- The market overview is above the interactive chart. Clicking a ticker selects that instrument and scrolls to the chart. The same page includes G-Dragon Messenger, manual paper orders and the board ledger. Existing feeds, chart history and watchlist are reused.
- The GD06 SQLite research store gains versioned priorities, tasks, policy and grants. The new operating queue supports evidence capture or attributed observations, independent submission review, Owner decisions, completion, cancellation and reopening. A local scoped credential is required for a lead or reviewer. G-Dragon can receive shared read access. It never imports private chats or private Chairman records.
- The dashboard displays shared records, changes since checkpoint, escalation reasons, review/decision wait and record versions. A failed read leaves an unavailable state. Review does not grant trading authority.

## Implementation map and limits

Existing: committee transcripts and authenticated directional votes; identity registry and governance gate; GD06 research database and pilot; official-source clients; prospective paper budget, simulated fills and journals; manual derivatives ledger; chart and Messenger. The release extends their own application entry points. The GD06 pilot is still independently usable. New: shared priority, delegated queue and decision lifecycle; explicit typed-subject board-to-order bridge; combined market page. No pre-existing pilot or legacy task was automatically reclassified into a new priority; cross-linking individual legacy pilot tasks to new queue records remains manual.

Owner performs policy activation, commissioning, assignments, exceptions, decisions and closure. Assigned lead and reviewer credentials are manually provisioned. These tokens establish the assigned local seat, not independent proof of which human or model operated that seat. Scheduling and autonomous handoff of those credentials are outside this build. An integrity failure blocks the workspace; no external escalation message is sent. Evidence freshness tracks the observation time and declared lifetime; current market entitlement, actual source availability, reproducibility quality and agent conclusions require operational checks. The queue uses one configurable overdue grace threshold; custom per-alert escalation policies and a durable notification inbox are not provided. Human review of the live installation, restoration of a private backup, concurrent load at scale, real provider/model behaviour and a live closed position were not verified.

## Testing

- Node v24.14.1. From the packaged nexus folder: node --test tests/operatingGD07.test.js tests/prospectivePaperDeskV62.test.js — 14 passed. Synthetic BTC SHORT passed through the committee, CEO, Meridian and Circuit, entered once and closed on a subsequent target observation. Tests also cover stops, expiry, stale quotes, risk vetoes, fees and tampered journals.
- Synthetic operating demonstration in tests/operatingGD07.test.js: policy and exception, task, separate assigned credentials, block/resume, evidence, reviewer changes, revised submission, obsolete review rejection, accepted review, rejection of the hypothesis, completion, reopening, failed source and restart. Independent handles confirmed replay and stale-write rejection.
- Windows local browser on a disposable install: unauthenticated queue rejected; unarmed paper mandate rejected; valid Owner login opened the empty research workspace; clicking BTC selected the Bitcoin chart and scrolled to it; CEO chat, manual ticket and persisted board book were present. Screenshots in screenshots/. The browser test did not send a model turn.
- VERIFY_JARVIS_GD04C.bat — source integrity and integration audit passed; 41 focused acceptance tests passed. Changed JavaScript checked with node --check. No separate lint, typecheck or build script in the application's package.json.
- Full regression: node --test --test-concurrency=1 --test-reporter=tap tests/*.test.js — 1194 tests, 1176 passed, 17 failed, 1 skipped. This run preceded the final wording cleanup on the paper account management page. Integrity, integration and the focused tests were run after that cleanup. The suite is not green. Failure names also present in the historical baseline log are marked below. A match does not prove the underlying cause is identical.

- historical v24 design remains preserved, and ONE DESK 8.4 consistently overrides Messenger on active route (not matched in the comparison log)
- model-assisted UI source proposal edits only isolated worktree, after bounded explicit approval and independent original regression tests (previously observed)
- controlled defect is actually detected, repaired, independently tested, committed, and learned (previously observed)
- failed first attempt is recorded and corrected on second pass, within bounded attempts (previously observed)
- restart pauses mandate, reconciles workspace without duplicate source edit (previously observed)
- integrated JARVIS tick advances Genesis source patch through constrained verifier and staging, never production (fixture model and fixture isolation only) (previously observed)
- blocked generated JS tests remain manual-only until real sandbox preflight becomes ready, then resume without paid retry (fixture) (previously observed)
- bounded multi-file source modification, genuine Git worktree, independent test and verified commit (previously observed)
- real Genesis tools: fixture coding model patches detached source, runs independent Node test, commits verified candidate; baseline remains untouched (previously observed)
- tests\\liveDesktopReadiness.test.js (previously observed)
- messaging inbox lists genuine agent identities and saved previews without touching other chats (previously observed)
- Messaging sidebar and Hermes-powered composer are available while preserving legacy chat view (previously observed)
- existing boardroom layout and animations are preserved; optional overlays are additive (not matched in the comparison log)
- Independent HTTP service rejects main Owner token, cross-origin requests and unauthenticated chat (previously observed)
- tests\\researchHandoffsViewer.v14.test.js (previously observed)
- tests\\step5ServerPatch.v14.test.js (previously observed)
- tests\\step6bInstaller.v14.test.js (previously observed)

## Changed application files

- application/ONE_DESK_MAIN/nexus/institution/operatingGD07.js
- application/ONE_DESK_MAIN/nexus/public/board-orders-gd07.js
- application/ONE_DESK_MAIN/nexus/public/research-operations-gd07.html
- application/ONE_DESK_MAIN/nexus/public/research-operations-gd07.js
- application/ONE_DESK_MAIN/nexus/tests/operatingGD07.test.js
- application/ONE_DESK_MAIN/nexus/governanceRuntime.js
- application/ONE_DESK_MAIN/nexus/institution/investmentCommitteeV60.js
- application/ONE_DESK_MAIN/nexus/institution/prospectivePaperDeskV62.js
- application/ONE_DESK_MAIN/nexus/public/derivatives-terminal-v704.html
- application/ONE_DESK_MAIN/nexus/public/hourly-meeting-room.html
- application/ONE_DESK_MAIN/nexus/public/investment-committee-v60.html
- application/ONE_DESK_MAIN/nexus/public/investment-committee-v60.js
- application/ONE_DESK_MAIN/nexus/public/one-desk.html
- application/ONE_DESK_MAIN/nexus/public/paper-desk-v62.html
- application/ONE_DESK_MAIN/nexus/public/paper-desk-v62.js
- application/ONE_DESK_MAIN/nexus/public/terminal-gd05.css
- application/ONE_DESK_MAIN/nexus/public/terminal-gd05.js
- application/ONE_DESK_MAIN/nexus/server.js
- application/ONE_DESK_MAIN/nexus/tests/prospectivePaperDeskV62.test.js

## Package files

OPEN_ONE_DESK_GD07.bat, GD07_OWNER_MANUAL.md, GD07_RELEASE.md, GD07_MANIFEST.json, the refreshed application RELEASE_SHA256.json, original directive and two screenshots. The manifest lists the complete distribution. For rollback and upgrade steps see GD07_OWNER_MANUAL.md.
