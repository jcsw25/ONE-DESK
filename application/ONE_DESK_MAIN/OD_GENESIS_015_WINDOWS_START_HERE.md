# ONE DESK v9.0 Windows Setup and Acceptance

This release is **an experimental autonomous engineering prototype, not a demonstrated unrestricted self-improving institution**.

1. Keep the previous v8.5.2 installation. Make a backup of its entire folder, especially any private paper-account and research records. Extract v9 into a **new** folder.
2. Run `VERIFY_V900_RELEASE.bat` to verify the source manifest and execute the focused Genesis tests. Node.js 22+ is required.
3. Stop all ONE DESK instances. Run `IMPORT_V900_HISTORY.bat` and inspect its dry run before permitting a copy-only migration. Do **not** merge the paper account histories or overwrite existing files.
4. Run `START_ONE_DESK_V900.bat`. The launcher checks Node, Git, Express dependencies and whether the local port is already occupied. If dependencies are missing, it explicitly requests consent before a locked `npm ci`.
5. Open `http://127.0.0.1:3020/one-desk.html#operations` and locate the existing **Evolution Center → Project Genesis** panel. `RUN_WINDOWS_V900_ACCEPTANCE.bat` performs only read-only HTTP checks; no paid Hermes calls or paper trades.
6. To authorise genuine model-assisted engineering, explicitly set an allowed source scope, an expiration time, the number of tool steps and maximum potentially paid Hermes calls. The engine will reserve a call before dispatch and will not silently retry unknown outcomes.
7. Create a test objective or permit read-only regression observation, approve the task and advance the isolated worktree. For agent-modified JavaScript, additional test-execution approval is required. Inspect the resulting changed files, test log and Git candidate SHA. **No production merge is performed automatically.**
8. If an operation becomes `NEEDS_REVIEW`, inspect its actual worktree and model receipts before using explicit recovery. Do not restart potentially billed calls blindly. To discard an isolated candidate use the task's worktree removal action; this does not modify the running application.
9. To roll back the application, stop v9 and start the untouched v8.5.2 folder with its original backed-up data. Do not overwrite private ledgers to force compatibility.

## Genuine live acceptance remains pending until performed on your machine

- Actual Windows startup and Git worktree operations.
- Genuine Hermes architecture/developer/critic completions and their receipts (requires consent to model expenditure).
- An unfamiliar real application defect corrected without a prescribed patch and reviewed independently.
- Independent varied-task, blinded held-out comparisons demonstrating improved performance or learning.
- Actual browser automation connected to a running local backend (the release's Chromium checks used fixture APIs).

Run tests on a disposable development installation, not against your private production account history. Do not enable unrestricted execution of model-authored code without a real OS sandbox.
