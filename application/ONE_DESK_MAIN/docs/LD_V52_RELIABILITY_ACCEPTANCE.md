# LD-V52 — Reliability and Integration Acceptance Protocol

**Release:** 5.2 • Owner acceptance **PENDING** • Trading **OFF**

## Engineering acceptance (offline)

The complete 5.1 archive was extracted and extended in a new v5.2 tree. The source remains cumulative. The release improves the reliability of Owner-initiated research missions, not autonomous trading or general third-party tool access.

### Changes requiring Windows readback

1. Extract a fresh application folder. Old messages and Owner credentials are never overwritten or migrated implicitly.
2. Verify source fingerprints with `VERIFY_RELEASE.bat` and inspect `RELEASE_SHA256.json`.
3. Start the Node server with `start.bat` and run `RUN_WINDOWS_V52_ACCEPTANCE.bat`. It performs only local GETs; no Hermes/model/broker use. A green HTTP page does **not** prove Hermes or source quality.
4. Verify the v5.2 new page `/research-missions-v52.html`, with the original `/research-missions-v51.html` bookmark and `/api/research-missions-v51/*` API continuing to function.
5. Read-only diagnosis: `GET /api/research-missions-v51/diagnostics`. This reports only *configuration* and local state; it does not claim live provider verification. The existing `GET /api/hermes/connection-check` checks reachability without paid inference; transport capability advertisements are not production qualifications.
6. With explicit approval, start one Owner-number mission. The HTTP admission should return immediately, even while Hermes still has outstanding calls. The browser may refresh; observed completed stages must remain in the journal. A second admission of the same mission must be rejected.
7. For cancellation, use a different new mission if you choose to incur another bounded test. Cancel while an actual Hermes call is pending; the established socket must abort, the record must be interrupted and the mission must not replay on restart.
8. Restart the server. Verify completed stage history, evidence IDs and tamper checks; do not automatically resume an interrupted research task.
9. Inspect no known personal data or credentials were shipped in the release ZIP. Never share local `.owner`, the raw Hermes attach ticket or private history files with an external service.

### Hard blockers / not accepted by offline code

- True Windows first-run and browser UX, real paid Hermes session and cancellation, upstream GPT-family model identity/request/cost trace, source accuracy and model-tool isolation are **not** attested here.
- Locally chained SHA-256 journals are unsigned; no independent Owner signature or OS-isolated Hale is provided.
- The older test suite retains ten known failures. Do not work around policy tests by opening Hale shared access or re-enabling non-GPT pathways.
- Endpoint loopback+Origin protection and an explicit approval phrase are not equivalent to cryptographic Owner identity for privileged tasks.
- No live broker access, order placement, economic optimisation or fully autonomous/recurring research execution is enabled by v5.2.

### Rollback

The previous installation remains intact when the user extracts to a new directory. To roll back, stop the v5.2 server and start the previous standalone directory. Avoid mixing `.owner` secrets or private message storage between versions without a separately verified backup and migration plan.
