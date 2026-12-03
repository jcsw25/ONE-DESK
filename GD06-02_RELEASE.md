# GD06-02 · Changes since GD05-01D

## Connected research pilot (GD06)

Open Research Committee → Connected research pilot to create a proposal, review its scope, and approve a single six-call comparison. Sophia writes a single-agent baseline. Separately, Sophia and Victor produce independent initial assessments, Victor challenges the lead note, Sophia revises it, and G-Dragon synthesises the evidence and unresolved disagreements. Both arms use the same World Bank annual US inflation observations. The Owner compares the results across nine criteria and records a decision.

The workflow stores versioned claims, evidence, calculations, objections, handoffs and an audit history. It checks local Owner credentials and ledger health, limits the run to one admission and six calls, and supports cancellation and timeouts. Dedicated local llama.cpp inference is required for this pilot. Existing Hermes chats and meetings retain their own setup.

## Hourly Meeting Room (GD06-01)

The chronological panel beneath the board table is now the single transcript. It keeps live updates, follow mode and Markdown, text and JSON exports. The separate conversation, feedback copy, contribution inspector and seat excerpts were removed.

G-Dragon receives Rachel’s recorded assessment. His authenticated closing LONG or SHORT research vote and rationale decide the direction, including a tied committee vote. Older meetings distinguish a recorded CEO ballot from a confirmed final decision. Missing or contradictory decisions remain visible for review.

## Agent Messenger (GD06-02)

Chat bubbles use more of the available width. The desktop composer shows five rows by default and supports vertical resizing. Desktop portraits measure 60 pixels in the inbox, 68 in the chat header and 42 beside replies. The layout adapts to narrow screens.

Sending an accepted direct message brings the agent to the top. Sorting handles both numeric and ISO timestamps. Bandit Bubu’s saved activity restores its place after a reload.

## Verification and limitations

- GD06 passed eight workflow fixture tests and 41 inherited acceptance checks. Its full run recorded 1,171 passes, 17 failures and one skip. Fifteen failures matched the inherited suite; two Windows file-lock failures passed on serial rerun. The real application also passed Owner login, proposal creation and access-denial checks.
- GD06-01 passed 30 targeted tests. A browser replay displayed ten genuine archived remarks in the single transcript. The tied CEO decision was verified with controlled responses.
- GD06-02 was checked at desktop and phone widths, including composer rows, portraits, direct-agent sorting and Bandit Bubu ordering after reload. Neither maintenance patch reran the full suite or placed a paid Hermes call.
- A live six-call connected research comparison and its research value remain unverified and require Owner approval.

Extract the Windows ZIP into a fresh folder, stop the previous ONE DESK console, and run **OPEN_ONE_DESK_GD06.bat**. See the [Windows and Hermes instructions](WINDOWS_USER_MANUAL.md) and [connected research manual](docs/GD06_OWNER_MANUAL.md).
