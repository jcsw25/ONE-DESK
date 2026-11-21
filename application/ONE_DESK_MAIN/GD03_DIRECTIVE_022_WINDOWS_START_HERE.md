# GD03 — Windows start and acceptance guide

**Status: development candidate. No automatically authorised paper orders, production merges or live brokerage routes.**

1. Extract GD03 side by side with the unchanged GD02 installation; do not copy the ZIP over existing files. Take an external backup of the two original fictional paper journals and all existing chats and research history.
2. From the new `ONE_DESK_MAIN` folder, run `VERIFY_GD03_DEVELOPMENT_CANDIDATE.bat`. The checks do not install packages, perform model calls or place orders. If Git for Windows and Docker are available, retain GD02's separate live isolation preflight; this verifier does not claim it ran.
3. Start the original app via `START_JARVIS_GD03.bat`. It delegates to the retained `START_ONE_DESK_V900.bat`; Node 22+, pinned npm dependencies, Windows process access and configured Hermes are required. Keep only one server on port 3020.
4. Open `http://127.0.0.1:3020/one-desk.html`. In Research, look for GD03 autonomous topics, structured hypotheses, deterministic no-trade decisions and thesis monitoring. In Performance, inspect prospective scores. In System & Operations, inspect Hale's deterministic incident records.
5. Start only a small **bounded, authorised** V830 research mandate using the original Research autonomy UI, not an unlimited model-call schedule. Confirm actual provider timestamps and the real `Hermes` receipt IDs. Observe new V022 source records after a completed real V830 job. Neither the GD03 dashboard nor its manual `/api/v022/sync` invokes models or financial actions.
6. If a market observation is stale or invalid, confirm V830 source rejection, durable Hale incident and blocked downstream source gate. Independently review any affected trade. Do not use the fixture source-data in Node tests as a price feed.
7. Keep the existing V705 paper-order workflow under its prior permissions; DO NOT assume Directive 022 automatically authorised paper order execution. Genuine paper end-to-end acceptance is blocked until an additional explicitly reviewed standing policy is implemented.
8. To roll back, stop GD03 and launch GD02 as before. Do not overwrite financial histories; copy only using the original approved missing-file importer, after careful manual reconciliation.

**Acceptance report:** `GD03_DIRECTIVE_022_IMPLEMENTATION_AND_ACCEPTANCE.md` identifies every remaining gate. No fixture represents a live Windows/Hermes acceptance.
