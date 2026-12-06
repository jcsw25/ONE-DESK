# ONE DESK — MASTER DIRECTIVE GD12
## Living World Intelligence, Multiplayer & Meeting Synchronization

**Version:** GD12  
**Baseline:** Latest local GD11 Living World build  
**Priority:** Critical  
**Type:** Regression restoration, agent runtime integration, multiplayer functionality and system stabilization

# BEGIN MASTER DIRECTIVE

## 0. EXECUTIVE OBJECTIVE

Implement GD12 as a unified upgrade to ONE DESK's existing Living World.

The Living World must evolve from an environment where AI characters primarily move and display conversations into a functioning shared environment where AI agents can perceive, reason about and interact with their surroundings.

The Owner must also be able to invite a friend using a simple copyable link, add that friend to an existing party, and converse with AI agents together.

Finally, restore the previously working speech-bubble system in the Open World boardroom.

**GD12 must achieve three outcomes:**

**A. Live Meeting Speech Restoration**

Agents attending meetings must visibly speak their actual recorded responses through speech bubbles above their characters.

**B. Agent Perception and World Actions**

Agents must receive accurate observations of their surroundings and execute real in-world actions through validated backend tools.

**C. Multiplayer Invitations and Shared Party Chat**

The Owner must be able to invite a friend into the same live session and share a persistent, permission-controlled Party conversation with AI agents.

These three systems must operate on the same authoritative world state.

Do not implement disconnected demonstrations, simulated interactions or duplicate systems.

---

# PART I — BASELINE AND ARCHITECTURE

## 1. ESTABLISH THE CURRENT SYSTEM

Start from the latest local working tree.

Before modifying code:

1. Record the current Git revision and working-tree changes.
2. Identify the latest previous version where meeting speech bubbles worked.
3. Inspect the existing Living World renderer.
4. Inspect the map and entity registry.
5. Inspect navigation, collision and character movement.
6. Inspect party membership and follow behavior.
7. Inspect the chat routing and message persistence systems.
8. Inspect multiplayer invitations, sessions and connection handling.
9. Inspect the existing AI agent runtime and available tools.
10. Inspect the Hourly Meeting Room's actual meeting records and events.

Classify each relevant capability as:

- Working and verified.
- Implemented but defective.
- Partially implemented.
- Missing.
- Uncertain pending verification.

Do not replace functioning systems unnecessarily.

## 2. ONE AUTHORITATIVE WORLD STATE

The backend must be the authoritative source of truth for shared world state.

The world service must maintain or reference:

- Sessions and connected players.
- Agent identities and character entities.
- Actor positions and current rooms.
- Movement and navigation state.
- Interactive objects and occupancy.
- Party membership and invitations.
- Follow relationships.
- Chat threads and authorized participants.
- Meeting attendance and speaking state.
- World events and completed actions.

The frontend renders this state; it must not independently invent authoritative outcomes.

Reuse existing systems wherever possible.

There must be one canonical actor per agent per session, one authoritative party roster, and one Party thread per party.

Prevent duplicate actors, conflicting memberships and inconsistent state between connected clients.

---

# PART II — RESTORE LIVE MEETING SPEECH

## 3. DIAGNOSE THE SPEECH-BUBBLE REGRESSION

In a previous GD11 version, speech bubbles appeared above agents during meetings.

In the current version, agents still arrive and sit in the boardroom, but their speech bubbles disappear or fail to render.

This is a regression.

Compare the current code against the last working implementation.

Investigate:

- Speech-bubble components.
- Meeting event subscriptions.
- Agent-to-character identity mapping.
- Active speaker state.
- Streaming response handling.
- Transcript updates.
- CSS visibility, layering and positioning.
- Bubble lifecycle and display duration.
- Room transitions and component mounting.

Identify and document the actual root cause.

Restore the previously working implementation wherever feasible.

## 4. LIVE BOARDROOM SPEECH

When a meeting participant produces an actual recorded response:

