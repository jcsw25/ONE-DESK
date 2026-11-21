# ONE DESK v8.4.0 — Windows Acceptance & Rollback

This runbook is pending execution on the Owner's Windows PC. No remotely conducted Windows or Hermes validation is claimed.

1. Back up your existing ONE DESK `nexus\data` and any historical journals/credentials outside both installation folders. Keep v8.3 and v8.2 intact. Stop all old ONE DESK servers.
2. Extract `ONE_DESK_v8_4_0_Unified_Research_Interface_FULL_APPLICATION.zip` into a **new folder**. From `ONE_DESK_MAIN`, run `VERIFY_V840_RELEASE.bat`. Check hashes before continuing.
3. Run `IMPORT_V840_HISTORY.bat`; inspect the dry-run results, confirm source and destination balances, then explicitly approve only missing-file copying. Never overwrite destination files.
4. Start `START_ONE_DESK_V840.bat`. It checks Node.js 22+, installed dependencies and port availability before attempting startup. It must not silently initiate paid model calls.
5. With the app running, execute `RUN_WINDOWS_V840_ACCEPTANCE.bat`. That reads local backend and public pages; it makes NO Hermes calls or paper orders.
6. Open `http://127.0.0.1:3020/one-desk.html#command` and visit Research Committee, Hourly Meeting Room and Messenger via the fixed sidebar. Refresh, use browser back/forward, resize the window, and repeat on mobile-width browser. Confirm teal+white theme, actual meeting transcript, no duplicate menu, no gold flash.
7. With explicit Owner consent, test one genuine research assignment and one live Hermes meeting with a bounded call budget. Confirm recorded completed turns, Rachel/Dimon final decision, no fabricated replies, and saved meeting after restart. Confirm direct agent Messenger history.
8. Test relevant Trading Desk controls in fictional mode only, both account ledgers, position origin labels and Dimon review if authorised. No real broker execution.
9. Inspect `logs` and System & Operations for errors, and repeat read-only acceptance after restart.

**Rollback:** stop the v8.4 server; restart the untouched old version. Do not replace old files or private ledgers. If an import conflict occurred, restore from the external backup and inspect journal hashes before resuming. The importer never overwrites destination files.
