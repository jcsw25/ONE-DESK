# Connect Hermes to GD11 on Windows

1. Install Hermes Agent for Windows. Open a fresh PowerShell window and run `hermes --version`. If Windows finds several installations, `Get-Command hermes -All` shows their locations. [Official Windows installation guide](https://hermes-agent.nousresearch.com/docs/getting-started/installation)
2. Open the Hermes setup wizard with `hermes setup`. Choose your model provider and complete sign-in there. Run `hermes doctor` to check the installation. [Hermes quickstart](https://hermes-agent.nousresearch.com/docs/getting-started/quickstart)
3. Run `hermes gateway status`. If the gateway is stopped, start it with `hermes gateway run` and leave that window open. ONE DESK uses the local gateway attach interface. [Hermes command reference](https://hermes-agent.nousresearch.com/docs/reference/cli-commands)
4. Extract the entire GD11 ZIP. Start **OPEN_ONE_DESK_GD11.bat** from its top folder. In the dashboard, open **Agent Messenger → G-Dragon** and check the connection status.
5. Send a short question when you are ready to use your provider. A completed, attributed reply verifies the connection through the model. A discovery or ready badge only confirms that ONE DESK can find the gateway.

## If Messenger cannot connect

Close the ONE DESK console, leave Hermes running, and open **ONE_DESK → application → ONE_DESK_MAIN → CONFIGURE_HERMES_GATEWAY.bat** in the extracted folder. Select the trusted local executable from step 1. Confirm the selection and reopen **OPEN_ONE_DESK_GD11.bat**. Keep the gateway ticket and credentials on your computer.

## If a meeting stops on its first speaker

Open the meeting’s live transcript and read the recorded provider error. Check your Hermes provider sign-in, model availability and gateway console. In the GD11 verification, Hermes accepted Bobby’s turn and returned a failure before publishing an answer. The gateway supplied no further cause.

For an eligible eight-member, research-only debate with zero published contributions, you can keep the meeting record and continue on your computer. Start Ollama with an installed chat model, then choose **Find installed models → Continue on this PC** in the live transcript. Choose a model and confirm Owner access. The transcript records the provider for each contribution, preserves the original failure and links to the same meeting seen in Open World. [Meeting instructions and controls](GUIDE.md)
