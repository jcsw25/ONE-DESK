# GD14 integration map

Audited the local GD13.1 release at a177b6b078c67182d533984409a50ff238f5a1ac on gd13-free-text-meetings. The working branch is gd14-grounded-world. Paths below start at application/ONE_DESK_MAIN/nexus. Earlier manual edits to historical documents are outside this change.

| Area | Source of authority and proposed integration | Compatibility check |
| --- | --- | --- |
| World | Express routes in institution/world/routes.js poll the SQLite-backed presence engine. institution/world/store.js owns world_meta, players, chats and the hash-chained world_log. Add namespaced metadata and reuse its transaction primitives. | Existing player and party records, restart |
| Movement | institution/world/agency.js and movement.js own actions, seat reservations, follow paths and route interpolation. public/world/map.js defines collision in map pixels, room extents and exterior approaches. public/world/table-map.js supplies shared seating. Extend these services. | Doors, office walls, seat conflicts, interrupted paths |
| Perception | agency.observe currently checks room and radius, includes a narrow seat list and supplies a hash of all positions. Add geometry-filtered observation and functional object descriptors here. | All eligible identities, private rooms and hidden objects |
| Rendering | public/world/scene.js draws the canvas with public/world/avatar.js, shared map geometry, sprite art and walking animation. public/world/social.js presents direct, party and other scopes. Extend the chat header and reuse these assets for authorised visual capture. | Guest contract, no private DOM capture, camera independent of Owner |
| Identity | institution/roster.v1.3.json has 29 seats, 28 with ordinary profiles and one isolated seat. store.seats also contains four specialist service roles. Preserve canonical IDs and specialist integrations. | Bobby's read_only_review and Hale isolation |
| Runtime | hermesMessaging.converse discovers Hermes and opens a restricted WebSocket model session. It already accepts image attachments and a validated world completion hook. messengerGroups.js handles party participants. institution/world/case-thread.js stores independently attributed session messages. | Independent activation, privacy, failure and budget |
| Auth | governanceRuntime.js and meetingSessionsGD8.js authenticate Owner routes. routes.js supplies a separate HttpOnly town visitor identity and same-origin checks. visits.js exposes a separate allowlisted guest listener. | Owner grant, revoked guest and separate visitors |
| Institutional work | life.js, research-desk.js, table-places.js, board-call.js, gd13-meeting.js already own research referrals, seating and the first-seated dashboard transition. They outrank informal activities. | Existing GD12/GD13 tests and saved meeting |
| Runtime & tests | Windows batch launcher, Node, Express, vanilla browser JavaScript, Canvas, HTTP polling, streamed NDJSON, Hermes WebSocket. npm start is the only package script. Tests use node:test. No repository build, type-check or lint script in nexus/package.json. | Windows launch from a separate installation |

Before edits, 14/14 relevant tests passed on temporary local ports using node --test tests/livingWorldGD12.test.js tests/livingWorldGD13.test.js tests/freeTextAndInvitesGD13.test.js tests/party-events-gd13.test.js. The GD13.1 full-suite record had 1,274 passes, one skip and one installer rollback refusal while the real installation was running. The rollback suite passed separately.

New modules are warranted for geometry-filtered perception, bounded social coordination, actor-view image processing and the Owner controls. The existing registry, world store, movement controller, Messenger and formal board remain the integration points.