1. Identify the speaker using the meeting participant ID.
2. Resolve the corresponding Living World character.
3. Display a speech bubble above that character.
4. Populate it with actual meeting dialogue.
5. Update progressively if genuine streaming content is available.
6. Show a readable excerpt for longer responses.
7. Keep the bubble visible for an appropriate duration.
8. Transition correctly when another participant begins speaking.

The complete dialogue remains available in the existing Hourly Meeting Room transcript.

Do not fabricate dialogue.

Do not display incomplete or unverified drafts as final decisions.

## 5. BOARDROOM AND MEETING SYNCHRONIZATION

The Open World boardroom and the existing Hourly Meeting Room must use the same meeting session and records.

When a meeting is convened:

- Agents receive attendance instructions.
- Their characters navigate to the boardroom.
- They occupy assigned seats.
- Presence indicators reflect actual attendance.
- Speech bubbles reflect recorded meeting responses.
- The Owner can click the boardroom to open the existing Hourly Meeting Room interface.
- Closing the meeting interface returns the Owner to the Open World without terminating the meeting.

The boardroom must not operate a separate meeting engine.

## 6. MEETING REGRESSION TESTS

Test:

- Consecutive speakers.
- Long responses.
- Streaming responses.
- Late arrivals.
- Missing responses.
- Refreshing during an active meeting.
- Opening and closing the meeting overlay.
- Re-entering the boardroom.
- Correct character attribution.

Add automated regression tests so future versions cannot silently remove meeting speech bubbles.

---

# PART III — AGENT WORLD PERCEPTION

## 7. GIVE AGENTS THEIR OWN LIVE VIEW

Before every Living World agent chat turn or world-triggered decision, provide a fresh observation from the agent's actual position.

Do not use the Owner's camera as the agent's viewpoint.

Each observation must include:

**Location and movement**

- Current room.
- Position.
- Movement state.
- Current destination, if any.
- Whether the agent is sitting, standing or navigating.

**Party information**

- Confirmed party members.
- Party leader.
- Pending invitations.
- Follow state.
- Relevant membership changes.

**Nearby surroundings**

- Visible actors.
- Nearby interactive objects.
- Exits and accessible routes.
- Stable entity identifiers.
- Relative directions or distances.
- Available interactions.

**Recent events**

- Relevant conversations.
- Confirmed party joins.
- Room transitions.
- Completed actions.
- Blocked actions and their reasons.

Every observation must include a timestamp and world-state revision.

Build observations from actual game state, not screenshots, generated descriptions or conversation history alone.

Distinguish nearby visible objects from publicly known destinations.

Respect actor-specific permissions.

Agents must not receive unauthorized access to restricted rooms, hidden objects, private conversations or Owner-only information.

If state is stale, refresh it once. If state cannot be obtained, explicitly report the limitation.

## 8. PERCEPTION MUST AFFECT CONVERSATION

An agent's responses must reflect its actual observations.

Example:

The Owner and G-Dragon are standing together at Headquarters.

The Owner asks:

"Where are we, who's with you, and what's nearby?"

G-Dragon should identify the actual current location, confirmed party members and nearby visible entities using live world state.

If the party moves to another location, the agent's next observation must reflect that change.

The agent must not continue describing Headquarters after leaving it.

A character following the Owner visually does not, by itself, constitute agent awareness.

---

# PART IV — REAL AGENT WORLD ACTIONS

## 9. EXPOSE VALIDATED WORLD TOOLS

Expose typed world actions through the existing agent runtime.

Required capabilities:

1. Observe the current surroundings.
2. Move to a known destination.
3. Follow the party leader.
4. Stop following.
5. Inspect an object.
6. Enter an accessible room.
7. Sit in an available seat.
8. Stand up.

Use stable entity IDs.

The AI model chooses an appropriate action. The authoritative world service executes it.

Do not allow the model to directly manipulate client rendering state.

## 10. ACTION EXECUTION AND VALIDATION

Before executing an action, validate:

- Actor identity.
- Session identity.
- Permissions.
- Target existence.
- Interaction range.
- Reachability.
- Collision rules.
- Seat occupancy.
- Party membership.
- Current actor state.

