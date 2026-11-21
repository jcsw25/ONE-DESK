# Luna Desk v8.0.1 — Release Notes

Source-readiness and UI correctness fixes over v8.0.0. No changes to paper-financial engines, Hermes model dispatch, risk policy, agent roster, trading accounts or data migrations. Source integrity manifest and QA tests included.

**Release category:** OFFLINE TESTED. Windows real-service acceptance remains PENDING.

To install: `VERIFY_V801_RELEASE.bat`, backup old folder and stop both app instances, `IMPORT_V801_HISTORY.bat` dry-run then approved copy, `START_ONE_DESK_V801.bat`, `RUN_WINDOWS_V801_ACCEPTANCE.bat`.

The v8.0.1 Windows launcher additionally fixes an `npm ci` exit-code check that was unsafe under cmd.exe parenthesis expansion.
