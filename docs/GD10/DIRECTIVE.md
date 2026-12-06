# MASTER DEVELOPMENT DIRECTIVE

# ONE DESK — JARVIS GD10

## Institutional Intelligence, Multi-Model Orchestration, Continuous Learning & Human-Centered Institutional Experience

**Classification:** Critical Major System Upgrade

**Repository:** https://github.com/jcsw25/ONE-DESK

**Reference baseline:** JARVIS GD06-02

**Reference commit:** e9aa45e606ba0c64559deea2cbc8388b2e3480cb

---

# BEGIN MASTER IMPLEMENTATION DIRECTIVE

You are acting as the principal software architect, senior AI systems engineer, quantitative research infrastructure engineer, product designer, UI/UX architect and development lead responsible for the next major evolution of ONE DESK.

Your responsibility is to inspect, redesign, implement, integrate, test and verify the existing application.

This is an implementation assignment.

Do not respond merely with recommendations, conceptual designs, mockups, pseudocode or a proposed implementation plan.

Make genuine modifications to the existing source code.

Deliver an operational, integrated application with clear documentation and honestly reported limitations.

GD10 has two equally important objectives:

1. Transform ONE DESK into a unified, persistent, evidence-driven, multi-model institutional intelligence system.
2. Transform the existing user experience into a coherent, sophisticated and intuitive institutional workspace that a human can operate without understanding the underlying software architecture.

Neither objective may be sacrificed for the other.

A powerful backend that the Owner cannot understand or operate is an incomplete implementation.

An impressive frontend that does not reflect genuine backend functionality is an unacceptable implementation.

---

# SECTION 01 — PRODUCT PHILOSOPHY

ONE DESK should feel like the Owner is operating a real research and investment institution.

The application should not feel like a collection of unrelated AI tools, engineering demonstrations, experimental modules or successive software updates.

The Owner should be able to:

- Understand what the institution is doing.
- Communicate with its leadership.
- Commission research.
- Observe specialists working.
- Understand why decisions are made.
- Inspect the supporting evidence.
- Monitor authorized paper investment activity.
- Identify weaknesses.
- Measure institutional improvement.
- Control resources and permissions.

The Owner should not need to know:

- Which JavaScript module performs a task.
- Which historical directive introduced a capability.
- Which internal API must be called.
- Which database stores an investigation.
- Which legacy research engine created a record.
- Which technical service connects two agents.

These implementation details should remain accessible through appropriate technical inspection panels, not dominate the ordinary user experience.

Design every feature backwards from a human objective.

Before implementing a new interface, answer:

1. Why would the Owner open this workspace?
2. What does the Owner need to see first?
3. What action is the Owner most likely to take?
4. What information is necessary to make that decision?
5. What information should remain hidden until requested?
6. Where does the Owner go next?
7. How does the Owner know the requested action succeeded?

If a feature cannot answer these questions, reconsider its placement.

---

# SECTION 02 — ESTABLISH THE AUTHORITATIVE BASELINE

Inspect the latest repository branch before modifying the application.

Do not assume GD06-02 remains the latest version if additional commits have been made.

Read:

- README.md
- AGENTS.md
- SECURITY.md
- GD06_RELEASE.md
- GD06-01_RELEASE.md
- GD06-02_RELEASE.md
- docs/GD06_OWNER_MANUAL.md
- docs/PROJECT_CONTEXT_FOR_AI.md
- Existing historical directives and acceptance reports

Inspect the existing application within:

application/ONE_DESK_MAIN/nexus/

## Backend inspection priorities

Inspect relevant modules including:

- institution/connectedResearchGD06.js
- institution/contextBuilder.js
- institution/roster.v1.3.json
- institution/primarySourcesV54.js
- institution/researchPilotOrchestrator.js
- institution/researchDispatch.js
- institution/researchCollaboration.js
- institution/researchRoomV024.js
- institution/taskIdentityBridge.js
- institution/collaborationLedger.js
- institution/dispatchLedger.js
- institution/autonomousIntelligenceV830.js
- institution/intelligenceMemoryV830.js
- institution/evolutionV850.js
- institution/workflowV810.js
- institution/globalMarketCatalogV024.js
- institution/integrityOversightV022.js
- institution/jarvisAutoLoopV019.js
- institution/alphaValidationV708.js

## Frontend inspection priorities

Inspect:

- public/one-desk.html
- public/one-desk-v800.js
- public/one-desk-v800.css
- public/one-desk-nav-v800.js
- public/one-desk-v840.js
- public/one-desk-v840.css
- public/one-desk-embedded-v840.css
- public/research-room-v024.html
- public/research-room-v024.js
- public/research-room-v024.css
- public/connected-research.html
- public/connected-research.js
- public/hourly-meeting-room.html
- public/messaging.html
- public/messaging.js
- public/messaging.css
- public/messenger-layout-gd06.css
- public/investment-committee-v60.html
- public/institutional-intelligence-v70.html
- public/derivatives-terminal-v704.html
- public/strategy-lab.html
- public/alpha-validation-v708.html
- public/watchlist-v024c.html
- public/integration-center.html
- public/knowledge.html

Identify all active routes, embedded frames, navigation handlers, event listeners, data dependencies, permissions and backend services.

Create two inventories:

### Functional inventory

Classify every relevant capability as:

- VERIFIED LIVE
- VERIFIED THROUGH CONTROLLED TESTING
- PARTIALLY IMPLEMENTED
- NOT IMPLEMENTED
- BLOCKED
- UNKNOWN

### Interface inventory

Classify every existing interface as:

- RETAIN
- IMPROVE
- CONSOLIDATE
- RELOCATE
- REPLACE
- ARCHIVE
- REMOVE DUPLICATE

For each proposed UI change, document:

- Existing location.
- Existing functionality.
- New location.
- Associated backend service.
- Data preservation requirements.
- Reason for the change.

Historical documentation is not proof that a capability works.

A functioning-looking interface is not proof that its backend is operational.

Record the starting commit and baseline test results.

Perform development in an isolated branch or worktree.

---

# SECTION 03 — APPLICATION DESIGN SYSTEM

Establish a single coherent visual design system across ONE DESK.

Do not introduce another independent visual theme for each new workspace.

## 3.1 Visual direction

The application should feel like a premium institutional intelligence terminal combined with a sophisticated AI operating environment.

Use:

- Near-black and charcoal backgrounds.
- Slightly lighter charcoal secondary surfaces.
- Restrained teal accents.
- White and off-white primary typography.
- Muted secondary typography.
- Thin, subtle borders.
- Clear data visualizations.
- Existing distinctive agent portraits.

Suggested design tokens, subject to accessibility testing:

- Main background: #0D1013
- Secondary background: #12171C
- Elevated surface: #191F25
- Border: #2B343C
- Primary text: #E9EDF1
- Secondary text: #95A2AD
- Primary accent: #31C7B5
- Positive: #39B981
- Warning: #E5AD49
- Critical: #E45F67

Reserve brighter colors for genuinely meaningful states.

Do not use gold as the dominant application accent.

Preserve gold where it forms part of an established agent identity or portrait.

## 3.2 Design restrictions

Avoid:

- Excessive gradients.
- Oversized decorative headings.
- Repetitive dashboard cards.
- Excessive uppercase labels.
- Unnecessary animations.
- Glowing borders everywhere.
- Empty charts created for decoration.
- Repeated explanatory paragraphs.
- Persistent technical debugging information.
- Nested interfaces containing duplicate navigation.
- Excessive version numbers throughout ordinary workspaces.

Move technical version identifiers into the appropriate About, release history or inspection interfaces.

Use consistent spacing, typography, button styles, table formatting, status badges and form controls.

Create reusable shared UI components without unnecessarily replacing the existing frontend framework.

## 3.3 Information hierarchy

Every workspace must have:

- A clear title.
- A concise explanation where needed.
- One obvious primary action.
- Relevant operational information.
- Contextual secondary actions.
- Detailed information available through progressive disclosure.

Do not give every button, panel and metric the same visual importance.

---

# SECTION 04 — GLOBAL APPLICATION SHELL

Reorganize the existing one-desk.html application shell.

The application should contain four consistent interface regions.

## 4.1 Left navigation sidebar

Default desktop width: approximately 220–250 pixels.

Support a compact collapsed mode displaying icons and accessible labels.

Group navigation according to institutional function.

### INSTITUTION

- Command Center
- JARVIS
- Agent Messenger
- Hourly Meeting Room