Derive actor identity from the authenticated runtime.

Each action must return a unique action ID and a meaningful status:

- Queued.
- In progress.
- Completed.
- Blocked, with a specific reason.

An agent must not claim to have arrived while its movement is merely queued.

Actions must be idempotent where appropriate.

Retries must not duplicate movement, object interactions or seat reservations.

Two actors cannot occupy the same exclusive seat.

## 11. IMPLEMENT REAL INTERACTIVE OBJECTS

As an initial verified implementation, support:

**Inspectable object**

At least one existing world object must be inspectable.

The agent must be able to identify it, inspect it through the world service and receive a real observation result.

**Ideas Studio seat**

At least one seat inside Ideas Studio must support actual occupancy.

The agent must be able to navigate to the room, enter it, approach an available seat and sit.

The resulting state must be visible to every authorized connected client.

## 12. EVENT-DRIVEN AGENT REACTIONS

Agents should be capable of responding to relevant world events without waiting for another Owner message.

Examples:

- A confirmed party invitation.
- A party member entering a room.
- A requested movement completing.
- A blocked route.
- A seat becoming unavailable.

Deliver relevant events to a bounded agent decision loop.

Do not invoke an AI model every animation frame.

Use deterministic navigation and animation between meaningful decisions.

Apply rate limits, action budgets, loop prevention and failure handling.

Keep Living World actions separate from external tools, financial trading permissions and Owner-only administrative controls.

---

# PART V — MULTIPLAYER INVITATIONS

## 13. INVITE A FRIEND — USER INTERFACE

Keep **Invite a friend** in the top-right Living World toolbar.

Clicking it must open a compact invitation dialog.

The dialog must contain:

- A selectable share URL.
- A prominent **Copy link** button.
- A clear copy confirmation only after successful copying.
- Manual-copy support.
- An appropriate error and Retry control if link generation fails.

Do not require the Owner to navigate through technical network setup screens.

Do not show an indefinite public-address verification spinner.

## 14. FIX THE EXISTING INVITATION FAILURE

The current observed failure is that Invite a friend waits for public-address verification instead of providing a usable link.

Investigate the existing invitation and relay initialization path.

Identify the root cause.

Reuse a reachable hosted join route or initialize the existing relay when multiplayer starts.

The invitation click must not unexpectedly trigger a first-time download or indefinite network initialization.

Never present localhost, private LAN addresses or unverified endpoints as shareable public links.

If the route cannot be verified, return a specific error with Retry.

Do not display a misleading success state.

## 15. FRIEND JOIN FLOW

The expected experience:

1. Owner clicks Invite a friend.
2. Owner copies a verified invitation link.
3. Owner sends the link to a friend.
4. Friend opens it in a normal browser.
5. Friend enters a display name.
6. Friend joins the same live world session.
7. Both players see each other's characters.

The guest must not require a software download or the Owner's credentials.

Invitation links must be:

- Session-scoped.
- Expirable.
- Revocable.
- Restricted to guest permissions.

Handle invalid, expired, full and ended sessions with clear messages.

Only show Meet friend and Friends chat when a friend is connected.

Only show End visit when the host has an active visit they are authorized to end.

---

# PART VI — SHARED PARTY AND AGENT CONVERSATIONS

## 16. PARTY MEMBERSHIP

Joining the world must not automatically grant access to the Owner's Party.

Connected friends must appear in the existing Colleagues interface.

Provide the same **+** party invitation affordance used for other eligible characters.

Before admitting a friend, clearly notify the Owner that the friend will gain access to the current active Party transcript.

After confirmed admission:

- The friend appears in Your Party.
- Membership updates on both clients.
- The friend gains authorized access to the active Party conversation.
- Other unauthorized conversations remain inaccessible.

## 17. SHARED PARTY CHAT

Reuse the existing bottom chat panel.

All authorized Party members must be able to:

- Read earlier messages from the active Party thread.
- Send messages.
- Receive new messages live.
- Address participating AI agents.
- See agent replies.
- Reconnect without losing authorized conversation history.

