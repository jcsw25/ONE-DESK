# ONE DESK / JARVIS GD12 — implementation and verification report

**Status: release candidate; partial directive acceptance. Not a production-ready or fully accepted GD12.**

## Baseline and source provenance

- Input: uploaded `ONE_DESK_JARVIS_GD11_2(1).zip` and uploaded GD12 directive, preserved unchanged.
- Recovered baseline Git revision: `921fb6c4ab2bd4a8e0769d20f5804bb0cd8263c0`.
- GD12 source revision: `68b187bc1c49e0b85d0c3f4d5feec0f70a2d911e` (local branch `gd12-candidate`, not pushed or deployed). Incremental `GD12_SOURCE_UPDATE.bundle` requires the recovered baseline history. The Windows launcher creates a separate application-root checkpoint from its SHA manifest if required.
- No paid model requests, Internet relay downloads, deployment, financial execution or changes to existing account data were performed.

## Changes and root-cause findings

1. **Meeting speech:** In GD11.2 the existing board speech renderer was coupled to the selected Board chat tab. Selecting another tab stopped board dialogue processing. GD12 separates receipt processing from the selected chat view, maps existing recorded meeting speaker identities to scene actors, and uses existing speech-layer positioning. It displays a bounded excerpt from real records and uses genuine draft content when provided by the meeting runtime. No second meeting engine. This is a source-level restoration; a real meeting and all streaming/refresh transitions have not been verified.
2. **World observations and actions:** Added `agency.js`, backed by the existing world store and navigation graph. Observations include actor position, area, nearby actors/objects, accessible destinations, party information, timestamp, and state identifiers. Hale and the restricted tower are excluded. Existing Hermes direct and group conversations receive actor-specific context (except the separate JARVIS local path). The model may emit a structured action command; the backend validates the actor, party, target, range for inspection, path, and seat availability; records action identifiers; and returns real execution status. Movement progress is computed from stored paths; two Ideas Studio seats and a wish board are registered. No model can directly change client graphics. Party following is calculated by backend snapshots; this is not yet a complete collision-aware navigation replacement for every follow/research situation. Action completion is reconciled when snapshots are requested, not a dedicated background worker. This is structured command parsing through existing messaging, not a provider-native tool calling interface. Actions are limited to available party actors. The system does not yet guarantee autonomous alternative-seat selection, fresh observation for every agent runtime, or natural-language completion messages after all queued actions.
3. **Events:** Added an opt-in, four-call/hour budget for an agent reaction to confirmed party admission. Other event-driven triggers specified in GD12 are not yet fully connected. The governance route requires a healthy Owner governance environment. This is not a continuously autonomous simulation.
4. **Invitations:** The earlier invitation path could start by downloading the Windows Cloudflare helper and then wait for public verification. The exact network failure on the user's PC is unknown. Separate preparation from link generation, limit verification to 35 seconds, retain a specific failure and Retry, and display a selectable verified link with truthful copy feedback. Existing Windows-only Internet relay and same-network mode are preserved. A new install may need explicit one-time preparation. This does not prove public reachability, and no public URL has been invented.
5. **Party chat:** Reuses the existing Messenger group service and guest visit server. One backend-associated Party thread per Owner world identity, with roster synchronization and conservative legacy-thread linking. The guest sees only the admitted party history and can send an addressed request; the same recorded response is shared. Admission requires explicit host confirmation; removal revokes future reads and sends, and a grant check blocks pending guest-triggered world actions. Guest allowance is 12 messages per visit, an intentional cost-control decision. Private chats are not merged. Guest visit state is in memory; browser reconnection during an active visit is supported by the existing session, but server-restart guest recovery and comprehensive cross-client event delivery are not implemented or verified. The code uses existing polling rather than a new subscription system.

## Verification evidence

| Test run | Result | Scope |
|---|---|---|
| Existing focused world/research/Messenger tests | 39 passed / 39 | Before latest tightening; offline/local |
| Full Node suite (initial extracted GD12 build) | 1,236 passed, 5 failed, 1 skipped / 1,242 | Four inherited missing legacy fixtures/launcher tests; fifth missing Git checkpoint; not rerun in full after final edits |
| Latest focused GD12/visit/Messenger tests | 16 passed / 16 | Local HTTP and controlled model responses |
| Final application-root checkpoint + GD12 tests | 7 passed / 7 | Five GD12 tests and two evolution tests, with correct application Git root |
| Release SHA check | 1,082 / 1,082 matched | Application source integrity |

The fifth initial failure was `evolutionHermesPatchV850.test.js`: extracted source lacked an application-root Git checkpoint. A trial with only the outer repo also failed because patch paths were relative to the application. The existing manifest-based bootstrap created the proper checkpoint and the focused rerun passed. Do not combine the separate test runs into a claimed full-suite result. The four inherited failures in GD11.2 were `liveDesktopReadiness.test.js`, `researchHandoffsViewer.v14.test.js`, `step5ServerPatch.v14.test.js`, and `step6bInstaller.v14.test.js`. One platform-specific check was skipped. Raw logs are provided in `GD12_EVIDENCE`.

The five GD12 tests cover position observation and restricted data exclusion, navigation and seat reservation conflict, action request deduplication and truthful blocked responses, real local HTTP guest admission/history/send/revocation, and a single persisted existing Messenger response with a controlled model fixture. They do **not** prove a real model selected an appropriate action, nor that two external browsers see the same action. No complete cross-network trace was obtained. The full security and meeting acceptance suites from the directive remain open.

## Changed source files

Relative to `ONE_DESK/application/ONE_DESK_MAIN/nexus/`:
- `institution/world/agency.js` (new)
- `institution/world/routes.js`, `institution/world/visits.js`, `institution/world/visit-tunnel.js`
- `hermesMessaging.js`, `messengerGroups.js`, `meetingSessionsGD8.js`
- `public/open-world.html`, `public/world/scene.js`, `public/world/social.js`, `public/world/research.js`, `public/world/guest.js`, `public/world/visit-host.js`
- `tests/livingWorldGD12.test.js` (new)

Additional packaging changes: `START_ONE_DESK_V900.bat`, `RELEASE_SHA256.json`, new root GD12 launcher, quick start, source update bundle, evidence and this report. Historical GD11.2 manifests and bundles are retained as historical evidence, not current file checksums.

## Release gate and remaining work

GD12 directive sections 20–27 require real browser sessions on different networks and configured model execution; those are not accepted here. Specifically verify live board speaker switching, late arrival, overlay/reentry and refresh; real agent location questions before/after movement; a genuine model-driven Ideas Studio action from a guest and both clients' result; public invite from another network; expiry/revocation and reconnection; all security tests; event reactions beyond party admission; and a complete regression run in the final Windows installation. The release must remain a candidate until these pass. The complete original directive is included at `ONE_DESK/docs/GD12/DIRECTIVE.md`.

Use a separate extracted folder, keep GD11.2 available and back up mutable data. No real trading authority was added. Do not replace the production installation or use this as a fully accepted release.