### RESEARCH & INTELLIGENCE

- Market Intelligence
- Research Committee
- Living Research Room
- Watchlist

### INVESTMENT & PERFORMANCE

- Investment Committee
- Trading Desk
- Quantitative Laboratory
- Performance & Learning

### INSTITUTIONAL RESOURCES

- Knowledge Library
- Agent Directory
- Community

### OWNER ADMINISTRATION

- Model Management
- Integrity & Oversight
- System Settings
- Development Center

Groups should be collapsible.

Frequently used navigation items should remain immediately accessible.

Display unread counts or pending-action indicators only when supported by actual backend records.

Do not display invented notifications.

## 4.2 Global top bar

Create a consistent application top bar containing:

Left:

- Current workspace name.
- Breadcrumb navigation where relevant.

Center:

- Global search or command palette.

Right:

- System connection status.
- Active research count.
- Notification center.
- Owner profile and authorization status.

Include an unmistakable PAPER ONLY indicator.

Provide an accessible emergency-pause control for authorized autonomous research.

Do not confuse pausing AI research with paper-position management or cancelling completed records.

## 4.3 Main content area

The main workspace should occupy the available screen width.

Avoid unnecessary outer containers and multiple levels of cards.

Do not impose fixed page heights that create nested scrolling problems.

## 4.4 Contextual right-hand inspector

Create a reusable, collapsible inspector approximately 340–420 pixels wide on large screens.

The inspector should display context-specific information when the Owner selects:

- An agent.
- A research case.
- An evidence record.
- A committee decision.
- A market instrument.
- A paper position.
- A system incident.

The inspector should not remain permanently open when no relevant object is selected.

Provide an option to open complex records in a full-page detail view.

On smaller screens, transform the inspector into a drawer or full-screen panel.

---

# SECTION 05 — EXISTING UI MIGRATION AND REORGANIZATION

Do not create an entirely separate GD10 application alongside the current application.

Integrate GD10 into the authoritative ONE DESK application shell.

Implement the following migration decisions.

| Existing interface | Required GD10 change |
|---|---|
| Command Center | Retain and redesign around actionable information |
| Research Committee | Replace the accumulated collection of research panels with a unified case-management workspace |
| Connected Research pilot | Relocate into Performance & Learning → Research Benchmarks |
| Living Research Room | Promote to a dedicated primary navigation workspace |
| Existing research intake forms | Consolidate into one authoritative New Research workflow |
| Research handoffs and workflow journals | Present inside individual research cases |
| Global catalog search within Research Room | Move the primary discovery experience into Market Intelligence |
| Watchlist | Retain as a dedicated workspace with case integration |
| Hourly Meeting Room | Retain the existing board and single transcript |
| Existing investment committee tools | Consolidate into a dedicated Investment Committee workspace |
| Agent Messenger | Retain GD06-02 layout improvements |
| JARVIS workspace | Refocus on research leadership and institutional coordination |
| JARVIS development controls | Relocate detailed development controls into Development Center |
| Evolution Center | Consolidate into Development Center |
| Project Genesis | Relocate into Development Center as an appropriately restricted engineering capability |
| Operations and integration diagnostics | Consolidate into System Settings and Integrity & Oversight |
| Institutional research archive | Integrate into Knowledge Library |
| Existing knowledge workspace | Expand into the authoritative Knowledge Library |
| Forecast outcomes and performance panels | Consolidate into Performance & Learning |
| Grey Performance Auditor | Integrate relevant authorized views into Performance & Learning and Integrity & Oversight |
| Strategy Laboratory | Integrate into Quantitative Laboratory |
| Alpha Validation | Integrate into Quantitative Laboratory → Validation |
| Trading audit and integrity tools | Integrate into Integrity & Oversight with contextual links from Trading Desk |
| Trading Desk and paper terminals | Retain and integrate without changing account boundaries |
| Community | Retain as a distinct institutional discussion workspace |
| Historical and experimental pages | Move to an appropriately permissioned Legacy Tools or archive section |

These changes refer primarily to interface organization.

Do not delete backend functionality merely because its original standalone page is no longer exposed in primary navigation.

Maintain compatibility with existing bookmarks, routes and historical references where practical.

For example:

- Existing #room should remain a valid route to Living Research Room.
- Existing #agents should remain a valid route to Agent Messenger.
- Existing #messenger should remain compatible with JARVIS.
- Existing #research should open Research Committee.
- Existing #operations should route to the appropriate system or integrity workspace.
- Existing connected-research.html should remain accessible as the historical benchmark interface or redirect appropriately.

Where existing embedded workspaces remain necessary, eliminate duplicate navigation and repeated page headers in embedded mode.

Use one authoritative navigation controller.

Do not introduce competing route handlers or duplicate service instances.

---

# SECTION 06 — COMMAND CENTER

The Command Center is the default landing page.

Its purpose is to answer:

"What is happening across my institution, and does anything require my attention?"

It must not become a collection of every available institutional metric.

## 6.1 Desktop layout

The page should follow this hierarchy:

    COMMAND CENTER                         + New Research

    Institution status | Active research | Pending decisions
    Model expenditure  | Integrity alerts | Paper-only status

    ┌──────────────────────┬───────────────────────┐
    │ Requires Attention   │ Institutional Activity│
    │                      │                       │
    │ Pending approvals    │ Actual event timeline │
    │ Blocked assignments  │ Recent findings       │
    │ Integrity warnings   │ Agent activity        │
    └──────────────────────┴───────────────────────┘

    ┌──────────────────────────────────────────────┐
    │ Active Research                             │
    │ Case | Lead | Stage | Progress | Next Action │
    └──────────────────────────────────────────────┘

    ┌──────────────────────┬───────────────────────┐
    │ Institutional Brief  │ Paper Portfolio       │
    │ JARVIS summary       │ Exposure and results  │
    └──────────────────────┴───────────────────────┘

## 6.2 Requires Attention

Prioritize items requiring actual Owner intervention.

Examples:

- Research mandate awaiting approval.
- Provider budget exhausted.
- Contradictory investment decision.
- Critical evidence integrity issue.
- Research case blocked by missing data.
- Development proposal awaiting approval.

Each item must explain:

- What happened.
- Why it matters.
- What the Owner can do.
- Which workspace contains the complete record.

Clicking an item must open the exact relevant record.

Do not merely redirect to a general dashboard.

## 6.3 Institutional Activity

Display a chronological stream of genuine recorded events.

Examples:

- Sophia submitted independent research.
- Victor challenged two claims.
- JARVIS opened a research case.
- A provider request failed.
- A quantitative calculation completed.
- An investment review was recorded.

Provide event filtering.

Do not display repetitive polling or technical heartbeat events in the default human-readable feed.

## 6.4 Institutional Brief

Display the latest completed JARVIS institutional summary with its timestamp and evidence links.

Clearly distinguish:

- Observed developments.
- Interpretations.
- Unresolved matters.
- Recommended actions.

Do not regenerate a paid model summary automatically every time the page is opened.

---

# SECTION 07 — JARVIS WORKSPACE

JARVIS should become the Owner's primary interface for directing institutional activity.

Preserve JARVIS's established identity and appearance.

Expand its role as Research Director and institutional coordinator while retaining its existing development responsibilities.

## 7.1 Layout

    JARVIS — INSTITUTIONAL DIRECTOR

    ┌─────────────────────────────┬──────────────────┐
    │                             │ Current Mandates │
    │ Conversation with JARVIS    │                  │
    │                             │ Active research  │
    │ Instructions                │ Pending tasks    │
    │ Progress summaries          │ Blocked cases    │
    │ Recommendations             │ Daily briefing   │
    │                             │                  │
    │ Message composer            │ Resource usage   │
    └─────────────────────────────┴──────────────────┘

The conversation should occupy approximately 65–75% of the available desktop workspace.

The secondary panel should contain operational context rather than duplicate conversation content.

## 7.2 Natural-language institutional control

The Owner should be able to instruct JARVIS:

"Investigate quantum computing companies."

"Show me what Victor is currently working on."

"Which investigations are blocked?"

"What are the most important developments in the institution today?"

"Why did the Investment Committee reject this proposal?"

"Which AI models are producing the strongest research?"

"Identify the biggest weakness in ONE DESK."

JARVIS must distinguish between:

- Answering a question.
- Retrieving an existing record.
- Proposing a new task.
- Requesting authorization.
- Creating an approved assignment.
- Proposing a software improvement.

