# GD06 connected research · Owner manual and decision brief

## Open the pilot

1. Extract the entire ZIP into a fresh Windows folder. Install Node.js 24, stop the old ONE DESK console and double-click **OPEN_ONE_DESK_GD06.bat**. Keep your previous installation and records. See WINDOWS_USER_MANUAL.md for the existing workspaces and Hermes setup.
2. Open **Research Committee → Connected research pilot**. Unlock it using the local governance Owner token. The existing application creates this in ONE_DESK/application/ONE_DESK_MAIN/nexus/.owner/governance/credentials.json. Enter only the ownerToken field in the local password box. Keep that file and its signing key private. The page keeps the token in memory.
3. Choose **Create proposal**. This saves a record with zero calls. Its question asks how the two most recent World Bank annual US inflation observations changed and what this implies about price levels. It has a checkable numerical answer and an important interpretive limitation.
4. To enable dispatch, provision a dedicated local llama.cpp server with local GGUF weights at 127.0.0.1:8080. Example command: llama-server -m "C:\models\research.gguf" --alias gd06-research --host 127.0.0.1 --port 8080 -c 32768. Use an instruction-tuned model capable of JSON responses. In PowerShell in the extracted folder, set $env:ONE_DESK_GD06_MODEL = 'gd06-research' and start .\OPEN_ONE_DESK_GD06.bat from that session. The alias must match the server response. See the [upstream model-server manual](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md).
5. Only use a dedicated locally hosted model on that port. The application restricts the destination and sends no provider key. A third-party relay or paid proxy is outside the approved configuration. Local compute and electricity still have costs. This release introduced the local-only pilot path to bound provider spending. Existing Hermes chats and debates retain their own configuration.
6. Choose **Approve and run six local calls** only if you approve the scope below. The page polls the saved record. Open each work product to inspect its claims, citations and revisions. Stop cancels the active request; local compute already consumed remains consumed. After a failure, preserve the record. This pilot admits one run per installation and never retries an uncertain call.
7. Under **Compare the baseline and team reports**, complete all nine criteria. Explain your decision and select **Accept research** or **Mark unresolved**. The result is a local research disposition.

## Evidence-based capability inventory

The GD05-01D Windows package was checked against its manifest. The source baseline was commit f0eedab8b1e110127115a1fd2ee2b99c19db9e85. The runtime is Node/Express with a local HTML/JavaScript interface, existing file-backed research services and a signed SQLite governance ledger. Evidence paths below are relative to application/ONE_DESK_MAIN/nexus.

|Capability|Inspection and status|
|---|---|
|Persistent identities|Verified registry in institution/contextBuilder.js and roster.v1.3.json: 29 registered, 28 eligible. G-Dragon retains Dimon's key. Hale stays isolated. Warden is a governance mechanism. GD06 changes no reporting lines or existing seats.|
|Owner and isolation|Verified working in the running app. governanceRuntime.js checks local connection, host, origin and Owner credential before GD06. GD06 checks ledger health. No task accepts a caller-selected identity, private chat, tool, trade or destination.|
|Shared records|Fixture-verified. institution/connectedResearchGD06.js appends SQLite snapshots with integer versions, author, time, state and hash chain. Old revisions are readable. Separate from the legacy researchJournal.js notebook.|
|Tasks and routing|Existing researchPilotOrchestrator.js uses a different fixed-seat prototype. GD06's six-stage route carries exact versioned work products without Owner relaying messages. Delivery and acceptance are recorded by the seat adapter. A separate recipient identity attestation is unavailable. Fixture-verified; local model execution remains untested.|
|Evidence retrieval|Reuses institution/primarySourcesV54.js, restricted to one World Bank series. Records URL, retrieval time, content and result digests, observations and scope. Publication date is null when unavailable. Fixture-verified; present provider availability unknown.|
|Independent review|Fixture-verified. Baseline, lead and initial challenger receive no prior conclusions. Later stages receive only named outputs. Shared model and evidence still correlate errors.|
|Quantitative execution|Fixture-verified annual-rate subtraction records inputs, unit, result, source version, Node version, method version and finite/increasing-year checks. Independent quantitative reproduction remains unverified.|
|Audit and costs|Version and input hashes, task receipts, errors, request counts, per-turn latency and model-reported usage are retained. Snapshot hashes detect accidental edits. Protection against privileged whole-store rewriting is partial. Monetary hardware cost is unknown.|
|Budget and stop|One admission, six calls, 1,100 requested output tokens per call, 90-second response deadline, one review round, zero retries and zero paid provider calls in the intended local configuration. Effective stop and timeout tested with injected workers. Live engine cancellation unverified.|
|Research value|Unknown. Technical acceptance does not measure research improvement.|

