# Upload ONE DESK to a private GitHub repository

This project archive is **ready to become a Git repository**. It is not automatically published and does not contain GitHub credentials.

## Preferred method — Git for Windows (recommended for large historical Git bundles and backup ZIP)

1. Sign in to GitHub and create a **new PRIVATE** repository named `ONE-DESK`. Leave *Add README*, *.gitignore*, and license unchecked because they are already present here.
2. Extract `ONE_DESK_GITHUB_READY_GD03.zip` somewhere safe. Open its `ONE_DESK` directory.
3. Install Git for Windows if `git --version` does not work.
4. Double-click `UPLOAD_TO_GITHUB.bat`, paste your empty private repository's HTTPS URL (e.g., `https://github.com/YOUR_ACCOUNT/ONE-DESK.git`) when asked, inspect the staged files, and type `PUSH` only after checking that no private account data/secrets were added. Authentication uses your existing Git credential manager or the GitHub browser sign-in. Never paste a PAT into a file or share it here.
5. Refresh the GitHub repository. Confirm `README.md`, `application/`, `docs/project-history/` and `AGENTS.md` are present. Make sure the repository says **Private**.

### If you prefer commands

Open PowerShell in the extracted `ONE_DESK` directory:

```powershell
git init -b main
git add -A
git status --short
git commit -m "Import ONE DESK GD03 source and full project history"
git remote add origin https://github.com/YOUR_ACCOUNT/ONE-DESK.git
git push -u origin main
```

### Important

- GitHub web upload may reject individual large files. Use Git for Windows as above. The largest tracked original source asset is ~34.5 MB (below the typical 100 MB hard limit), but the complete repository will require upload time.
- Embedded `OD_*_HISTORY.bundle` files are historic project records, not separate fresh commits in this new repository. This import commit is not being represented as the original full development chronology.
- The exact GD03 `RELEASE_SHA256.json` remains in `application/ONE_DESK_MAIN/`. `docs/` and new root metadata are intentionally additional and not included in GD03's original source digest.
- Do not start two different ONE DESK installations on port 3020.
- Before uploading, keep the original GD02 installation and private financial journals backed up separately; this source repo contains no live journal backup.
