# GD09 Owner manual

## Start ONE DESK on Windows

1. Extract the entire ZIP into a new folder. Keep the previous installation and back up its private data before migrating. The GD7.1 and GD08 manuals included here describe the existing installation and governance access.
2. Open **OPEN_ONE_DESK_GD09.bat**. It starts the independent Officer process and opens the cumulative ONE DESK application with its existing launcher. Keep the research server running for hourly work. For live research, complete the included Hermes setup and confirm a real agent reply in Messenger before authorising recurring work.
3. If PowerShell reports that a downloaded helper script is blocked, review the two officer scripts in ONE_DESK/application/ONE_DESK_MAIN/scripts and use their Windows file Properties > Unblock if you trust the extracted release. START_OFFICER_HALE.bat can start Hale separately.

## Talk privately to Officer Hale

Choose **Hale** immediately below **JARVIS**. Run **OPEN_HALE_TOKEN.bat** in the extracted folder to copy this installation’s dedicated Officer token, paste it in the private station, and connect. The governance Owner token is a separate credential. Use **Open private dashboard** if the embedded panel cannot load. The default Officer address is http://127.0.0.1:3041/. If you set LUNA_OFFICER_PORT before starting the service, open that port directly. Confirm the expected service owns the port if the launcher reports it is already occupied.

The station shows its heartbeat, signed log status, last scan, active investigations, check count and recent activity. Run a spot check on demand or verify a phrase against the observed ledger. Ask “How many checks are recorded?” to get a grounded answer. Free-form advisory answers require a locally installed Ollama model named by LUNA_OFFICER_MODEL when starting the Officer service. Use **Lock private station** when finished. History is retained in the private Officer log and the 30 most recent exchanges return after authentication. Local administrators and processes running as your Windows user can have access to that storage. The release has no independent Windows account-isolation certification.

## Start Rachel’s hourly research loop

1. Open **Research Committee → Rachel’s top three**. Expand the recurring-cycle controls below the cards and history.
2. Set a daily board limit (1–4), USD size, stop, target and maximum hold time for paper positions. Enter the local governance Owner token and choose **Enable hourly cycle**. This authorises recurring model usage across restarts until you pause it. Existing research, committee and account limits continue to apply.
3. The running server checks for the first eligible hour within about 20 seconds. It checks official sources, then asks Rachel to rank up to three eligible subjects. Each card shows her question, rationale, source links, market illustration and proposal status. The timestamp is the last successful ranking. Current autonomous coverage is BTC, NVDA and SPY. A missing source, model failure or exhausted budget appears in cycle history. If fewer candidates qualify, fewer cards are possible.
4. The top candidate goes to specialist review, Sophia, Rachel and Alex. An approved dossier moves into the Hourly Meeting Room. Follow its transcript from the cycle history. G-Dragon’s recorded closing direction and a fresh eligible quote allow a paper entry using the Owner’s terms. Track entry, units, direction, stop, target, expiry and profit or loss in the cycle history and paper ledger. Keep the server running for quotes and monitoring. A blocked or declined dossier, missing verdict, unavailable quote or risk limit can prevent a fill.
5. **Pause loop** stops new hourly work. An in-flight request may finish. Existing positions stay under the existing paper monitor. Missed hours are not replayed. Each eligible hourly ranking can consume a model request even after the daily board limit. Each admitted board cycle can add four dossier reviews and ten committee turns. Source availability and provider fees depend on your configuration.

## Verification

See GD09_RELEASE.md for the test results and limitations. The research screenshot uses labelled synthetic source material from a disposable end-to-end test. The Hale screenshot shows the running Officer service with a disposable private ledger.
