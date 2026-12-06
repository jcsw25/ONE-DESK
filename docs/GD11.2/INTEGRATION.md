# How GD11.2 connects to ONE DESK

## A single case from first question to board referral

1. An existing GD07 research assignment provides the lead, reviewer, question and case ID. A physical table start commissions a case through that same service. The GD11 world worker checks for eligible assignments under an expiring collaboration mandate.
2. The lead receives their question, eligible colleagues and responsibilities. They can decline, or identify a gap, choose a colleague and write an opening. The opening is delivered when the walkers reach each other. The specialist can reply and request a table or a follow-up. A delegated task has its own canonical action ID and accountable colleague.
3. The existing GD10 investigation runner retrieves evidence and conducts independent, challenge, revision and synthesis turns. Table participants share the current symbol and timestamped chart context. Independent turns have separate inputs. A receipt ties the named seat, assigned model, output and reported usage to its contribution. The group thread references the original research receipts. Reading a report does not re-run the model.
4. Source-backed findings, unanswered questions and review exchanges can be referred once to the existing committee. The board shows the original case reference. Opening a board debate uses its ordinary consent and budget checks. Validation for institutional memory is a separate Owner action.
5. Source events and outcomes produce durable notices. When an agent is available and the Owner is present, the world pathfinder computes the route. Observing, walking, changing tabs, seating, chart rendering and the delivery queue do not make a model request.

## Source map

Paths below are relative to `application/ONE_DESK_MAIN/nexus`.

| Component | Where to look |
| --- | --- |
| Case state machine, mandates, tasks, chart snapshots, notifications and referrals | `institution/world/research-desk.js` |
| Participant identity, staff availability, world state, pathfinding, seating and authenticated operations | `institution/world/routes.js`, `institution/world/table-places.js`, `public/world/table-map.js`, existing world movement and lifecycle |
| Case transcript and references to research receipts | `institution/world/case-thread.js`, `messengerGroups.js` |
| Source verification, independent findings, supplements, challenge, revision, synthesis and approved memory | `institution/institutionGD10.js`, existing research SQLite database |
| Chart and recorded last observation | `institution/globalHistoryGD05.js`, `public/chart-gd05.js`, `public/world/market-directory.js`, `public/world/research-chart.*` |
| Owner access and Officer inspection | `meetingSessionsGD8.js`, `officerHale.js`, `institution/world/officer-case-read.js`, Officer station client |
| Physical menus, character speech/approaches, overlay, nearby activity and case browser | `public/world/client.js`, `scene.js` and `social.js` under `public/world`, `public/world/research.js` and `research.css` |
| Research Room and Hourly Meeting Room registers | `public/world/research-register.js`, `institution/world/board-call.js`, `institution/investmentCommitteeV60.js` |

## State, permissions and limits

- Collaboration tables use the existing local research SQLite database. They hold case state, a durable transcript, unique origin IDs for notices, source-linked referrals and timestamped chart history. Changes use the existing same-origin Owner session at `/api/governance/gd112-room`. Player movement and guest visits retain their ordinary endpoints. The authenticated host receives the extra case activity.
- The world worker can continue authorized research while the browser is closed and the ONE DESK server is running. Notifications wait if the Owner is away. Refreshes use stored receipts. Interrupted dispatches that cannot be reconciled are recorded for review.
- At most three cases can be active. The native investigation runner enforces its six-run daily ceiling. Autonomous collaboration accepts one to three cases over 24 hours and 7–16 local turns per case. A manual table needs one independent turn per seat plus three review turns. All GD11.2 turns share a rolling 64-call ceiling. Read-only observation, animation and chart rendering are independent of this allowance.
- A regular conversation or activity may delay a low-priority approach. An active board meeting takes priority over its room and participating staff. Only one approach is shown at a time. The Owner can defer eligible notifications for 15 minutes, one hour or the next visit.
- The dedicated Officer service checks its own credential and an explicit, case-specific inspection grant. Revocation ends further access. A restricted Officer referral displays only a restricted notice outside the Officer station. Public multiplayer responses do not carry the professional case data.
- Charts include the provider, observation time and available volume. A feed failure is visible. If a stored series is available it can be shown with its age. Findings are model interpretations of evidenced observations. The Owner reviews sources and limitations before validating a conclusion.

[Acceptance evidence](ACCEPTANCE.md) · [Explore the world](../../../START_HERE_GD11_2.md)