## Architecture, data and authority

The task service records requester, recipient, record/version, exact question, deliverable, acceptance criteria, permitted resource, state and time. A task progresses through requested, delivered, accepted, in progress, responded and closed. Failures and blocked runs remain inspectable. An Owner may leave a proposal unapproved. A scoped recipient may decline with a reason. The backend records the declined task and blocks the run.

The orchestrator checks Owner authority and ledger health, selects seats from the institutional registry, freezes evidence, limits calls, routes results and stops on failure. No scheduler or retry loop is added. The audit service preserves snapshots and reconstructible events in nexus/data/gd06/research.sqlite. Reports carry local claim IDs, types, evidence-year references, assumptions, methods, opposing case, confidence, falsification conditions, objections, revisions, disagreements, limitations and next action. Address a claim by record/version/claim ID. The backend checks the reference exists; the Owner evaluates whether it supports the claim. No model output is executed.

|Transition|Authority|
|---|---|
|Proposed → approved|Authenticated Owner approves one source, fixed question, participants and six-call budget.|
|Approved → assigned|Backend retrieves and freezes the official packet, validates its digest and selects the allowed seat.|
|Assigned → submitted|Sophia submits the lead note; Victor separately assesses the same observations without seeing it.|
|Submitted → challenged|Victor receives both independent work products and can contest or uphold specific claims.|
|Challenged → revised|Sophia receives the objections and records what changed or survived.|
|Revised → Owner review|G-Dragon synthesises the four team products and preserves unresolved disagreement.|
|Owner review → accepted / unresolved|Owner records the nine comparison criteria and rationale.|
|Stop or block|Owner can stop the active run. Backend halts on timeout, failure, stale state or loss of authority. No order, publication or external message is authorised.|

## Two-week pilot and baseline

Owner decides whether to authorise one run within the proposed two-week evaluation window. One standing approval covers that run's fixed handoffs. Both arms use the exact same dated packet, model and per-call limits. Run one independent Sophia baseline versus five team calls: Sophia lead, Victor independent, Victor challenge, Sophia revision, G-Dragon synthesis. The two-week period starts at approval. No automatic activity is scheduled. Bobby remains independent, read-only and private to Owner. Bobby oversight, Ethan reproduction, Alex operations and Julian technical review require separate assignments. Elon Musk and Ray Dalio remain advisers.

Check both published rates, recompute their difference in percentage points, and distinguish disinflation from falling prices. Measure factual accuracy, evidence quality, unsupported assumptions, material errors caught, useful revisions, reproducibility, decision relevance, costs/time and Owner interventions. Account for one versus five calls and actual task timings. Where practical, give an independently authorised assessor unlabeled copies; the shipped Owner form is labeled. One pilot offers preliminary evidence. Keep added complexity only if its verified benefit justifies the extra work.

## Prioritised gaps, sequence and rollback

|Problem and evidence|Smallest change, proposed accountable role and approval|Verification|
|---|---|---|
|P0 Live compatibility unknown; only fixtures ran|Owner provisions a dedicated local GGUF and authorises the single pilot. Julian assists only if assigned.|Inspect six real replies, the frozen source, model name, timing and any failure.|
|P0 Value unknown; identity labels do not establish independence|Owner scores the baseline and team with the recorded criteria.|Identify a material corrected or introduced error and impact on the decision.|
|P1 Provider spending and identity proof unavailable|Julian, if assigned, proposes a paid adapter only with an enforceable hard cap and backend recipient receipts. Separate integration approval.|Verify denied dispatch and cost reconciliation before activation.|
|P1 Shared-model and source dependencies|Owner can invite a private Bobby review or a separate Ethan calculation if warranted.|Preserve the separate approval and actual result; no implied independent reproduction.|
|P2 Scaling storage|Full snapshots duplicate authorised work products. One run bounds growth. Alex may assess normalized storage if scope expands.|Approve scale only after measuring research value, storage and integrity.|

Implementation sequence: verify the parent, register the Owner-only page and service, exercise the controlled handoff using fixtures, test the real login surface, then submit the real evaluation for Owner approval. Acceptance covers correct recipient and version, independent inputs, persisted handoffs, stale and duplicate admission, corruption, blocked evidence, invalid citations, timeout, stop and access isolation. See GD06_RELEASE.md for actual results and limitations.

If a control fails or outcomes do not justify cost, stop GD06, preserve the folder and its private database, and launch the previous GD05-01D installation. No existing histories are migrated. Never remove an admission record to retry uncertain work. The original directive is included alongside this manual.
