# Security and GitHub sharing guidance

**Create a PRIVATE GitHub repository.** This archive preserves the user's original source, internal documentation, cumulative build evidence, backup ZIP and historical Git bundles. Do not make it public without a deliberate code/document rights and secret review.

## Exclusions

The upstream GD03 ZIP contains no packaged `nexus/data` account journal, `.env` file, `node_modules`, real credentials, or user private histories in its visible file list. This GitHub export copies that release's original source and reports and **does not** add machine-specific data. This does not guarantee unseen nested Git bundles/backups are free of every possible embedded historical secret; review carefully before public release.

The `.gitignore` blocks common `.env`, private journals, logs, databases, account histories, generated runtime files and credentials. **Do not rely on `.gitignore` alone:** Git already tracks files once added, and secrets can be embedded in source or documents.

Before uploading: inspect `git status` and the initial staged diff, check for credential strings, preserve confidentiality of internal project/research narratives and avoid committing broker access, Hermes tokens, GitHub PATs or financial ledgers. Never add a GitHub token to any script.

## Execution boundary

- Gemini/GPT/Hermes gateway authentication can be unavailable; the app must not fabricate model outcomes.
- Docker-restricted verification is only source-implemented as a development candidate until tested with real Docker Desktop on Windows.
- A Git worktree is not a security isolation mechanism.
- Research and trading remain bounded. Real exchange trading is absent and unauthorised.
- Owner-authorised paper changes still require deterministic preflight/risk checks.

For credential exposure: rotate the credential, revoke prior tokens, remove it from working files, and use GitHub secret-scanning and history-removal practices before pushing any affected commit.
