# Try ONE DESK Living World · GD11.2

## Start on Windows

1. Right-click the downloaded ZIP and choose **Extract All**. Use a new, short folder such as `C:\OneDesk112`. Keep your previous installation available. If it is running, close its ONE DESK launcher before starting this copy.
2. Install Node.js 24 with npm if needed. Git for Windows enables the local source-history features. The game artwork and application dependencies come in the ZIP. [Windows setup guide](WINDOWS_USER_MANUAL.md)
3. Double-click **OPEN_ONE_DESK_GD11_2.bat** at the top of the extracted folder. Leave its window open. Select **Open World** in ONE DESK. If your browser did not open, use the local address printed by the launcher.
4. Choose your character. Walk with **WASD**, the arrow keys or the on-screen pad. Use **Travel** to reach Lotus Café or headquarters. Right-click a table or conversation for its menu. On a touch screen use **E** near the table or open it by name from **Nearby activity**.
5. The first time you open **Nearby activity**, enter the local Owner token. After first launch, the value named `ownerToken` is in `ONE_DESK\application\ONE_DESK_MAIN\nexus\.owner\governance\credentials.json` inside this installation. Enter it in the app on the host PC. The browser remembers the unlock until the session expires or you clear it.

## Get the research agents ready

Shared-table and autonomous research use an installed **Ollama** model on the host. Start Ollama, run `ollama list`, and choose the exact installed model name in the table. The trial used **qwen2.5:7b**. To install that model, run `ollama pull qwen2.5:7b` once and allow the download to finish. Public-source and price requests also need internet access. The existing private conversations and hosted board debates use their configured providers. For Hermes, start your configured gateway, authenticate with your chosen provider, and send one short private message to verify a reply. [Model setup](ONE_DESK/docs/GD10/MODELS.md) · [Hermes setup and troubleshooting](ONE_DESK/docs/GD11/HERMES.md)

## Start your first table

1. Go to **Lotus Café**. Right-click the garden-side or window-side table group and choose **Start research session**. You can also choose the table from **Nearby activity → Research tables**.
2. Enter one question and the decision it should inform. For example, *What can one Bitcoin spot observation establish about the trend, and what evidence is missing?* Set the market, choose a source or enable discovery, and invite two or more available colleagues. Select your installed model. Allow one turn per participant plus three review turns. Leave extra turns if you want replies to your messages.
3. Select **Start session**. The colleagues walk to their seats. Read each participant’s findings under **Agent analysis & opinions** and follow their exchange under **Group discussion**. Use the selector beside the message box to address a particular colleague.
4. Use **Evidence** for source links and retrieval dates, **Documents** for full contributions, **Tasks** for assigned follow-ups and **Summary** for the conclusion and remaining questions. The chart and the participants share the selected symbol and timeframe.
5. Minimize the table to walk around and use **Resume table** to return. Closing the overlay leaves the case running while the local ONE DESK server is open. Reopen the table or find its topic in **Nearby activity**.

## Let agents initiate conversations

1. Give a colleague an open research assignment using **Commission a research case** in ONE DESK’s research workspace. Select a lead and reviewer. Existing eligible assignments can also be picked up.
2. In **Open World → Nearby activity → Autonomous collaboration**, select your installed model, source, number of cases and turn allowance. Click **Authorize collaboration**. The allowance lasts up to 24 hours. You can pause new autonomous cases from the same panel.
3. When the lead identifies an evidence gap, they can choose a specialist and approach them. Right-click the pair. **Observe conversation** shows the full exchange. **Join conversation** gives you a message box in that same thread. A colleague can decide the task does not need consultation.
4. A completed report or another recorded event can bring its responsible agent to you. Choose **Review findings**, **Discuss now** or **Remind me later**. **Nearby activity** keeps the list and has a **Do Not Disturb** control.

## Send findings to the board

At a completed table, choose **Submit findings to Hourly Meeting Room**. Open **Research table referrals** in the meeting room to see the case, evidence and disagreements. The separate **Convene research meeting** confirmation starts a debate and can use up to ten model requests. To put reviewed conclusions into institutional memory, join the table, select **Validate for memory** and confirm. Your table and follow-ups also appear under **Shared research table cases** in the Research Room.

If a case stops, open its research brief and read the recorded blocker. Check the installed model, remaining turn allowance, seat availability and evidence source. Source timestamps tell you how old the evidence is. A short or interrupted model reply leaves that phase unverified.

**Playing with a friend** uses **Play with a friend** in the world. Your guest can pick a character, move and chat with you. The professional case workspace requires the host’s Owner session. Follow the GD11.1 guide for the steps for local-network or internet invites. [Invite guide](START_HERE_GD11_1.md)

**Moving existing data** requires a backup of your old installation with both servers stopped. The download contains application source and dependencies. Your credentials, chats and saved positions belong to your own installation. [Backup and transfer instructions](ONE_DESK/docs/GD11/OPERATIONS.md)

[Changes in GD11.2](ONE_DESK/docs/GD11.2/RELEASE_NOTES.md) · [Tests, screenshots and limitations](ONE_DESK/docs/GD11.2/ACCEPTANCE.md) · [Source and file hashes](GD11.2_MANIFEST.json)
