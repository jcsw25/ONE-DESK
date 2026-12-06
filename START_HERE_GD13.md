# Start ONE DESK GD13

## Open the corrected build

1. In Windows Explorer, right-click the downloaded ZIP and choose **Extract All**. Use a fresh folder such as `C:\ONE-DESK\GD13`. Keep your previous installation and its data.
2. Close the previous ONE DESK server window. Double-click **OPEN_ONE_DESK_GD13.bat** in the new folder. Leave its window open. The default address is `http://127.0.0.1:3020/one-desk.html#world`.
3. The launcher needs Node.js 22.13 or later with npm. Git for Windows enables release checkpoints. The Windows x64 Internet invite helper and the application's locked Node packages are included.
4. Choose your character and enter town. If ONE DESK was already open, use the browser tab opened by this launcher. The Living World header includes **Research activity**.

## See a conversation start

1. Click **Research activity**, then unlock with the local Owner token if prompted. For a fresh installation the token is generated at first launch. Find the `ownerToken` field in `ONE_DESK\application\ONE_DESK_MAIN\nexus\.owner\governance\credentials.json`. Enter it in the local app. Officer Hale uses a separate key.
2. Select **Enable agent-led research**. Choose an evidence source and an installed Ollama model. Leave **Let Rachel propose a source-backed topic when the assignment list is empty** checked. Start with **1 case** and the suggested **12 local turns**. Select **Authorize collaboration**.
3. Leave the server running. At **Research activity → Conversations & tables**, select the case as soon as it appears. **Observe conversation** follows a recorded exchange. **Join conversation** adds you to that same case. The source, the model's choice of colleague and its decision to hold a table determine what happens next. A new town starts with the research allowance off.
4. To start immediately with a particular colleague, right-click their character or open **⋯** beside their name in **Colleagues**. Choose **Start research with [name]**. You can also open **Research activity → Start a research table**, set a question and evidence source, and select colleagues.
5. A colleague with a finding can walk over and offer **Review findings**, **Discuss now** or **Remind me later**. **Research activity → Agent notifications** holds the finding if you miss the approach. A private chat, a board meeting, or Do Not Disturb can defer an approach. Right-clicking an idle colleague opens the actions available at that moment.
6. If no case arrives, reopen **Research activity**. Check the allowance, available local model, source and any recorded error. A grant covers the chosen cases for up to 24 hours. Choose **Manage agent-led research** to renew or pause it. If a model is missing, start Ollama and install a local model such as `qwen2.5:7b` (`ollama pull qwen2.5:7b`), then reopen the model selector.

## Use the boardroom, Party and private chat

- In Headquarters, call a research meeting from the meeting room. The integrated board opens when the first participant reaches a seat. Use **Return to HQ** to walk around and **Live meeting** to reopen the current or most recent session. The transcript, seating, votes and conclusion come from the same meeting. On a wide screen the live boardroom is at the upper right.
- A research-only meeting can use a configured Hermes gateway or its on-device recovery where offered. For an eligible local meeting with one rejected CEO rationale, the conclusion explains the reason and offers **Request an independent CEO closing remark**. The requested revision is one additional local turn. Both replies remain in the transcript.
- For a colleague's private conversation, click their name and type in the bottom chat. For a shared Party, add colleagues with **+**, open **Party**, and choose the reply source. **On this PC** lets you direct a request to the selected colleague using an installed local model. Example: ask G-Dragon to sit at Ideas Studio seat 1 and watch for the arrival. JARVIS uses his own private local conversation. Hale has a separate, authenticated station.
- **Invite a friend** offers Internet and same-network visits. Wait until the app verifies the Internet address before sharing the single-use link. After your friend joins, admit them to the shared Party separately. In that Party, a plain message goes to the people present. Address a colleague by name and a comma to request a Hermes reply. The Owner can revoke access or end the visit. A same-network link works for devices on that network.
- For Hermes on Windows, start your configured local Hermes service and use the GD13 launcher. It enables local discovery. Check Agent Messenger, then send a private message to verify an actual reply. **WINDOWS_USER_MANUAL.md** covers Hermes setup and diagnostics. Automatic research tables use the selected on-device Ollama model.
- The Trading Terminal and paper accounts retain their existing controls. A research verdict, a proposed coverage ticket and a recorded paper order are distinct records. The Execution panel displays paper orders linked to the meeting.

## What was tested

Read **GD13_VERIFICATION.md** for results and remaining limits. **GD13_FILES_CHANGED.txt** lists every package difference from the upload. **GD13_TRIAL_MANIFEST.json** records the Git revisions and file hashes. Screenshots and the walking recording are under **screenshots/GD13-verified**. The GD12 and GD13 implementation reports shipped in the incoming archive are preserved as historical records. The ZIP contains a fresh application. Existing local messages, accounts, credentials and journals stay in their original installation.