Do not merge Private, Friends, Nearby or Town messages into Party.

Party membership must be validated server-side for:

- Reading history.
- Sending messages.
- Subscribing to updates.
- Receiving agent replies.

Removing a member must immediately revoke future access, including subscriptions and history retrieval.

## 18. MULTIPLAYER AGENT CONVERSATIONS

Either the Owner or an admitted friend can address G-Dragon or another eligible party agent.

The system must:

1. Identify the requesting player.
2. Verify Party membership and permissions.
3. Route the message to the canonical agent identity.
4. Provide the agent's fresh world observation.
5. Include the authorized shared Party conversation.
6. Execute the agent response through the existing runtime.
7. Persist the response once.
8. Broadcast it to authorized Party members.
9. Display the correct speaker label.

Agent responses must be visible to both players.

Do not generate separate replies for each connected client.

Private conversations must remain private.

## 19. RECONNECTION AND CONSISTENCY

On reconnection:

- Restore the player's world session where permitted.
- Restore authorized Party membership.
- Restore ordered Party messages.
- Reconcile actor positions and action states.
- Prevent duplicate characters.
- Prevent duplicate messages.
- Prevent repeated tool execution.

Use stable event IDs and appropriate deduplication.

---

# PART VII — END-TO-END ACCEPTANCE TESTS

## 20. TEST ENVIRONMENT

Use two real browser sessions connected through different networks and the configured real agent runtime.

Mock-only testing is insufficient for final acceptance.

Do not claim cross-network multiplayer functionality based solely on localhost tests.

## 21. TEST A — AGENT PERCEPTION

At Headquarters:

1. Add G-Dragon to the Owner's Party.
2. Ask: "Where are we, who's with you, and what's nearby?"
3. Do not supply the answers in the prompt.
4. Verify the response against actual world state.
5. Move to another area.
6. Ask the same question.
7. Verify that the response changes appropriately.

Repeat the perception test with a second agent.

Verify that restricted information is not disclosed.

## 22. TEST B — MULTIPLAYER INVITATION

1. Generate an invitation link.
2. Copy it.
3. Open it from another network.
4. Join as a guest.
5. Verify both characters appear in the same world.
6. Verify movement updates on both clients.
7. Verify the guest cannot access Party before admission.

Test invalid, expired and revoked invitations.

## 23. TEST C — SHARED PARTY CHAT

1. Create an earlier Party message.
2. Add the connected guest to Party.
3. Verify the guest can read that earlier message.
4. Have the guest send a new Party message.
5. Verify the Owner receives it.
6. Have the guest address G-Dragon.
7. Verify both clients receive the same recorded agent reply.
8. Verify Private messages remain inaccessible.

Remove the guest and verify immediate access revocation.

## 24. TEST D — AGENT ACTIONS

From the guest's Party chat, send:

"G-Dragon, go to Ideas Studio and sit in a free seat."

Verify:

1. G-Dragon receives an accurate world observation.
2. The runtime selects appropriate world tools.
3. The backend validates and executes the action.
4. G-Dragon's existing character navigates to Ideas Studio.
5. The character enters the room.
6. The character occupies a valid available seat.
7. Both players see the same result.
8. The agent confirms completion only after the backend reports completion.

Repeat with an occupied seat and blocked route.

The agent must choose a valid alternative when possible or report an accurate blocker.

## 25. TEST E — AUTONOMOUS EVENT RESPONSE

Trigger a confirmed Party event without sending another chat message.

Verify the agent can receive the event and perform an appropriate permitted action.

Ensure the system does not enter an uncontrolled decision loop.

## 26. TEST F — MEETING SPEECH RESTORATION

Convene a real Hourly Meeting Room session.

Verify:

1. Agents arrive in the boardroom.
2. Agents sit in their assigned seats.
3. Recorded dialogue appears above the correct characters.
4. Speech bubbles follow actual speaker changes.
5. The meeting transcript remains authoritative.
6. Refreshing the world restores the correct meeting state.
7. Opening and closing the meeting interface does not interrupt the meeting.

