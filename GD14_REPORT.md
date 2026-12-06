# GD14 engineering and acceptance report

**Release candidate.** The Windows application integrates with the GD13.1 world. Live visual recognition and several acceptance cases remain open.

## A. Baseline

Local ONE_DESK source, starting commit a177b6b078c67182d533984409a50ff238f5a1ac. Branch gd14-grounded-world. The baseline, repository paths and initial checks are in docs/GD14/INTEGRATION.md. Prior release archives remain available separately.

## B. Implementation

The source manifest lists the changed files. The existing agency, pathfinder, roster, UI, restricted Hermes runtime, guest transport and institutional board remain in use. SQLite gains world_social_activity and its queue index. Existing world_meta stores settings and bounded grants. The existing case-thread schema stores participant messages. Existing world_log records action, activation, acceptance, arrival and image-upload outcomes. No destructive schema change or reset. The separate guest listener does not serve the new Owner controls. Owner browser requests use the existing governance middleware and town identity.

Owner endpoints are POST /api/governance/gd14-world for inspection, controls and world commands, and POST /api/governance/gd14-chat for ordinary agent conversations in the unlocked world. The panel uses text-only DOM insertion. Image captures use a packaged atlas built from the existing public scene and sprite assets. Only the actor's permitted room, nearby geometry and visible standard agents are used for the scoped rendering. It omits private overlays, humans, transient furnishings and specialist sprites. Geometry masks use the existing walkability grid. This is a restricted rendering rather than a recording of the Owner's screen.

## C. Capability assessment

| Capability | Status | Evidence or open issue |
| --- | --- | --- |
| Structured perception | IMPLEMENTED_AND_VERIFIED | Tested actor-specific observations for all 28 standard seats, same-room and wall filtering, point-in-time identity and known locations. Live G-Dragon named HQ correctly. |
| Real image perception | IMPLEMENTED_NOT_FULLY_VERIFIED | The server produced an actor-centred PNG and Hermes acknowledged upload. In both live trials G-Dragon reported receiving text alone. Recognition is unverified. |
| Navigation and building entry/exit | IMPLEMENTED_AND_VERIFIED | Tested authoritative HQ-to-café travel, seat arrival and café exit. Paths validate crossings at the existing door points. |
| Following | IMPLEMENTED_NOT_FULLY_VERIFIED | Direct follow and stop were accepted in the live app. Existing timed party-follow tests cover movement and room changes. A continuous human-driven direct follow and disconnect trial remains open. |
| Object interaction | PARTIALLY_IMPLEMENTED | Visible-object inspection, entrances, exits, seats and reading published idea titles are integrated. New social game turns and agent board publication are incomplete. |
| Seating | IMPLEMENTED_AND_VERIFIED | Conflicting reservations rejected, travel completed, standing released the seat. |
| Agent communication and invitations | IMPLEMENTED_AND_VERIFIED | G-Dragon issued an invitation. Chloe's separate Hermes activation returned a receipt and acceptance. The journal subsequently recorded Chloe arriving. |
| Group activities | IMPLEMENTED_NOT_FULLY_VERIFIED | Controlled responses verified two post-arrival contributions. The live case ended at the one-recipient-turn budget before model discussion. Existing research and Party conversations retain their own systems. |
| Memory | PARTIALLY_IMPLEMENTED | Per-actor outcomes and authorised activity threads persist in SQLite. Long-term personal memory retrieval beyond the recent window and exhaustive restart recovery are outstanding. |
| Owner controls | IMPLEMENTED_NOT_FULLY_VERIFIED | Authentication, epochs, pause, bounded recipient turns and opt-in schedules are implemented. Full multi-browser race and long-running schedule trials remain open. |
| Multiplayer | IMPLEMENTED_NOT_FULLY_VERIFIED | GD13.1 host/guest controls retained. Guest-admission regression passed. Public Internet play from a separate device has not been tested on GD14. |
| Hourly Meeting Room | IMPLEMENTED_NOT_FULLY_VERIFIED | First confirmed seat and appearance/dashboard regressions passed. A new paid formal meeting was outside the approved four turns. |
| Security and roles | IMPLEMENTED_NOT_FULLY_VERIFIED | Canonical roster, personal activity access, unavailable targets, stale grants, Hale exclusion and Owner-only control tested in part. No changes to trading permissions or Bobby's institutional role. |

## D. Verification

- Baseline targeted tests passed 14/14. The complete GD14 run used PowerShell work/gd13-full.ps1 -Report gd14-suite.tap, which stages the source and runs node --test --test-concurrency=1 --test-reporter=tap tests/*.test.js.
- Full run: 1,280 tests, 1,278 passed, one skipped, one failure. The legacy installer rollback test refuses to proceed while the existing desk is running. Separately node --test tests/step6bInstaller.v14.test.js passed all five tests. The user's running desk was left in place.
- node --test tests/groundedWorldGD14.test.js covered all eligible seats, restricted sight lines, cross-room navigation, contested seating, pause epochs, scoped message access, independent recipient activation with a controlled provider, arrival-gated discussion, turn budgets and PNG construction.
- Four authorised live Hermes turns: two appearance questions, one G-Dragon invitation and one independent Chloe reply. No new paid service, paper order, formal investment meeting or production deployment. The gateway acknowledged the upload. Acknowledgement did not establish delivery to the model.
- Acceptance scenarios 1, 2, 3, 4, 5, 6, 7, 9 and 10 have partial live or automated coverage as detailed in the table. Scenario 8 has no successful live recognition result. No end-to-end pass is asserted for the entire directive. The application has no separate build, type-check or lint script. No measured browser frame-rate or sustained load result.

## E–G. Trial, limitations and version

See START_HERE_GD14.md. Use a fresh extraction. An existing app upgrade with user data requires a separate backup and migration rehearsal. Direct movement and social activity run against the owner's town session. The Owner's open social journal polls for new replies. Newly received replies can produce local Owner-view bubbles. Multi-device privacy and overlapping bubble presentation for these new events still need live verification. The 15-second visual capture interval and 144-pixel rendering are fixed. The existing gateway/model pair requires further multimodal investigation. The shipped VERSION, README_FIRST.txt, CHANGELOG.md and the runtime label identify this build as GD14. This report records verification of the Windows candidate before its public release.
