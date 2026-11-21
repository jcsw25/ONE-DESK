# ONE DESK v8.0.0 — Safe Windows Installation and Rollback

This release has **not** been tested on the Owner's Windows environment. Use a new directory and keep the prior v7.0.9 folder unchanged.

1. Stop every Luna Desk server. Extract the full v8 ZIP next to, not over, the old folder.
2. Back up the previous `LunaDesk_MAIN` folder before using any import tool.
3. Run `VERIFY_V800_RELEASE.bat`. The source SHA-256 manifest excludes private runtime files and the test report is not a live Hermes acceptance claim.
4. Run `IMPORT_V800_HISTORY.bat`. Enter the prior `LunaDesk_MAIN` path; inspect DRY-RUN; approve only the copy-only missing file import when correct. No secret/token/key files are copied.
5. Run `START_ONE_DESK_V800.bat`. Check Node.js >=22; optionally approve `npm ci` of lockfile dependencies if absent. Launcher aborts when port 3020 is occupied to prevent opening an old app accidentally. Logs are saved under `logs`.
6. Open `http://127.0.0.1:3020/one-desk.html` and separately confirm equity, positions, orders and history for Mode A and Mode B. These are not combined. Do not place a paper trade until the ledger integrity checks pass.
7. Run `RUN_WINDOWS_V800_ACCEPTANCE.bat` for read-only endpoint checks, then separately run approved model/provider/browser tests.
8. For rollback: stop v8, reopen your preserved v7.0.9 application folder and run its original launcher. Do not transfer newer journals backwards without an approved reconciliation plan.

**No real-money trading, exchange account credentials or wallet signing is provided.**