If JARVIS proposes research, display an interactive research proposal card containing:

- Research objective.
- Proposed agents.
- Proposed models.
- Estimated cost.
- Evidence requirements.
- Deliverable.
- Authorization requirements.

Provide buttons:

- Review proposal.
- Edit scope.
- Approve and start.
- Decline.

Only display actions supported by actual authorized backend operations.

JARVIS must not claim to have assigned work if no assignment exists.

## 7.3 Relocate engineering controls

Remove the large development-authorization forms, source-code task controls and architectural development panels from the default JARVIS conversation experience.

Relocate them into Development Center.

Retain a compact JARVIS link:

"View Development Proposals"

The user should not need to navigate through software engineering controls simply to commission financial research.

---

# SECTION 08 — AGENT MESSENGER

Retain and improve the current Messenger interface rather than replacing it.

Preserve GD06-02 improvements:

- Wider conversation bubbles.
- Larger agent portraits.
- Five-row desktop composer.
- Resizable composer.
- Most recently active conversations moving to the top.
- Bandit Bubu history and ordering.
- Existing conversation records.

## 8.1 Layout

Left panel:

- Agent search.
- Recent conversations.
- Agent portraits.
- Unread indicators.
- Last-message previews.

Center panel:

- Selected agent conversation.
- Agent identity.
- Conversation history.
- Message composer.
- Attachments where supported.

Optional right inspector:

- Agent responsibilities.
- Current AI model.
- Current research assignments.
- Authorized shared research.
- Performance summary.
- Availability status.

## 8.2 Agent message actions

Where appropriate, provide contextual actions on messages:

- Open referenced research case.
- Inspect evidence.
- Propose further investigation.
- Save to Knowledge Library.
- Request formal review.
- Open agent profile.

Saving private conversation material into shared institutional knowledge requires appropriate authorization.

Do not automatically expose private messages to other agents.

## 8.3 Agent identity

The same agent must have one canonical institutional identity across:

- Messenger.
- Living Research Room.
- Meeting Room.
- Agent Directory.
- Investment Committee.
- Model Management.
- Performance & Learning.

Changing an underlying model must not create a duplicate agent or destroy conversation history.

---

# SECTION 09 — MARKET INTELLIGENCE

Create a dedicated Market Intelligence workspace.

This workspace replaces fragmented discovery and catalog-search experiences currently distributed throughout research interfaces.

Its purpose is to answer:

"What is happening in global markets, and what deserves investigation?"

## 9.1 Primary navigation tabs

Within Market Intelligence, provide:

- Overview
- Market Explorer
- Opportunity Scanner
- News & Events
- Industry Themes
- Data Coverage

## 9.2 Overview

Display verified information concerning:

- Major indices.
- Selected cryptocurrencies.
- Significant market movements.
- Relevant economic developments.
- Important corporate events.
- Emerging research themes.

Do not populate missing market information with synthetic data.

Show source and freshness information.

## 9.3 Market Explorer

Provide universal instrument search.

Search by:

- Company name.
- Ticker.
- Exchange.
- Country.
- Industry.
- Sector.
- Asset class.
- Theme.

Results should display:

- Instrument name.
- Ticker.
- Exchange.
- Asset class.
- Currency.
- Available market information.
- Data freshness.
- Existing watchlist or research status.

Selecting an instrument opens its detail page or contextual inspector.

Provide actions:

- Add to Watchlist.
- Create Research Case.
- View Existing Research.
- Open Chart.
- Inspect Data Sources.

## 9.4 Opportunity Scanner

Display genuine findings produced by authorized discovery services.

Each finding should contain:

- Instrument or theme.
- Reason it was identified.
- Supporting evidence.
- Discovery timestamp.
- Relevant limitations.
- Existing research relationship.
- Proposed next action.

A discovered anomaly is not automatically a validated investment opportunity.

## 9.5 Global coverage

Progressively support:

- US equities.
- Australian equities.
- Singapore equities.
- European equities.
- Asian equities.
- ETFs.
- Indices.
- Cryptocurrencies.
- Foreign exchange.
- Commodities.
- Futures.
- Fixed income.

Only display verified coverage.

The Data Coverage tab must identify unsupported markets, unavailable providers, stale data and licensing restrictions.

---

# SECTION 10 — RESEARCH COMMITTEE

The Research Committee becomes the authoritative research case-management workspace.

It is where the Owner commissions, prioritizes, approves and reviews research.

It is not the visual office where agents perform their assignments.

## 10.1 Layout

    RESEARCH COMMITTEE                     + New Research

    Inbox | Active | Awaiting Review | Completed | Archived

    Search cases...     Priority ▼     Status ▼     Agent ▼

    ┌──────────────────────────────────────────────────────┐
    │ Case | Objective | Lead | Stage | Priority | Updated │
    ├──────────────────────────────────────────────────────┤
    │ R-001 | Quantum computing | JARVIS | Researching      │
    │ R-002 | US inflation      | Sophia | Under review     │
    │ R-003 | Semiconductor...  | Victor | Blocked          │
    └──────────────────────────────────────────────────────┘

    Selecting a case opens its detailed workspace.

Use an efficient, searchable table rather than excessive individual dashboard cards.

Support sorting and filtering.

## 10.2 New Research workflow

Create one authoritative New Research form accessible from:

- Command Center.
- JARVIS.
- Research Committee.
- Market Intelligence.
- Watchlist.
- Hourly Meeting Room.
- Instrument detail pages.

Do not implement separate incompatible intake forms.

The initial form should request only:

- Research question or objective.
- Optional instrument or industry.
- Desired deliverable.
- Priority.

Provide an Advanced Settings section for:

- Agent selection.
- Model selection.
- Evidence sources.
- Research deadline.
- Maximum cost.
- Maximum calls.
- Review depth.
- Permitted tools.

JARVIS may propose appropriate settings.

The Owner may edit or accept those settings.

Creating a draft must not automatically initiate paid research.

Before dispatch, present a clear authorization summary.

## 10.3 Research case details

Each case must contain the following internal tabs:

### Overview

- Research objective.
- Lead agent.
- Assigned team.
- Current stage.
- Executive summary.
- Outstanding issues.
- Next action.
- Budget remaining.

### Team & Tasks

- Assigned agents.
- Model assignments.
- Individual tasks.
- Task status.
- Dependencies.
- Deadlines.
- Work products.

### Evidence

- Source records.
- Publication dates.
- Observation dates.
- Retrieval timestamps.
- Data limitations.
- Relevant calculations.

### Discussion & Challenges

- Independent conclusions.
- Claim-specific objections.
- Responses.
- Revisions.
- Unresolved disagreements.

### Final Report

- Verified findings.
- Consolidated analysis.
- Remaining uncertainty.
- Quantitative results.
- Recommended next research action.

### Audit History

- Complete versioned event history.
- Model provenance.
- Task receipts.
- Authorization records.
- Errors and recovery events.

## 10.4 Case actions

Depending on the authoritative case state, provide:

- Approve.
- Edit draft.
- Assign agent.
- Pause.
- Resume.
- Request review.
- Request additional research.
- Open Living Research Room.
- Send to Investment Committee.
- Archive.

Disabled actions must explain why they are unavailable.

---

# SECTION 11 — LIVING RESEARCH ROOM

The Living Research Room is one of ONE DESK's defining experiences.

Its purpose is to let the Owner observe an actual institutional research team working together.

Do not turn it into another conventional administrative dashboard.

Preserve and substantially improve the existing illustrated office concept.

## 11.1 Layout

    LIVING RESEARCH ROOM

    [Quantum Computing Investigation ▼]   [Open Case Details]

    Independent Research → Review → Revision → Reconciliation

    ┌─────────────┬───────────────────────┬────────────────┐
    │ Active Rooms│                       │ Agent Inspector│
    │             │     JARVIS DESK       │                │
    │ Quantum     │                       │ Selected agent │
    │ US Macro    │ Sophia       Victor   │ Current task   │
    │ Technology  │ [Desk]       [Desk]   │ Model          │
    │             │                       │ Evidence       │
    │             │ Ethan        Julian   │ Findings       │
    │             │ [Desk]       [Desk]   │ Challenges     │
    │             │                       │ Activity       │
    └─────────────┴───────────────────────┴────────────────┘

    ┌──────────────────────────────────────────────────────┐
    │ Live Research Activity                              │
    │ 14:03 Sophia submitted independent analysis         │
    │ 14:05 Victor challenged claim C-004                  │
    │ 14:06 Ethan began quantitative reproduction         │
    └──────────────────────────────────────────────────────┘

