# Install, preserve data and roll back

## Fresh trial

Extract the entire archive into its own short folder. The root **OPEN_ONE_DESK_GD11.bat** starts the independent Officer service and the established ONE DESK launcher. Node.js 24 with npm was used for verification. Git for Windows provides optional project history and the locally initialized development checkpoint. The release includes locked dependencies, game artwork, the chess rules and the complete cumulative source. The core world runs on loopback. Market feeds, news, hosted Hermes and optional providers still need working connections. [Start here](../../../START_HERE_GD11.md)

The dashboard normally listens on port 3020 and the private Officer station on 3041. If a previous copy is using either port, close that installation, including its Officer process, before switching. The launchers report a conflict. Keep terminal windows open while using the app. Use the same local host spelling in bookmarks. Browser visitor identity and remembered meeting access are tied to the installation/browser origin.

For on-device inference, install Ollama and pull the exact model names you intend to use. Start Ollama first. Configure the appropriate seats under Model Management, check the reported model identities and inspect a completed receipt. For hosted Messenger seats, start your signed-in Hermes desktop app and then launch ONE DESK. A displayed provider error or empty answer is not a verified contribution. Look at the individual turn status and published response. [Connect Hermes to GD11](HERMES.md)

## Create or migrate data

A fresh launch creates its own storage. The first town visit creates `nexus/data/gd11/world.sqlite` in the installed application. The world schema version is 1. The game tables are additive. Existing research, meetings, financial ledgers, approvals and Officer records keep their original stores. A visitor cookie identifies the saved avatar, party, messages and inventory. Clearing it creates a different visitor. Export a copy of anything important before clearing browser data.

1. For a clean trial, leave your existing installation in its present folder and launch the extracted candidate separately after closing the older app.
2. To migrate your own history, shut down the old main and Officer services. Make a private backup of the complete old installation, including hidden runtime directories, SQLite files and their sidecar files. Keep any configured external Officer store, existing browser profile and credentials with the backup. Do not post these files publicly.
3. With both copies stopped, transfer the old installation’s own runtime stores to the corresponding paths in the new installation. This normally includes `nexus/data` and `nexus/.owner`; retain a custom Officer data location if configured. Leave the new verified source and its packaged dependency files in place. If you have customized paths, inspect the existing launch configuration before transfer.
4. Start the new application. Open an existing case, archived meeting, paper position and the private Officer history before authorizing new work. Check the audit status. Retain the old backup while trialling. Migration of an unknown customized installation has to be validated against that installation.

## Rollback and recovery

Pause the research mandates, stop the new main and Officer services, and back up the trial installation if you want its new records. Restore or launch the saved previous installation with its matching runtime data. Opening GD11’s new world database in an older release is unnecessary. A new release does not retroactively rewrite archived signed meeting or financial records. An interrupted model dispatch is retained and never inserted into the transcript as a successful reply.

To check the package, compare its SHA-256 with the adjacent download checksum. Inside the extracted folder, run `node ONE_DESK/application/ONE_DESK_MAIN/scripts/verify-release.js`. Root `GD11_MANIFEST.json` inventories each other member of the ZIP and records the source commit, parent releases and test status. With Git, a clone of the included `GD11_SOURCE_HISTORY.bundle` restores the cumulative source branch and its parents. The complete Windows trial also includes the outer launchers and dependency files recorded by the root manifest.

## Observe a full day on your own computer

Start the town, authorize the workload you want, then run `node ONE_DESK/application/ONE_DESK_MAIN/scripts/observe-living-world.cjs http://127.0.0.1:3020 GD11-observation.json 24` from the extracted folder. Leave the computer awake and the application running. The observer polls real wall-clock time and records successful and failed samples. It starts no paid requests. The file inside this release is the snapshot available when the trial was packaged. Day 7, 30, 90 and 180 history is recorded only when an actual running world reaches those dates.