Add regression coverage for these behaviors.

## 27. TEST G — SECURITY AND RELIABILITY

Verify:

- Unauthorized users cannot access private conversations.
- Guest users cannot execute Owner-only operations.
- Restricted rooms remain protected.
- Repeated actions do not create duplicate results.
- Concurrent seating requests cannot claim the same seat.
- Reconnection does not duplicate actors.
- Chat delivery does not duplicate messages.
- Invitation revocation works.
- Agent tool failures produce accurate error messages.

---

# PART VIII — IMPLEMENTATION SEQUENCE

## 28. REQUIRED ORDER

Implement GD12 in the following sequence:

**Phase 1 — Baseline and regression diagnosis**

Inspect the current build, identify working systems and locate the meeting speech regression.

**Phase 2 — Speech restoration**

Restore meeting speech bubbles and verify synchronization with the existing Hourly Meeting Room.

**Phase 3 — Shared world-state integration**

Ensure the renderer, world service and agent runtime reference consistent authoritative state.

**Phase 4 — Agent perception**

Implement fresh actor-specific observations and connect them to agent conversations.

**Phase 5 — Agent actions**

Implement validated world tools, movement, object inspection, seating and event-driven responses.

**Phase 6 — Multiplayer invitation repair**

Fix the existing invitation route and provide a working copyable link.

**Phase 7 — Shared Party integration**

Implement guest admission, shared Party history, authorized agent messaging and reconnection behavior.

**Phase 8 — Full integration testing**

Verify the entire experience using real browser sessions and the configured agent runtime.

Preserve existing functionality throughout all phases.

Do not proceed past unresolved critical integration failures while claiming the overall feature is complete.

---

# PART IX — HANDOFF AND RELEASE GATE

## 29. REQUIRED DELIVERY REPORT

When implementation is complete, provide:

1. Baseline Git revision.
2. Root cause of the speech-bubble regression.
3. Root cause of the multiplayer invitation verification wait.
4. Summary of architecture changes.
5. List of modified files.
6. Implemented agent perception capabilities.
7. Implemented world action tools.
8. Multiplayer and Party permissions.
9. Automated test results.
10. Real-browser integration test results.
11. Remaining limitations or blockers.
12. Git commit reference.

Provide a recording or trace demonstrating:

Party message → agent observation → selected tool action → backend confirmation → synchronized result visible in both browsers.

Do not fabricate test results.

Do not describe an untested capability as verified.

## 30. NON-NEGOTIABLE CONSTRAINTS

- Preserve the latest GD11 functionality.
- Do not replace existing systems without demonstrated need.
- Do not fabricate agent awareness.
- Do not simulate tool execution through dialogue.
- Do not create a second meeting engine.
- Do not create duplicate party or chat systems.
- Do not leak restricted conversations.
- Do not bypass Owner permissions.
- Do not permit world actions to authorize financial trades.
- Do not claim success before the backend confirms it.
- Do not deploy without Owner authorization.

# FINAL DEFINITION OF DONE

GD12 is complete only when:

**1. Meetings work visibly.**  
Agents attend the existing Hourly Meeting Room and display their actual dialogue in speech bubbles.

**2. Agents understand their surroundings.**  
They can identify their actual location, nearby objects, party members and relevant world events.

**3. Agents can act in the world.**  
They can navigate, inspect, follow, enter rooms and sit through real validated backend operations.

**4. Multiplayer invitations work.**  
The Owner can copy a verified link and a friend can join the same world from another network.

**5. Party conversations are genuinely shared.**  
Both players can converse with the same AI agents, see the same recorded replies and observe the same completed world actions.

**6. The system remains secure and stable.**  
Permissions, reconnection, event ordering, identity consistency and regression protections are verified.

The intended result is not merely a more animated interface.

It is a persistent, synchronized environment in which human players and AI agents can communicate, collaborate and act within the same world.

**Restore what worked. Connect what is disconnected. Implement real agency. Verify the complete experience.**

# END MASTER DIRECTIVE GD12