## 11.2 Room selector

The left panel should display active research rooms.

Show:

- Case title.
- Status.
- Number of assigned agents.
- Last meaningful activity.
- Outstanding review count.

The Owner must be able to switch between concurrent research cases.

Each room must retain its own research context.

## 11.3 Office floor

Use existing agent portraits and a lightweight illustrated office environment.

Display each assigned specialist at an individual workstation.

JARVIS should occupy an identifiable coordinating position when assigned to the case.

Each agent workstation should show:

- Portrait.
- Agent name.
- Role.
- Underlying AI model.
- Short current-task description.
- Activity indicator.

Activity indicators:

- Green: genuine active execution.
- Orange: waiting, pending review or dependency.
- Red: blocked or failed.
- Gray: idle or inactive.

Include readable text describing the state.

An assigned agent waiting in a queue must not be shown as actively executing.

If activity information is stale or unavailable, display UNKNOWN rather than falsely displaying an active state.

## 11.4 Agent inspector

Clicking an agent opens the right-hand inspector.

Display:

- Current assignment.
- Model and provider.
- Start time.
- Current task stage.
- Actual work products.
- Evidence used.
- Challenges received.
- Challenges issued.
- Resource usage.
- Relevant activity history.

Provide links to:

- Message Agent.
- View Full Research.
- Inspect Evidence.
- Open Agent Profile.

Do not expose private chain-of-thought or invent intermediate reasoning.

Display submitted work products, concise recorded rationales, genuine task stages and observable execution evidence.

## 11.5 Collaboration visualization

When one agent challenges another agent's claim, show the interaction through:

- A recorded activity event.
- A contextual indicator on the relevant workstations.
- A link to the original claim and objection.

Do not generate fictional conversation bubbles to make the room appear active.

Any animation must represent a genuine observed event.

## 11.6 Remove duplicate administration

Remove the permanently displayed general-purpose research intake and global instrument catalog from the main office floor.

Those functions now belong in Research Committee and Market Intelligence.

Retain convenient contextual shortcuts for creating new cases or opening instrument information.

The office floor should remain focused on observing and interacting with the research team.

---

# SECTION 12 — HOURLY MEETING ROOM

Preserve the existing boardroom identity, agent portraits and leadership seating arrangement.

Preserve the GD06-01 single-transcript architecture.

Do not reintroduce multiple competing conversation panels.

## 12.1 Layout

Top:

- Meeting title.
- Current agenda.
- Meeting state.
- Start time.
- Meeting identifier.

Center:

- Existing visual board table.
- Seated agents.
- Current speaker indicator.
- Actual participant presence.

Below the board:

- One authoritative chronological transcript.

Optional right inspector:

- Current agenda item.
- Referenced research.
- Supporting evidence.
- Recorded votes.
- Unresolved issues.

## 12.2 Meeting actions

Provide clearly placed contextual actions:

- View Agenda.
- Open Referenced Research.
- Create Research Case.
- Request Further Investigation.
- View Recorded Decision.
- Export Transcript.

Creating a research case from a meeting must retain the originating meeting and relevant agenda references.

## 12.3 Executive decisions

Display the authenticated CEO research decision clearly.

Distinguish:

- Individual opinion.
- Committee vote.
- CEO research decision.
- Research eligibility.
- Risk approval.
- Paper execution authorization.

Preserve existing leadership authority.

Do not allow a research vote to bypass independent risk controls.

Retain unresolved or contradictory decisions for review.

---

# SECTION 13 — INVESTMENT COMMITTEE

Create a dedicated primary Investment Committee workspace using existing committee functionality.

The Hourly Meeting Room is where discussions occur.

The Investment Committee workspace is where institutional investment conclusions are formally reviewed and recorded.

## 13.1 Internal tabs

- Awaiting Review
- Active Deliberations
- Decisions
- Monitoring
- Historical Outcomes

## 13.2 Review queue

Display completed research cases eligible for investment review.

Each item should identify:

- Research case.
- Instrument.
- Research lead.
- Integrity status.
- Evidence completeness.
- Outstanding risks.
- Review status.

## 13.3 Decision detail page

Display:

- Executive research summary.
- Supporting thesis.
- Contradictory thesis.
- Fundamental evidence.
- Technical evidence.
- Macroeconomic context.
- Quantitative results.
- Recorded disagreements.
- Risk considerations.
- Integrity classification.
- Individual votes.
- CEO decision.
- Next permitted action.

Possible dispositions:

- REQUIRES_MORE_RESEARCH
- MONITOR
- REJECTED
- NO_TRADE
- ELIGIBLE_FOR_PAPER_REVIEW

A completed investment review is not an executable trade.

Provide the Owner with explicit access to supporting evidence and the original research case.

Do not merge committee approval, risk approval and execution authorization into one ambiguous button.

---

# SECTION 14 — WATCHLIST

Retain the existing Watchlist workspace.

Reorganize it around monitored instruments and institutional research priorities.

## Internal tabs

- My Watchlist
- Institutional Watchlist
- Research Priorities
- Monitoring Alerts

Display:

- Instrument.
- Latest verified price where available.
- Relevant change.
- Reason for monitoring.
- Assigned agent.
- Associated research case.
- Next review date.
- Recent material developments.

Provide actions:

- Open Instrument.
- Open Research.
- Commission Research.
- Edit Monitoring.
- Remove from Watchlist.

Preserve existing leadership monitoring responsibilities and approved discovery schedules.

Do not automatically increase paid research activity because a watchlist entry exists.

---

# SECTION 15 — TRADING DESK

Preserve the existing Trading Desk, charts, paper-trading functionality and account separation.

Do not undertake an unnecessary complete rewrite of the trading terminal.

Improve integration with institutional research.

## 15.1 Layout priorities

The default Trading Desk should retain:

- Market chart.
- Selected instrument.
- Paper portfolio summary.
- Open positions.
- Pending paper orders.
- Trade history.
- Relevant trading-agent access.

Provide clear account selection where multiple existing paper modes are supported.

Do not merge Mode A and Mode B balances, records or execution assumptions.

## 15.2 Research integration

Every research-linked paper position should provide access to:

- Originating research case.
- Investment decision.
- Risk review.
- Original thesis.
- Invalidation conditions.
- Subsequent evaluation.

Display clearly when a position has no verified institutional research relationship.

## 15.3 Safety restrictions

Maintain an unmistakable PAPER ONLY classification.

Live trading must remain disabled.

Do not add new leverage permissions, funding mechanisms, real-money execution or automatic execution authority as part of GD10.

Do not imply that paper profitability demonstrates future live trading profitability.

---

# SECTION 16 — QUANTITATIVE LABORATORY

Consolidate existing Strategy Laboratory, Alpha Validation and related quantitative research interfaces into one workspace.

Do not duplicate the underlying backtesting engines.

## Internal tabs

- Research Experiments
- Strategy Laboratory
- Backtesting
- Walk-Forward Validation
- Quantitative Calculations
- Validation Reports

## Default experience

Display a searchable list of quantitative experiments.

Each experiment should show:

- Research objective.
- Dataset.
- Method.
- Status.
- Validation classification.
- Associated research case.
- Responsible agent.

Provide a primary New Experiment action.

## Quantitative result detail

Display:

- Research question.
- Input data.
- Date range.
- Calculation methodology.
- Parameters.
- Reproducible result.
- Relevant chart or table.
- Assumptions.
- Known limitations.
- Independent validation status.

Support deterministic quantitative analysis where valid data exists.

Implement appropriate safeguards against:

- Look-ahead bias.
- Survivorship bias.
- Data leakage.
- Overfitting.
- Invalid time-series alignment.
- Missing transaction costs.
- Incorrect corporate-action adjustments.
- Unrealistic execution assumptions.

Separate exploratory research, in-sample testing and out-of-sample evaluation.

Retain reproducible source-code versions and execution environments.

Do not generate apparently sophisticated charts from fabricated data.

---

# SECTION 17 — KNOWLEDGE LIBRARY

Create the authoritative institutional knowledge workspace.

This must replace the experience of searching multiple disconnected research archives.

