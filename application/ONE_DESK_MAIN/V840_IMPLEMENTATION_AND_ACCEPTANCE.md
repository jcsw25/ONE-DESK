# ONE DESK v8.4.0 — Implementation & Acceptance

**Directive:** Unified Institutional Interface / Research Committee + Hourly Meeting Room

**Baseline:** latest working ONE DESK v8.3 development source (v8.2 cumulative source retained); version requested as **8.3 → 8.4**, despite a contradictory paragraph in the directive calling the output v8.3.

**Status:** IMPLEMENTED and OFFLINE TESTED; genuine installed Windows/Hermes acceptance **PENDING**.

## Delivered

- Unified light-neutral/teal ONE DESK visual tokens and fixed four-shortcut shell.
- Research Committee and Hourly Meeting Room deep links to one parent workspace and authoritative v60 meeting journal.
- Same-source real Messenger integration (not a replacement agent runtime).
- Trading Desk secondary view retaining the current real paper engine, chat and portfolio supervision.
- Secondary specialist screens hosted under one shell by an allowlist.
- Reduced duplicated captions/slogans and clarified functional actions.
- Versioned non-destructive deployment, startup and acceptance scripts.

## Architecture and scope

`one-desk.html` is the single active SPA shell. `one-desk-v800.js` continues to read authoritative `/api/v800/snapshot` and issue explicitly approved `/api/v810/workflows` requests. `one-desk-v840.js` manages *only the UI* deep links and lazy frames. Within `#view-research`, `#researchMain` holds the current research workflow and v8.3 autonomy controls while `#researchMeeting` mounts the existing `hourly-meeting-room.html?embed=one-desk` which continues using `investment-committee-v60.js` and `/api/investment-committee-v60`. Messenger mounts `/messaging.html?embed=one-desk` and continues using `messaging.js` and `/api/luna-messenger`. Trading mounts `/derivatives-terminal-v704.html?embed=one-desk` and continues using the existing paper engines, Meridian/Circuit and Dimon. No parallel research store, chat store or financial ledger was created.

## Executed tests (offline)

- New `oneDeskUnifiedV840.test.js`: **13/13 PASS** (source contracts, routes, preserved controls, theme and deep links).
- Updated product-identity compatibility tests: preserved and passing under the approved new four-shortcut specification.
- Full historical suite: **1036/1041 PASS, 5 FAIL**, same pre-existing five failures documented in source audit. No tests disabled.
- `node scripts/integration-audit.js`: **PASS**.
- Chromium via `set_content` and injection of real source files + simulated API returns: **desktop and mobile hash/navigation, fixed sidebar, primary shortcut count, iframe single-instance mounts, styling and direct deep-link state PASS**. This is **not** running-server or authentic API acceptance.
- ZIP SHA-256 and release file-hash verification must be included in release output; see `RELEASE_SHA256.json` and `VERIFY_V840_RELEASE.bat`.

## Acceptance still required on Windows

1. Verify extracted ZIP with `VERIFY_V840_RELEASE.bat`; preserve previous installation before importing history.
2. Run `IMPORT_V840_HISTORY.bat` with servers stopped and an external backup; compare separate Mode A and B ledgers and conversation archive before/after.
3. Run `START_ONE_DESK_V840.bat` on Windows with Node 22+ and dependency availability. Run `RUN_WINDOWS_V840_ACCEPTANCE.bat` for read-only endpoint/markup checks.
4. Check all four primary nav shortcuts, direct/reload/back/forward, desktop fixed rail and responsive mobile menu. Confirm `#research` and `#meeting` show the *same* research environment and historical meeting data.
5. With explicit approval for potentially billed calls, exercise genuine research directive, actual Hermes committee, saved transcript, Messenger agent chat and refresh/restart. Test scheduled hourly meeting only within a bounded approved call budget. Do not infer a live Hermes conversation from a fixture.
6. Test paper account screens and position management without resetting balances or using real broker execution. Reconcile after restart.

**Unverified:** actual user data migration, live Hermes, actual Windows page embedding, third-party market feed, live meeting scheduler, full end-to-end research-to-paper lifecycle. **Not represented as validated.**
