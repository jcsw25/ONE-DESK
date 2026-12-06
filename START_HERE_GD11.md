# Start ONE DESK GD11 on Windows

1. Right-click the downloaded ZIP, choose **Extract All**, and use a new folder such as `C:\OneDeskGD11`. Keep any older installation in its own folder. The ZIP includes the application and its locked JavaScript dependencies.
2. Install Node.js 24 with npm if it is missing. The tested version was 24.14.1. Git for Windows enables development checkpoints and worktrees. [Node.js downloads](https://nodejs.org/en/download) · [Git for Windows](https://gitforwindows.org/)
3. Close your previous ONE DESK server before starting this copy. Double-click **OPEN_ONE_DESK_GD11.bat** in the extracted folder and leave the ONE DESK window open. A browser opens the dashboard. You can also open [ONE DESK on this computer](http://127.0.0.1:3020/one-desk.html).
4. Choose **Open World** under **Command Center**, create your character, then choose **Start exploring**. Walk using the arrows or WASD. Press **E** beside a door or landmark. **Travel → Candy’s Garden** takes you to the statue. **Controls** and **Settings** are always available.
5. To join a board discussion, choose **Travel → ONE DESK Headquarters**, enter the building, then choose **Activities → Enter the Hourly Meeting Room**. The conference table and the dashboard open the same meeting. **Research only** keeps the meeting separate from paper trading.

## Connect your agents

Start the Hermes desktop app and sign in to a working model provider. The ONE DESK launcher looks for the installed local Hermes CLI and its gateway. Open **Agent Messenger** and check the connection indicator. Select a colleague and send one short question to verify a real reply. A successful discovery check confirms the connection only. If a request fails, inspect the status in Hermes and the provider account. [Connect Hermes to GD11](ONE_DESK/docs/GD11/HERMES.md)

For on-device research, start Ollama, install a chat model and open **Model Management** in ONE DESK. This trial was exercised with `qwen2.5:7b` and `llama3.2:3b`. When Hermes stops an eight-member research meeting before its first published reply, the **live transcript** offers **Find installed models → Continue on this PC**. This keeps the same meeting ID and records which model supplied each reply. If the CEO’s rationale duplicates another member’s, you can request one independently written closing rationale. [Ollama downloads](https://ollama.com/download)

## Private controls and existing installations

The installation generates its own Owner and Officer credentials. For the meeting token, open `ONE_DESK\application\ONE_DESK_MAIN\nexus\.owner\governance\credentials.json` locally and use the `ownerToken` value. In **Meeting execution mode**, choose **Remember Owner access**. For Officer Hale, double-click **OPEN_HALE_TOKEN.bat** and connect in **Hale**. Keep these credentials private. The World journal asks for the Owner credential while that page is open.

For an existing installation with saved research or paper positions, use the backup, transfer and rollback steps before switching. [Deployment and backup](ONE_DESK/docs/GD11/OPERATIONS.md)

[Open World guide](ONE_DESK/docs/GD11/GUIDE.md) · [What changed](ONE_DESK/docs/GD11/CHANGELOG.md) · [Tests and remaining limits](ONE_DESK/docs/GD11/ACCEPTANCE.md)