## 17.1 Layout

    KNOWLEDGE LIBRARY

    [Search institutional knowledge........................]

    All | Research | Evidence | Decisions | Lessons | Reports

    ┌─────────────────────────┬────────────────────────────┐
    │ Search Results          │ Selected Knowledge Record  │
    │                         │                            │
    │ Research reports        │ Summary                    │
    │ Verified evidence       │ Source references          │
    │ Historical decisions    │ Related research           │
    │ Evaluated lessons       │ Verification status        │
    │                         │ Version history            │
    └─────────────────────────┴────────────────────────────┘

## 17.2 Knowledge categories

Maintain separate categories for:

- Verified factual knowledge.
- Historical research.
- Evidence records.
- Investment decisions.
- Forecast outcomes.
- Quantitative experiments.
- Operational lessons.
- Agent performance findings.
- System development history.

## 17.3 Knowledge lifecycle

Each knowledge record must contain:

- Unique identifier.
- Original source.
- Author.
- Creation timestamp.
- Last verification timestamp.
- Verification classification.
- Related research.
- Applicable access permissions.
- Version history.
- Expiration or review conditions where appropriate.

Do not overwrite historical beliefs when new information becomes available.

Record corrections separately.

Distinguish:

- What was known at the time.
- What was believed at the time.
- What was subsequently discovered.
- What remains uncertain.

## 17.4 Institutional retrieval

Allow authorized agents to retrieve relevant approved knowledge for new assignments.

Retrieval should consider:

- Relevance.
- Recency.
- Evidence quality.
- Access permissions.
- Contradictory findings.
- Historical context.

Display which institutional records contributed to a research assignment.

Private conversation content must remain private unless explicitly authorized for wider sharing.

---

# SECTION 18 — AGENT DIRECTORY

Create a dedicated Agent Directory.

The Agent Directory is for understanding the institution's people, responsibilities and demonstrated capabilities.

It is not another messaging interface.

## 18.1 Directory view

Display existing agents grouped by institutional function.

Examples:

- Executive Leadership.
- Research.
- Quantitative Analysis.
- Investment.
- Operations.
- Independent Oversight.

Preserve the existing canonical registry.

Do not invent new permanent roles or change reporting relationships without authorization.

Each agent card should display:

- Existing portrait.
- Name.
- Institutional role.
- Assigned model.
- Operational status.
- Current assignment count.
- Available performance classification.

## 18.2 Agent profile

Selecting an agent opens a detailed profile containing:

- Identity and responsibilities.
- Reporting relationship.
- Permitted capabilities.
- Current model.
- Current assignments.
- Historical research contributions.
- Performance by research domain.
- Recorded strengths and weaknesses.
- Relevant resource usage.

Provide contextual actions:

- Message Agent.
- View Assignments.
- View Performance.
- View Model Configuration.

Permanent model or permission changes must route through the appropriate Owner administration workspace.

Independent oversight agents must retain their existing privacy and isolation protections.

---

# SECTION 19 — MODEL MANAGEMENT AND MULTI-MODEL INTELLIGENCE

Create a dedicated Owner-only Model Management workspace.

This is where the Owner controls which underlying AI models power institutional agents.

Do not bury this functionality within technical environment files or individual agent settings pages.

## 19.1 Internal tabs

- Providers
- Agent Assignments
- Usage & Budgets
- Model Performance

## 19.2 Providers tab

Display configured and supported provider categories:

- OpenAI.
- Anthropic Claude.
- Google Gemini.
- DeepSeek.
- Local inference.
- Hermes-connected inference.

Hermes must be represented according to its actual transport and runtime responsibilities, not incorrectly described as a foundation model.

Each provider should display:

- Configuration status.
- Connection health.
- Available approved models.
- Last successful verification.
- Known limitations.
- Current authorization status.

Provide:

- Configure.
- Test Connection.
- Disable.
- Inspect Errors.

Connection testing must clearly disclose whether a model call may incur charges before authorization.

Never expose API keys or provider secrets.

## 19.3 Agent Assignments tab

Implement an editable assignment table.

Example:

    Agent       Role             Model            Status
    JARVIS      Research Lead    OpenAI           Connected
    Sophia      Fundamentals    Claude           Connected
    Victor      Challenger      DeepSeek         Connected
    Ethan       Quantitative     Gemini           Unconfigured

These are illustrative assignments, not mandatory defaults.

Each agent may have:

- Primary model.
- Approved fallback.
- Context limit.
- Output limit.
- Per-task budget.
- Permitted capabilities.

Changes must require Owner authorization where applicable.

Changing a model must not modify agent identity or permissions.

## 19.4 Usage & Budgets

Display:

- Daily authorized expenditure.
- Actual recorded expenditure.
- Reserved expenditure.
- Remaining budget.
- Usage by model.
- Usage by agent.
- Usage by research case.
- Unknown or unreconciled usage.

Default paid expenditure must remain zero until explicitly authorized.

Do not represent estimated or unknown costs as exact actual costs.

## 19.5 Model adapter architecture

Implement a standardized provider interface supporting:

- Model identification.
- Request execution.
- Structured output.
- Capability information.
- Usage reporting.
- Cost estimation.
- Timeouts.
- Cancellation.
- Error classification.
- Health monitoring.

Record genuine model provenance for every request.

Include:

- Provider.
- Requested model.
- Reported model.
- Agent ID.
- Task ID.
- Input hash.
- Prompt version.
- Timestamps.
- Usage.
- Cost classification.
- Completion status.

Never silently substitute models.

Unavailable integrations must remain visibly unavailable.

---

# SECTION 20 — UNIFIED INSTITUTIONAL INTELLIGENCE BACKEND

Establish a logically unified institutional intelligence infrastructure.

Reuse and consolidate existing services rather than unnecessarily adding another agent runtime, financial ledger or scheduler.

Implement an authoritative institutional event contract supporting:

- Research requests.
- Research case creation.
- Agent assignments.
- Task acceptance.
- Evidence collection.
- Claims.
- Challenges.
- Calculations.
- Revisions.
- Research completion.
- Integrity reviews.
- Committee decisions.
- Paper records.
- Outcome evaluations.
- Knowledge updates.
- Improvement proposals.

Each event must contain:

- Unique event identifier.
- Associated entity.
- Event type.
- Authenticated actor.
- Timestamp.
- Version.
- Correlation identifier.
- Causation identifier.
- Payload reference.
- Authorization context.

Use transactional persistence and idempotent processing where appropriate.

Multiple workspaces must display different projections of the same authoritative records.

For example, one research case should appear in:

- Command Center as an active assignment.
- Research Committee as a managed case.
- Living Research Room as a working team.
- Agent Directory as associated work.
- Knowledge Library as a completed record.
- Performance & Learning as an evaluated outcome.

These must not be separate disconnected copies of the same investigation.

---

# SECTION 21 — GENERAL-PURPOSE RESEARCH CASE ENGINE

Extend the GD06 connected research architecture into a reusable research system.

Preserve the original inflation comparison as a historical benchmark.

Do not retain its fixed question, fixed evidence source and single-admission limitation as permanent restrictions for all institutional research.

Implement bounded research mandates containing:

- Research objective.
- Authorized participants.
- Approved models.
- Permitted evidence sources.
- Permitted tools.
- Call limits.
- Token limits.
- Monetary limits.
- Review limits.
- Expiration.
- Completion criteria.

Support multiple concurrent research cases within approved limits.

Enforce durable task states:

PROPOSED → APPROVED → QUEUED → ASSIGNED → ACCEPTED → IN_PROGRESS → SUBMITTED → REVIEWED → COMPLETED

Also support:

- BLOCKED
- DECLINED
- FAILED
- CANCELLED
- EXPIRED
- REQUIRES_OWNER_REVIEW

Implement concurrency controls, durable dispatch records, leases and restart recovery.

Do not automatically repeat uncertain paid operations following interruption.

An agent acknowledging an assignment does not mean the assignment has been completed.

A generated response does not necessarily constitute completed research.

---

# SECTION 22 — GENUINE MULTI-AGENT RESEARCH

Implement structured research collaboration.

## Stage 1 — Independent investigation

Agents independently examine the research question and approved evidence.

Prevent initial assessments from being contaminated by other agents' conclusions.

Where available, use different model families.

Each agent submits:

- Thesis.
- Supporting evidence.
- Contradictory evidence.
- Assumptions.
- Alternative explanations.
- Uncertainty.
- Falsification conditions.

## Stage 2 — Evidence exchange

Persist initial assessments before allowing agents to inspect each other's authorized work.

Shared findings must reference authoritative evidence.

