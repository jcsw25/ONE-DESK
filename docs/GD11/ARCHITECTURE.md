# How the Living World connects to ONE DESK

## Navigation, map and character design

The existing `one-desk.html` shell mounts Open World immediately below Command Center. Its iframe loads on demand. The world also opens as its own full-screen page. The other workspaces, including Watchlist, Meeting Room, Messenger, JARVIS, Hale and Trading Terminal, remain directly accessible. The visual design uses a forest-green and warm-gold town interface and the existing neon institutional dashboard.

The Canvas 2D renderer uses a 1,152 × 992 logical-pixel town, a 784 × 607 HQ and 494 × 330 interiors. The client and server share map coordinates, walkability and entrances. A cached scenery layer and depth-sorted characters keep draw work bounded. Building art, trees, fountains and monuments load from local WebP files. The minimap, HUD and inputs remain usable at narrow widths. Lighting and simulated rain are visual effects.

Bobby has his own feline sprite, executive suit and black top hat, a permanent bronze monument, the existing Chairman portrait and the same institutional seat. G-Dragon wears his signature hat. The human pixel characters use colours sampled from their existing portraits with individual clothing and hair choices. Full portraits are available in People and Messenger. Candy’s monument derives from the supplied photograph and preserves the bouquet and cascading orchids. The photograph itself is excluded from the archive. Flower rings run from roses to hydrangeas to peonies. The written concept determined the town layout.

## Living Organization Protocol

The existing seat registry supplies canonical IDs, names and roles. Bobby maps to the historical Chairman ID and G-Dragon to the historical CEO ID. Private oversight stays in Hale’s service. Ambient walks, saved positions and seated animations model physical presence. A reported research case, published model response, environmental decision or trade result requires an underlying service record.

A local SQLite database stores avatar appearance, parties, scoped chat, chess, initiatives, events and milestones. The server uses transactions, request identifiers and an append-only SHA-256-linked world event history. It reconstructs work groups from genuine decision records. Restarting marks an interrupted world dispatch and preserves its status. Visits, existing mandates and active games use the same database across restarts. Clearing a visitor’s browser cookie loses access to that visitor profile.

The Owner grants a local initiative budget of one, two, four or eight decisions, an interval of 5–60 minutes and a maximum 24-hour mandate. A scheduler admits a single decision at a time, reserves its unit of budget before the call, and checks institutional health and workload. A selected colleague can hold, commission research or choose a specific permitted environmental slot and asset. The server validates the returned object and stores identity, reason and reported tokens. Changing a decoration records its previous value. Reversal restores the prior version. Approved research work enters GD10’s existing case store and can pass through independent input, challenge, rebuttal, revision and G-Dragon’s synthesis. Work already reviewed by the Owner can inform later authorized requests.

## One physical and institutional meeting

Both views use `investmentCommitteeV60` and the same saved meeting record. The town reads the current meeting ID and participants, assigns seat destinations and records simulated physical arrivals. The dashboard obtains attendance from the same town state. Gray, amber and green distinguish away, approaching and seated. The physical view displays the latest public remark and its speaker. The full transcript, sources, ballots and research decision open through a meeting-specific link.

Hermes remains the normal provider. If it fails before publishing an opening contribution, the Owner can explicitly continue the same manual eight-member research debate using a locally installed model. The on-device route checks the model, restricts inference to loopback and retains the failed gateway attempt. Every new reply carries its own provider, model and output digest. Before accepting a ballot, the committee checks its direction, confidence and original rationale. A single Owner-authorized closing revision can correct a duplicate CEO rationale, preserving the earlier contribution. A recovery or revision cannot arm trading. Clipped extracts in the town link to the full, attributable record.

## Chess, training and the arcade

The bundled chess.js library handles legal moves, castling, en passant, promotion, draws and checkmate. A separate worker runs a time-bounded alpha-beta search. The authoritative board stores FEN, moves, elapsed clocks and a revision. A stale or illegal move is rejected. Agent moves consume local CPU, with no model calls. Results and both players’ ratings are written together, once per eligible finish. Five-minute Blitz and ten-minute Rapid have separate internal Glicko-style pools with rating deviation. Matches expose replay, PGN and spectating. Three-seat tournaments schedule each pair.

Optional daily challenges select eligible players, rotate participants and use rating distance to break ties. A meeting preempts a participating player’s chess work. The tactical benchmark compares two depths on four fixed positions, two reserved for evaluation. It records moves and node counts and adopts a deeper setting only if the held-out score increases without a calibration loss. This small benchmark measures those positions. General chess strength requires a larger independent evaluation. The original pocket-billiards physics and Signal Memory use no model tokens. [chess.js source and BSD-2-Clause licence](https://github.com/jhlywa/chess.js)

## Financial records and institutional learning

The Hall reads existing prospective, spot and derivatives-referenced paper books. It distinguishes open, profitable, losing and break-even records and retains book, thesis, entry, exit, stops, targets and available P&L. Where transaction records allow it, the existing independent ledger verifier recomputes arithmetic. Prospective paper, other paper books and outside brokerage activity are never merged into an asserted live account. Every newly observed closed record can open one review case. The Owner can record an evidence-based lesson, which later local decisions can retrieve with its source trade ID. A saved lesson alone is not proof of improved investment performance.

## Independent oversight

Hale runs as a separate, loopback-only process, with a dedicated credential and private signed log. He reads world events through an independent read-only database connection, recomputes their hashes and compares the head against a previous signed checkpoint. He can identify missing or edited history covered by that checkpoint. Ordinary agents cannot use his private chat or token. An administrator controlling the host, stores and credentials is outside this local assurance boundary. Other monitoring uses his existing institution hooks. The public town sees an officer and station, never the contents of his private conversations.
