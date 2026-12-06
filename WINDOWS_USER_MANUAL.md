# GD14 installation and Hermes

1. Install Node.js 24 and Git for Windows. [Download the Windows trial ZIP](https://github.com/jcsw25/ONE-DESK/releases/download/GD14-RC/ONE_DESK_GD14_WINDOWS_RC.zip), extract it into a new folder and close the previous ONE DESK launcher.
2. To enable research agents, configure your model provider with `hermes setup`. Check it with `hermes doctor` and `hermes gateway status`. If the gateway is stopped, run `hermes gateway run` and keep its window open.
3. Launch **OPEN_ONE_DESK_GD14.bat** from the extracted folder. Open **Agent Messenger**, select G-Dragon and send a short question. A completed reply verifies the gateway and model together. Provider charges may apply.
4. For in-world activities, open **Living World**. The [trial walkthrough](START_HERE_GD14.md) covers Owner access, movement and invitations. The [multiplayer guide](START_HERE_GD13_1.md) covers guest setup and reconnection.

If Hermes discovery fails, follow the [Windows gateway setup](docs/GD11/HERMES.md) and use the GD14 launcher when returning to ONE DESK.

## Archived setup instructions for earlier releases

# GD06-02 quick start

[Download the current Windows ZIP](https://github.com/jcsw25/ONE-DESK/releases/download/GD06-02/ONE_DESK_JARVIS_GD06-02.zip). Install Node.js 24, extract the ZIP into a fresh folder, stop the previous server and launch **OPEN_ONE_DESK_GD06.bat**. The existing Hermes connection steps appear below. For the new local-only pilot see the [Owner manual](docs/GD06_OWNER_MANUAL.md).

# GD06 installation

Extract the supplied GD06 ZIP to a new folder and start **OPEN_ONE_DESK_GD06.bat**. Open Research Committee for the connected research pilot. See **GD06_OWNER_MANUAL.md** in the ZIP root for pilot configuration. The following section documents the inherited GD05 workspaces and Hermes integration.

# ONE DESK for Windows

## 1. Download and open ONE DESK

1. Open the [GD05-01D release](https://github.com/jcsw25/ONE-DESK/releases/tag/GD05-01D). Under **Assets**, click **ONE_DESK_JARVIS_GD05-01D.zip**. This is the Windows package with pinned dependencies.
2. Install **Node.js 24** with npm using the [Node.js installer](https://nodejs.org/en/download). In a new PowerShell window, run `node --version` and `npm --version`. Both should print a version. Git for Windows is optional for normal use.
3. In File Explorer, right-click the downloaded ZIP, select **Extract All**, and choose a new short folder such as `C:\ONE-DESK-GD05-01D`. Keep your previous installation if you want its local records. Extracting a release into a fresh folder does not migrate those records.
4. Stop any older ONE DESK server with **Ctrl+C** in its console. In the new folder, double-click **OPEN_ONE_DESK_GD05.bat**. If you downloaded GitHub source instead, the launcher will offer to install dependencies from the lockfile. Accept to continue.
5. Keep the console open. The browser should open the Command Center. If it does not, open [ONE DESK on this computer](http://127.0.0.1:3020/one-desk.html). To shut down, press **Ctrl+C** in the ONE DESK console.


The chairman opens the meeting on your question. Each subsequent speaker receives the preceding public argument, and two members return to answer challenges before Rachel and G-Dragon close the discussion. Eight members vote once each. The two additional replies do not add votes.

Open **Hourly Meeting Room**, enter a question and click **Convene live debate**. Confirm the ten-request budget. In **Board conversation**, choose a reading speed, pause or reveal the next remark. The meeting continues while reading is paused. The full transcript and individual assessments remain available. Existing hourly schedules retain their eight-call budget. To schedule ten-turn debates, pause the existing schedule and explicitly enable the ten-turn option when resuming it.


## 2. Connect Hermes for real agent replies

ONE DESK connects to a running local Hermes Agent gateway. Bandit Bubu uses local character logic and works without a provider account. Other agent replies may use model credits.

1. Install Hermes Agent for Windows using the [official Nous Research installation guide](https://hermes-agent.nousresearch.com/docs/getting-started/installation). Open a fresh **Windows PowerShell** window and run `hermes --version`. The ONE DESK Windows launcher needs a working local executable it can discover.
2. Follow the Hermes setup wizard (`hermes setup`) to select and authenticate a supported model provider. Run `hermes doctor` to check your installation. Configure the provider inside Hermes. Keep API keys and gateway tickets private.
3. Start the gateway with `hermes gateway run` in its own PowerShell window. Leave it running. If your Hermes installation already runs the gateway as a service, use that running instance. The installed CLI must support `hermes gateway attach --json` for this integration.
4. Launch ONE DESK or restart its console. The launcher checks for the local gateway automatically. Open **Agent Messenger**, select **G-Dragon**, and check the connection badge.
5. If Messenger says **Hermes not configured** or **connection unavailable**, stop ONE DESK and open **ONE_DESK → application → ONE_DESK_MAIN → CONFIGURE_HERMES_GATEWAY.bat** inside the extracted release. In a Git checkout, start at **application** instead. Select your trusted Hermes executable, confirm its path, and type **YES** when prompted. After the check succeeds, relaunch **OPEN_ONE_DESK_GD05.bat**.
6. To verify the model end to end, send one short message to G-Dragon and wait for a completed reply. The gateway badge verifies the connection. A returned conversation reply verifies the model. If it fails, check the provider login, billing, selected model and gateway console before retrying.

## 3. Use the workspaces

| To do this | Where to go and what to do |
| --- | --- |
| Try the local character | **Agent Messenger → Bandit Bubu**. Ask “What is your spy mission?” or offer a snack. Messages persist in this browser at this ONE DESK address. |
| Research a company or industry | **Research Committee → Ask the board**. Type a question or choose a dated headline. Review the model budget, resume the hourly cycle, then convene. Follow the transcript and select each participant to read their rationale. Pause the cycle when finished. |
| Monitor a research lead | **Watchlist** shows leadership reviews and scores. **Living Research Room** shows the case, evidence and assigned desks. |
| Analyse a market | **Trading Desk → Global markets**. Choose an instrument or enter a symbol, then select a range. **Ask G-Dragon for a market verdict** attaches observed chart data. Review the draft and press **Send**. **Prepare handoff** opens a specialist draft for review. |
| Review system improvements | **JARVIS** shows proposals drawn from local monitoring. Open an issue to review its source and priority before approving work. |

Market coverage and timestamps depend on the provider and exchange. Paper-order permissions and supported instruments are separate from chart coverage. The local worker and hourly scheduler require the application to be running.

## 4. If something goes wrong

| Symptom | What to check |
| --- | --- |
| A launcher window closes, or Node is missing | Extract the complete archive, confirm both version commands in step 1 work, and start the batch file from an open console to see its message. |
| Port 3020 is busy or the previous interface appears | Stop the earlier ONE DESK console, start the launcher from the new folder, and reload the local URL. |
| Hermes commands fail before the gateway starts | Repair or reinstall Hermes using the official guide. If the CLI specifically reports a missing dependency environment and instructs you to run `hermes pm repair`, complete that repair and rerun the version and health checks. |
| Bandit Bubu works but G-Dragon cannot send | Bandit Bubu is local. Complete the gateway and model verification in section 2. |
| A quote is unavailable or looks old | Check the selected symbol, source and observation time. Try another supported symbol or the TradingView chart. |

[Read the full release notes, verification history and known limitations](GD05_RELEASE.md).