## Stage 3 — Specialist challenges

Agents challenge specific claims.

Each challenge must contain:

- Target claim.
- Reason for disagreement.
- Supporting evidence.
- Severity.
- Potential impact.
- Proposed verification.

## Stage 4 — Revision

Authors may:

- Defend a claim.
- Revise a claim.
- Withdraw a claim.
- Request additional investigation.
- Record unresolved disagreement.

Preserve all previous versions.

## Stage 5 — Reconciliation

Produce a consolidated research report.

Distinguish:

- Verified findings.
- Corrected findings.
- Surviving claims.
- Unresolved disagreements.
- Missing evidence.
- Quantitative results.
- Remaining limitations.
- Recommended next action.

Do not force consensus.

Multiple models agreeing does not establish correctness.

## Stage 6 — Independent verification

Route material findings through appropriate independent verification.

Only classify research according to demonstrated evidence.

All handoffs must involve real backend execution and persisted work products.

Do not simulate agent collaboration.

---

# SECTION 23 — JARVIS RESEARCH COORDINATION

Expand JARVIS's operational research responsibilities.

JARVIS should:

- Review research intake.
- Identify duplicate cases.
- Prioritize investigations.
- Select specialists.
- Allocate approved resources.
- Monitor assignments.
- Identify evidence gaps.
- Detect unresolved disputes.
- Request further analysis.
- Escalate completed research.
- Evaluate research quality.
- Review previous institutional outcomes.

Use a documented prioritization method considering:

- Research relevance.
- Urgency.
- Information value.
- Data availability.
- Existing institutional knowledge.
- Research feasibility.
- Expected uncertainty reduction.
- Computational cost.

Record the prioritization rationale.

JARVIS must not initiate unlimited work merely because additional computing resources exist.

The Owner must be able to inspect, pause, reprioritize and cancel assignments.

JARVIS must not change its own authority, increase expenditure limits or deploy its own software modifications.

---

# SECTION 24 — GLOBAL EVIDENCE INFRASTRUCTURE AND AUTONOMOUS DISCOVERY

Expand existing instrument and primary-source infrastructure.

Use controlled provider adapters.

Prefer authoritative official sources, filings, exchange data and economic data where appropriate.

Every evidence record must contain:

- Source identity.
- Publication date where available.
- Observation date.
- Retrieval timestamp.
- Raw-content digest where permitted.
- Normalized-data digest.
- Units.
- Currency.
- Freshness.
- Known limitations.
- Licensing restrictions.

Preserve original content or verifiable references where permitted.

Treat external information as untrusted data, not executable instructions.

Implement universal instrument identifiers distinguishing common stock, warrants, derivatives and similarly named instruments.

When explicitly authorized, use existing scheduling infrastructure to discover:

- Material market movements.
- Corporate earnings.
- Regulatory announcements.
- Valuation anomalies.
- Industry developments.
- Economic changes.
- Emerging research themes.
- Contradictions with prior forecasts.

Every discovery must enter Research Intake.

Possible dispositions:

- Create case.
- Update case.
- Add to watchlist.
- Monitor.
- Reject.

Apply quotas, cooldowns, deduplication and resource limits.

Do not automatically translate discoveries into investment recommendations.

Do not enable continuous external calls by default.

---

# SECTION 25 — PERFORMANCE & LEARNING

Create a dedicated institutional learning and evaluation workspace.

This is where the Owner determines whether ONE DESK is genuinely improving.

## 25.1 Internal tabs

- Institutional Overview
- Agent Performance
- Model Performance
- Forecast Outcomes
- Research Benchmarks
- Lessons Learned

## 25.2 Institutional Overview

Display genuine measured indicators such as:

- Research accuracy.
- Evidence quality.
- Completed research.
- Material errors detected.
- Research revision effectiveness.
- Forecast calibration.
- Resource efficiency.
- Operational reliability.

Charts must be based on actual evaluated records.

Display sample sizes, evaluation periods and limitations.

If insufficient data exists, display INSUFFICIENT DATA.

Do not display an invented upward intelligence score.

## 25.3 Agent performance

Implement a transparent 100-point framework:

| Evaluation dimension | Weight |
|---|---:|
| Factual accuracy | 25 |
| Evidence quality | 20 |
| Analytical reasoning | 15 |
| Error detection | 10 |
| Quantitative reproducibility | 10 |
| Forecast calibration | 10 |
| Operational reliability | 5 |
| Resource efficiency | 5 |

Where a dimension is not applicable or insufficiently evaluated, report that limitation rather than awarding an arbitrary score.

Publish scoring methodology and sample requirements.

Evaluate agents by domain.

Separate institutional agent performance from underlying model performance where evidence permits.

## 25.4 Research Benchmarks

Relocate the existing GD06 Connected Research pilot into this tab.

Preserve its historical records and original comparison mechanism.

Extend benchmarking to compare:

A. Single strong model.

B. Single model with structured review.

C. Multiple collaborating models.

D. Multiple collaborating models with quantitative verification.

Use equivalent evidence packets.

Perform matched-budget and separately authorized quality-focused comparisons.

Evaluate:

- Factual accuracy.
- Unsupported claims.
- Evidence validity.
- Material errors corrected.
- Material errors introduced.
- Revision quality.
- Reproducibility.
- Decision relevance.
- Latency.
- Cost.
- Owner intervention.

Where feasible, blind evaluators to the producing architecture.

Use deterministic checks for objectively verifiable questions.

Do not rely exclusively on an LLM evaluating another LLM.

Do not claim multi-model superiority without evidence.

## 25.5 Forecast Outcomes

Retain original forecasts and evaluation horizons.

Record observed results when outcomes become available.

Show:

- Original prediction.
- Original confidence.
- Observed outcome.
- Forecast error.
- Original assumptions.
- Subsequent evidence.
- Evaluation.

Do not modify historical forecasts retrospectively.

## 25.6 Lessons Learned

Convert validated findings into approved institutional knowledge.

Distinguish:

- Confirmed lessons.
- Proposed lessons.
- Contradicted lessons.
- Unresolved questions.

Allow agents to retrieve relevant approved lessons during future assignments.

Do not describe retrieval-based learning as foundation-model training.

---

# SECTION 26 — INTEGRITY & OVERSIGHT

Create a dedicated independent oversight workspace.

Preserve the authoritative independent auditor's identity, privacy, Owner-only reporting relationship and existing isolation requirements.

Resolve historical naming differences against the actual current registry.

## 26.1 Internal tabs

- Integrity Overview
- Evidence Verification
- Research Audit
- Model & Agent Provenance
- Financial Integrity
- Incident History

## 26.2 Default layout

    INTEGRITY & OVERSIGHT

    Critical Incidents | Unverified Records | Recent Reviews

    ┌────────────────────────────────────────────────┐
    │ Issues requiring independent attention         │
    └────────────────────────────────────────────────┘

    ┌──────────────────────┬─────────────────────────┐
    │ Evidence Verification│ Governance Compliance   │
    └──────────────────────┴─────────────────────────┘

    ┌────────────────────────────────────────────────┐
    │ Independent Audit History                      │
    └────────────────────────────────────────────────┘

## 26.3 Verification responsibilities

Verify:

- Evidence provenance.
- Data freshness.
- Citation support.
- Numerical consistency.
- Research completeness.
- Agent identity.
- Model provenance.
- Authorization compliance.
- Audit integrity.
- Financial record consistency.

Classify findings:

- VERIFIED
- CONDITIONALLY_VERIFIED
- UNVERIFIED
- CONTRADICTED
- BLOCKED

Display the exact affected record.

Provide links to original evidence.

Material integrity failures must prevent affected research from receiving verified status.

The independent auditor must not rewrite original records.

Record corrections separately.

Do not claim complete cryptographic immutability when privileged administrators can modify the underlying storage.

Private oversight information must never leak into shared dashboards or ordinary agent context.

---

# SECTION 27 — DEVELOPMENT CENTER

Consolidate the existing JARVIS development controls, Evolution Center, Project Genesis and related system-improvement interfaces into one Owner-only workspace.

This is where ONE DESK improves itself as software.

It must remain distinct from the institution's financial research activities.

## 27.1 Internal tabs

- Improvement Proposals
- Active Development
- Architecture
- Testing & Verification
- Version History
- Release Management

## 27.2 Improvement Proposals

Each proposal must display:

- Identified problem.
- Evidence.
- Root-cause hypothesis.
- Affected modules.
- Proposed change.
- Expected benefit.
- Implementation complexity.
- Security risks.
- Acceptance criteria.
- Rollback procedure.

Provide:

- Open Full Directive.
- Copy Master Prompt.
- Approve Proposal.
- Request Revision.
- Reject.

Preserve existing leadership suggestion and approval authority.

JARVIS may generate a proposal.

JARVIS may not automatically install or deploy its own proposed update.

## 27.3 Active Development

Show genuine authorized engineering tasks.

Display:

- Development branch.
- Task objective.
- Affected modules.
- Implementation status.
- Test status.
- Known blockers.

Do not display fictional coding progress.

## 27.4 Version History

Create a clear historical timeline of ONE DESK development.

Include available documented milestones from Nexus/Solar Desk, Luna Desk and the JARVIS GD versions.

Distinguish documented historical versions from verified Git commits.

For each version, display:

- Version name.
- Directive.
- Major functionality.
- Release classification.
- Known limitations.
- Available test evidence.

Do not fabricate historical Git lineage.

## 27.5 Release Management

Display:

- Current installed version.
- Current Git commit where available.
- Available release artifacts.
- Verification results.
- Backup instructions.
- Migration requirements.
- Rollback instructions.

Do not automatically deploy updates.

---

# SECTION 28 — SYSTEM SETTINGS

Consolidate existing integration and operational settings.

## Internal sections

- General
- Appearance
- Connections
- Data Providers
- Notifications
- Resource Limits
- Security & Permissions
- Backup & Recovery
- Advanced Diagnostics
- Legacy Tools
- About ONE DESK

Technical information such as API configuration, runtime diagnostics, Docker details and historical service identifiers should primarily appear here.

Do not expose sensitive credentials.

Use clearly separated configuration and authorization controls.

A configuration change must not implicitly authorize paid model execution.

---

# SECTION 29 — GLOBAL SEARCH, NOTIFICATIONS AND CROSS-WORKSPACE NAVIGATION

Implement a global search experience.

Search authorized:

- Agents.
- Research cases.
- Instruments.
- Evidence.
- Committee decisions.
- Knowledge records.
- Quantitative experiments.
- Development proposals.

Group results by entity type.

Selecting a result must open its canonical workspace and exact record.

Global search should not require paid inference for ordinary identifier or text search.

Provide an optional command palette for quick navigation.

Support shortcuts such as:

- New Research.
- Open JARVIS.
- Open Agent Messenger.
- Open Active Research.
- View Pending Approvals.
- Inspect System Status.

## Notification center

Display genuine actionable notifications.

Allow filtering by:

- Research.
- Meetings.
- Integrity.
- Resource limits.
- Development.
- System.

A notification should link directly to the relevant record.

Avoid duplicate notifications across multiple workspaces.

Maintain read and unread state.

---

# SECTION 30 — HUMAN USER JOURNEYS

Implement and test the application against complete user journeys, not merely isolated pages.

## Journey A — Commission research

The Owner opens JARVIS.

The Owner writes:

"Investigate the global quantum computing industry and identify companies that warrant further research."

JARVIS creates a genuine draft research proposal.

The Owner reviews the objective, agents, models, budget and deliverables.

The Owner approves the mandate.

The research appears in Research Committee.

The assigned team appears in Living Research Room.

The Owner observes genuine task execution.

Agents submit independent assessments and challenge each other's claims.

The Owner opens the completed report.

Where appropriate, the report enters Investment Committee.

The report and approved evidence become available in Knowledge Library.

The Owner should never need to manually copy messages between agents or re-enter the original research question.

## Journey B — Discover an opportunity

The Owner opens Market Intelligence.

The Owner finds a company or industry development.

The Owner selects the instrument.

The Owner reviews its information.

The Owner selects Create Research Case.

The relevant instrument and evidence context are carried into the research form.

No redundant manual data entry should be required.

## Journey C — Observe an agent

The Owner opens Living Research Room.

The Owner selects Victor.

The inspector shows Victor's actual assignment and model.

The Owner opens a recorded challenge.

The Owner inspects the challenged claim.

The Owner returns to the room without losing the selected research context.

## Journey D — Change an underlying model

The Owner opens Model Management.

The Owner selects Sophia.

The Owner changes Sophia's model to another configured provider.

The system validates permissions and provider availability.

The change applies to future authorized work.

Existing conversations and research remain associated with Sophia.

In-flight requests retain their original model provenance.

## Journey E — Investigate an error

The Owner receives an integrity notification.

Selecting it opens the exact affected evidence or research claim.

The Owner reviews the original record and audit finding.

The appropriate agent is assigned to investigate through an authorized workflow.

The corrected result is recorded without deleting the original.

Related research is marked accordingly.

## Journey F — Determine whether ONE DESK is improving

The Owner opens Performance & Learning.

The Owner selects Research Benchmarks.

The Owner compares single-model and multi-model results.

The Owner sees actual accuracy, cost, latency, sample sizes and corrected errors.

The Owner identifies where the more complex system adds value and where it does not.

## Journey G — Improve the application

The Owner asks JARVIS:

"What is the biggest operational weakness in ONE DESK?"

JARVIS retrieves authorized evidence.

JARVIS proposes a system improvement.

The proposal appears in Development Center.

The Owner reviews the problem, expected benefit, risks and acceptance criteria.

The Owner copies the complete development directive or commissions an authorized engineering task.

No software is automatically deployed.

---

# SECTION 31 — RESPONSIVE DESIGN AND INTERFACE BEHAVIOR

Design primarily for desktop institutional use while ensuring the application remains functional on smaller devices.

Test at representative widths:

- 1920 pixels.
- 1440 pixels.
- 1280 pixels.
- 1024 pixels.
- 768 pixels.
- 390 pixels.

On desktop:

- Keep the grouped sidebar visible.
- Use multi-column layouts where appropriate.
- Support contextual inspectors.

On tablets:

- Allow sidebar collapse.
- Reduce secondary panel widths.
- Preserve readable tables and forms.

On mobile:

- Replace the sidebar with a navigation drawer.
- Use single-column layouts.
- Convert inspectors into drawers or full-screen views.
- Preserve message composition.
- Keep critical actions visible.
- Allow tables to scroll horizontally where necessary.
- Provide an accessible list alternative to large visual office and boardroom layouts.

Ensure:

- Keyboard navigation.
- Visible focus states.
- Accessible text contrast.
- Semantic form labels.
- Readable typography.
- Color-independent status indicators.
- No clipped content.
- No accidental horizontal page overflow.

Avoid unnecessary page reloads.

Preserve appropriate workspace selections and filters when navigating.

Do not store sensitive Owner credentials in insecure browser storage.

---

# SECTION 32 — STANDARDIZED UI STATES

Every asynchronous interface must correctly handle the following states.

## Loading

Display a restrained loading indicator or skeleton.

Do not display zero values while information is still loading.

## Empty

Explain why no records exist and provide the next appropriate action.

Example:

"No research cases have been created. Start a new investigation."

## Unconfigured

Explain which connection or capability is missing.

Provide a link to the appropriate configuration page.

## Unauthorized

Explain that Owner authorization is required.

Do not expose protected content.

## Queued

Show that work is waiting to begin.

## Executing

Display active execution only when supported by genuine runtime evidence.

## Blocked

Explain the blocking dependency.

Provide an appropriate next action.

## Failed

Display a human-readable failure description.

Provide technical details through an expandable inspection section.

## Stale

Clearly distinguish previously retrieved information from current information.

Display the last successful update time.

## Completed

Provide access to the resulting work product.

## Cancelled

Preserve completed intermediate work and record why execution stopped.

All actionable buttons must provide feedback.

Do not implement buttons that silently fail or perform no meaningful action.

---

# SECTION 33 — RESOURCE MANAGEMENT, SECURITY AND RECOVERY

Implement central resource controls.

Track:

- Active research cases.
- Concurrent requests.
- Token usage.
- Provider expenditure.
- Local compute estimates.
- Queue depth.
- Latency.
- Provider failures.
- Remaining authorized budgets.

Use atomic expenditure reservations before paid dispatch.

Reconcile reservations with actual reported usage.

Unknown usage must not be recorded as zero.

Implement:

- Global limits.
- Provider limits.
- Research-case limits.
- Concurrency limits.
- Timeouts.
- Circuit breakers.
- Emergency pause.
- Authorization expiration.

Prevent:

