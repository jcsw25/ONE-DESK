# ONE DESK 8.5 — Windows Installation and Safe Evolution Demo

1. **Backup first.** Keep your existing v8.4 installation completely intact. Extract this complete v8.5 archive to a *different* folder.
2. Run `VERIFY_V850_RELEASE.bat`. A failed manifest check means you should not continue.
3. If Git for Windows is installed, run `BOOTSTRAP_EVOLUTION_GIT_V850.bat`. This creates a source snapshot from verified manifest files only and does not add private runtime data to Git. Without Git, regular ONE DESK functions can run, but Evolution Git workspaces remain unavailable.
4. With both apps **stopped**, run `IMPORT_V850_HISTORY.bat`, review the dry run and only then approve missing-file-only import. Inspect both fictional accounts separately. Do not overwrite credentials.
5. Start `START_ONE_DESK_V850.bat`, which checks Node.js 22+, the pinned npm dependencies and port 3020. Visit `http://127.0.0.1:3020/one-desk.html` and navigate through **Tools & archives → System & Operations → Evolution Center**. The sidebar still has only the four requested main shortcuts.
6. Click **Run real tests** to store a real, read-only, predeclared test observation. To permit local recurring development checks, grant a time-limited **isolated development** mandate with a cycle budget. Keep the optional Hermes-call budget at 0 unless you explicitly approve a billed development patch proposal.
7. To observe a complete zero-cost source-fix experiment, open a separate command prompt at the extracted application root and execute `node scripts/evolution-isolated-acceptance.js --run-isolated-demo`. This uses a controlled nontrading test fixture, not your account or production code. Review the generated JSON in `logs`.
8. Run `RUN_WINDOWS_V850_ACCEPTANCE.bat` for additional read-only running-app checks. Genuine model requests and actual Windows research/trading acceptance are separate tests and remain pending until performed locally.

If any launcher, dependency or Git step fails, keep v8.4 and read the exact error displayed; **do not** delete your old history. Stop the ONE DESK server with `Ctrl+C`.
