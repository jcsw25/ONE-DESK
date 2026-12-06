# ONE DESK GD13 verification

**Corrected Windows trial, 6 December 2026, Australia/Sydney.** The specific GD11.2 collaboration failure was reproduced in the supplied source and exercised in a fresh, running town after correction. The table below distinguishes real runs, controlled tests and checks that still require another environment.

## Source identity

| Source | Verified identity |
| --- | --- |
| Uploaded archive | `ONE DESK GD13-20261205T150211Z-1-001.zip`, SHA-256 `ffc066d165f85155951682af7f1c3e0883c35ca5c37d0bcedeeb891a15a6cea9` |
| Reassembled application | Eight supplied parts. The inner ZIP hash is recorded in `GD13_TRIAL_MANIFEST.json`. Its ZIP integrity check and all 1,903 listed file digests passed. |
| GD12 cumulative baseline | `7e9d4da768900e516ee431a2c9b7eff7906b9c6c`, local source branch `gd12-candidate`. The old GD12 report names `68b187b`, an earlier commit in the same chain. |
| Supplied GD13 | `c85e89bed33da82496359c34179e208826e16e30`, direct child of that GD12 baseline. The supplied bundle identifies HEAD. A published branch name was not established. |
| Corrected GD13 | `03a2df3293713328315b6cd988791b97cd7404b7`, local branch `gd13-verified-trial`, three commits based on the supplied GD13. The incremental source history is in `GD13_VERIFIED_SOURCE_UPDATE.bundle`. The main navigation identifies the running GD13 edition and the Open World guide points directly to the collaboration controls. |
| Trial environment | Windows x64, Node.js 24.14.1, Edge 158.0.4370.45, installed Ollama models, separate temporary application folders and test browser profiles. Original source, credentials and personal journals were not used as test data. |

## Why the town felt empty

The old town kept the collaboration switch inside Nearby Activity. Even after authorization, the scheduler needed an eligible pre-existing assignment. Inspecting a quiet colleague supplied no way to commission a case, and viewing a profile could suppress a finding as if the Owner were already chatting.

In this version, the toolbar, on-map context menu and colleague profiles all lead to research. The Owner may allow Rachel to originate a topic from a retrieved source. The case and findings remain available when the Owner misses an approach. Open **Living World → Research activity → Enable agent-led research → Authorize collaboration** to try the autonomous path.

## Acceptance results

| Check | Observed result |
| --- | --- |
| GD11.2 conversations, tables and notices | A new browser entered an empty research queue and authorized one case. Rachel used the SEC Apple filing index, proposed a filing-date question and chose Isabel. The Owner joined their actual discussion. The pair held a table, saved findings and finished in eight local model turns. Rachel approached the Owner in town. Clicking **Review findings** opened the same case. This verifies a workflow. Their research claims were not independently audited as investment findings. |
| A · Character creation and persistence | A fresh Owner saw the editor, changed preset, confirmed and reloaded. The server returned the same appearance. A separate guest chose a different appearance. The editor, profile and right-click controls are captured in the screenshot folder. |
| B · Movement and character presentation | A real client walked, turned and stopped in HQ. The animated GIF contains 18 captured client frames. Guest direction, position, sitting and standing reached the host in the two-browser trial. |
| C · Agent perception and physical action | G-Dragon received an in-game Party request; an installed local model selected the seat action. Both browsers observed the same occupied HQ chair at (600, 325) and the same arrival message. JARVIS separately received a time-stamped server observation and answered in his private in-game chat using a local model. |
| D · Names and identity | Roster, board, chat labels, profiles, current directory and connected-research views use Kyle and Minnie for the established agent IDs. The names Bobby and G-Dragon map to the established Chairman and CEO seats. Archived statements retain the names that were recorded. Existing compatibility tests passed. An exhaustive review of every free-text archival passage was outside the trial. |
| E/F · Meeting, speech and voting | The real eight-member NVIDIA research meeting produced ten on-device contributions and eight confirmed seats. The browser matched nine distinct visible speaker bubbles to the actor, text and receipt in the live transcript. All ten contributions were in the journal. The boardroom stayed at the upper right of the 1500 × 940 view. Reloading reopened the same completed meeting and its decision. |
| G · Instrument research and execution boundaries | The SIMBA Telecom question included the guessed ticker “TUAS”. The running app retrieved the operator's company disclosure, resolved ASX:TUA, and retrieved dated TUA.AX price history. JARVIS recorded one coverage proposal because the board paper desk did not support the instrument. The initial closing rationale failed the independence check. The Owner requested one on-device CEO revision from the boardroom. Both receipts survived; the record completed with a directional research verdict. The paper journal had zero orders for this research-only case. |
| H · Multiplayer | In two separate Edge profiles on one PC, a real hosted public HTTPS invitation admitted the guest. Distinct characters, shared human Party messages, synchronized movement, sit/stand, an agent's confirmed arrival, reconnect and access revocation passed. A separate trial passed over the local network after the public relay's DNS lookup failed. No active guest invitation is embedded in the evidence. |
| I · Regression | **1,272 passed, 0 failed, 1 skipped, 1,273 total.** The skipped check requires a constrained Linux container. Tests run against the cumulative application cover the meeting journal, world permissions, research, Party, paper controls, institutional data and audit safeguards. The suite includes fixture-driven tests as well as actual local services. |

## Evidence and limits

- **screenshots/GD13-verified** contains the character editor, activity entry, conversation, shared table, finding, live boardroom, concluded meeting, profile and right-click access, host and guest, walking GIF, JARVIS private chat and the concluded SIMBA case. File `ONE_DESK/docs/GD13/ACCEPTANCE.json` includes the case IDs, model receipts, source URLs, observed checks and boardroom coordinates.
- Live trials used local Ollama. Paid Hermes replies, provider-side tool receipts and optional four-turn Party event reactions were not exercised against a paid provider. Budgeting, deduplication and failure handling have controlled regression coverage.
- A second physical device on another Internet connection was unavailable. A public relay name temporarily failed to resolve on one run and worked on another. Internet sharing relies on the relay and DNS. The same-network option was tested independently.
- One complete autonomous case was run. Full-day unattended operation, all local models, every market, every browser and final artistic signoff against the supplied images remain unverified. The shipped character movement uses the existing artwork with directional rendering; individual characters do not each have a newly painted four-direction atlas.
- The two live meetings were explicitly research-only. Paper-order and Owner authorization paths have automated coverage. No new market order or live-broker integration was tested in these meetings. A research verdict is an agent's recorded opinion.
- The package is intended for a separate extraction. No existing production installation, user database or public GitHub branch was changed.

`GD13_FILES_CHANGED.txt` lists every added or modified distribution path. `GD13_TRIAL_MANIFEST.json` supersedes the incoming checksum lists for this trial. The incoming manifests remain available for source comparison.