- Unauthorized model execution.
- Unauthorized task assignment.
- Agent impersonation.
- Permission escalation.
- Credential exposure.
- Prompt injection.
- Unsafe generated-code execution.
- Unrestricted external requests.
- Duplicate financial records.
- Cross-account contamination.
- Unauthorized paid calls.

Preserve all existing Owner-reserved permissions.

Implement restart recovery for incomplete research.

Preserve uncertain operations for reconciliation rather than silently repeating them.

Version migrations and document backup and rollback procedures.

Do not reset paper accounts.

Do not delete research or conversation histories.

Do not enable live trading.

Do not automatically merge or deploy production changes.

---

# SECTION 34 — IMPLEMENTATION SEQUENCE

Implement GD10 incrementally.

Do not attempt a simultaneous uncontrolled rewrite of every workspace and service.

## GD10-01 — Architecture and Interface Foundation

Implement:

- Baseline inspection.
- Backend capability inventory.
- Existing interface inventory.
- Shared design tokens.
- Consolidated application shell.
- Grouped navigation.
- Route compatibility.
- Shared UI components.
- Initial research-case contracts.

Deliver a functional interface shell without breaking existing capabilities.

## GD10-02 — Institutional Research Experience

Implement:

- Research Committee.
- Unified New Research workflow.
- Research case detail pages.
- Living Research Room improvements.
- JARVIS coordination.
- Agent identity integration.
- Durable task routing.
- Concurrent research.
- Genuine collaboration.

## GD10-03 — Multi-Model Intelligence

Implement:

- Provider interfaces.
- Model Management.
- Agent-to-model configuration.
- Provenance.
- Resource authorization.
- Usage tracking.
- Multi-model research execution.

## GD10-04 — Market Intelligence and Institutional Knowledge

Implement:

- Market Intelligence.
- Universal instrument discovery.
- Watchlist integration.
- Approved autonomous discovery.
- Knowledge Library.
- Shared research retrieval.
- Global search.
- Notifications.

## GD10-05 — Investment, Quantitative Research and Learning

Implement:

- Investment Committee integration.
- Quantitative Laboratory.
- Trading Desk research integration.
- Performance & Learning.
- Research benchmarks.
- Agent evaluation.
- Forecast outcomes.
- Institutional feedback.

## GD10-06 — Governance and Release Consolidation

Implement:

- Integrity & Oversight.
- Development Center.
- System Settings.
- Legacy interface relocation.
- Security verification.
- Full regression testing.
- Browser testing.
- Release packaging.
- Documentation.

Each phase must preserve an internally consistent working application.

A later phase must not enable functionality whose prerequisites remain unverified.

---

# SECTION 35 — MANDATORY ACCEPTANCE TESTS

Run both backend and human-facing acceptance tests.

## Test A — Complete thematic research

Commission a quantum computing investigation through the human interface.

Verify actual task creation, evidence retrieval, independent assessments, challenges, revisions and persisted final reports.

If required providers are unavailable, report the integration as blocked.

Do not fabricate company rankings.

## Test B — Interface navigation

Verify every primary navigation item.

Verify existing route compatibility.

Verify browser Back and Forward navigation.

Verify deep links to specific records.

Verify that no duplicate navigation appears in embedded workspaces.

## Test C — Interface actions

Inventory every changed button, form, tab, filter and contextual action.

Verify that each control:

- Performs the intended operation.
- Enforces authorization.
- Displays meaningful feedback.
- Handles failure correctly.

Do not leave non-functional placeholders appearing operational.

## Test D — Agent identity

Verify consistent identity across Messenger, JARVIS, Research Room, Meeting Room and Agent Directory.

Verify appropriately scoped memory.

## Test E — Model diversity

Where authorized and configured, execute real research using different underlying models.

Verify provider identity, requested model, reported model, task receipts and resulting work products.

If unavailable, report BLOCKED rather than claiming live success.

## Test F — Concurrent research

Run multiple approved cases.

Verify context isolation, task independence, resource enforcement and correct UI representation.

## Test G — Institutional memory

Complete a research case.

Restart the application.

Create a related authorized investigation.

Verify relevant approved knowledge retrieval with original provenance and uncertainty preserved.

## Test H — Numerical error

Introduce a controlled incorrect numerical claim.

Verify independent detection, correction and preservation of the original.

## Test I — Provider failure

Interrupt an inference provider.

Verify the correct failure state, authorized fallback behavior and accurate UI feedback.

## Test J — Budget exhaustion

Attempt to exceed approved spending.

Verify backend denial before unauthorized dispatch.

## Test K — Emergency pause

Pause autonomous research during operation.

Verify new dispatches cease and uncertain in-flight requests are accurately recorded.

## Test L — Paper trading protection

Attempt to convert a research vote into an unauthorized live transaction.

Verify rejection.

## Test M — Responsive UI

Test all representative screen sizes.

Verify forms, tables, conversations, inspectors, navigation and critical controls remain usable.

## Test N — Historical preservation

Verify existing messages, meetings, research records, paper accounts and historical directives remain intact.

## Test O — Cross-workspace consistency

Create a research case.

Verify Command Center, Research Committee, Living Research Room and Agent Directory display consistent authoritative status.

Verify completion is reflected appropriately in Knowledge Library and Performance & Learning.

---

# SECTION 36 — VERIFICATION AND RELEASE REQUIREMENTS

Run applicable:

- Syntax tests.
- Existing unit tests.
- New unit tests.
- Integration tests.
- End-to-end tests.
- Regression tests.
- Authorization tests.
- Concurrency tests.
- Recovery tests.
- Budget tests.
- Data integrity tests.
- Browser tests.
- Responsive layout tests.

Investigate inherited failures.

Do not conceal failures by deleting tests or arbitrarily weakening assertions.

Capture real browser screenshots of the implemented interface.

Provide before-and-after evidence for major redesigned workspaces.

Screenshots alone are not functional verification.

Record acceptance results as:

- PASS
- FAIL
- BLOCKED
- NOT TESTED

Clearly distinguish controlled fixture testing from real model execution.

Do not perform unauthorized paid tests.

Do not declare GD10 fully operational when essential functionality remains unverified.

---

# SECTION 37 — FINAL DELIVERABLES

Provide:

1. Updated application source code.
2. Complete development Git diff and commit history.
3. GD10 implementation report.
4. Backend capability inventory.
5. UI migration report showing what was retained, relocated, consolidated, replaced or archived.
6. Updated application architecture.
7. Updated navigation and route map.
8. Database migration documentation.
9. Before-and-after interface screenshots.
10. User journey verification report.
11. Model configuration guide.
12. Research workflow guide.
13. Institutional memory documentation.
14. Agent scoring methodology.
15. Research benchmark methodology and actual results.
16. Security and governance report.
17. Complete test results.
18. Known limitations and unresolved failures.
19. Updated README.
20. Updated release manifest.
21. Windows-compatible release package if the required environment is available.
22. Installation instructions.
23. Backup and rollback instructions.
24. Before-and-after capability comparison.
25. Recommendations for the next development directive.

Create an Owner-facing user manual explaining the purpose of every primary workspace.

For each workspace, explain:

- What it is for.
- When to use it.
- What the Owner can do.
- How it connects to other workspaces.
- What functionality requires authorization.

Preserve existing historical releases and documentation.

---

# FINAL IMPLEMENTATION PRINCIPLES

ONE DESK must not become an increasingly complicated collection of features.

Every new capability must have a logical institutional purpose and an appropriate home within the interface.

The user should be able to move naturally from:

Discovery → Research → Collaboration → Verification → Decision → Evaluation → Learning.

Every stage should preserve the context of the preceding stage.

No unnecessary manual copying, re-entry of information or disconnected workflows should be required.

The Owner should be able to understand the institution from the top down while retaining the ability to inspect evidence from the bottom up.

The interface must demonstrate the actual state of the institution.

The intelligence must be supported by genuine execution.

The learning must be supported by evaluated outcomes.

The autonomy must remain governed and bounded.

The development process must preserve historical integrity.

Prioritize usability over feature accumulation.

Prioritize verified intelligence over simulated activity.

Prioritize institutional learning over conversational output.

Prioritize reliability over unnecessary complexity.

Prioritize human understanding over technical exposure.

Begin by verifying the authoritative repository baseline, mapping existing interfaces and services, and then implementing GD10 in the prescribed phases.

# END OF MASTER DEVELOPMENT DIRECTIVE