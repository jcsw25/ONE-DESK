# Play ONE DESK Living World · GD11.1

## Start the town on your Windows PC

1. Right-click the ZIP and choose **Extract All**. Use a fresh folder with a short path, such as `C:\OneDesk11-1`.
2. Install **Node.js 24 with npm** if needed. Git for Windows enables the local development-history features. The game artwork and locked application dependencies are included. [Node.js for Windows](https://nodejs.org/en/download) · [Git for Windows](https://gitforwindows.org/)
3. Close the previous ONE DESK server before launching this copy. Double-click **OPEN_ONE_DESK_GD11_1.bat** in the extracted folder and leave the launcher running. Open **Open World** in the sidebar if you are on the dashboard. The default address is [Living World on your PC](http://127.0.0.1:3020/one-desk.html#world).
4. Choose your character and select **Start exploring**. Walk with **WASD** or the arrow keys, click the ground to walk there, and press **E** at a door or landmark. Use **Travel** to find headquarters, Candy’s Garden or the other buildings.

## Invite a friend over the internet

1. In **Open World**, select **Play with a friend**. Enter the name your friend should see.
2. Choose **Internet · friend anywhere**. If asked, unlock sharing with the **local Owner token** for the running installation. You can find `ownerToken` in `ONE_DESK\application\ONE_DESK_MAIN\nexus\.owner\governance\credentials.json` after first launch. Only the host enters this locally.
3. Select **Create invite link**. On the first internet visit, the app downloads the official Cloudflare Windows helper, checks its published fingerprint and opens a temporary HTTPS address. It tests that the address reaches your game before offering **Copy invite link**. This can take several minutes. [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)
4. Copy the **whole link** and send it directly to your friend. She opens it in a browser, enters her name, picks her hair, clothing and accessories, and selects **Join town**. She only needs her browser. The invitation admits one guest within 20 minutes. Keep ONE DESK and your PC awake.
5. Select **Friends** beneath the game to message each other. Messages appear above the speaker when you are together and in the chat history. Use **Meet friend** or **Meet host** to catch up, **Wave** or **High five** to interact, and **Travel** or the doors to change rooms. Each player moves independently. On a phone, use the touch joystick.
6. Reopen the multiplayer button to **End visit for everyone** or disconnect the guest and issue a fresh invitation. The same guest can reload her browser during the visit. A visit lasts up to eight hours. Friends chat belongs to the current visit. The host’s institutional chat, research, paper accounts and Owner controls stay on the host PC.

**On the same network:** choose **Same Wi-Fi or private network** and select your Wi-Fi or Ethernet address. Use the generated link. An address starting with `127.0.0.1` always points to the device opening it. If Windows asks, allow the guest service on your shared private network. A guest Wi-Fi network may isolate devices.

**If she cannot join:** check that the host is still running ONE DESK, that she opened the full invite, and that she is using the correct mode for her network. For a used or expired invite, select **Renew invitation** or **Disconnect guest and issue new link**. An internet invite needs internet access to GitHub and Cloudflare on the host. Networks that block tunnels may need the shared-network option. Send only the visit link.

## Talk to agents and call a meeting

- Click a colleague in the world or select their name in the left **Colleagues** panel. Write in **Private** below the map. Direct and party replies use the existing ONE DESK conversation services. Use **Meet colleague** to visit the speaker. Above-head balloons show who is speaking, and the bottom panel keeps the full conversation.
- Use **+** next to colleagues to add companions to your party. Select **Party chat** to speak with the eligible members together. **Following** lets companions walk with you. JARVIS uses the on-device chat model selected in his conversation. Officer Hale’s monitoring and private chat use his own station and credential. Bandit Bubu remains in Agent Messenger.
- At **ONE DESK Headquarters**, press **E** at the front door. Bobby the cat and G-Dragon have separate offices along the upper side of the open office. Select **Boardroom**, enter a topic and choose **Convene one research meeting**. The board uses the same record as the dashboard. Watch members walk to their chairs and follow **Board floor** for provisional speech, published remarks and rebuttals. A hosted debate can use up to ten model requests.
- Open **Ideas studio** at HQ to read the agents’ wishlist. Each posted card shows its author, model and receipt. **Ask for one public suggestion** requests one Hermes response. A colleague can pass. For on-device recurring suggestions, use the **World journal**, choose the wishlist activity, contributor, installed model, interval and call limit.

## Connect Hermes and keep your existing data

Start your configured Hermes desktop app and sign in to your model provider before launching ONE DESK. In a private conversation, send a short question. A completed response confirms that the chosen model can reply. If a turn fails, check its delivery message and the model provider in Hermes. The two human players can still visit and chat with each other. [Hermes setup and troubleshooting](ONE_DESK/docs/GD11/HERMES.md)

Before transferring saved worlds, chat histories or paper positions, close both installations and back up the old application data. Keep the older installation available while you trial GD11.1. [Backup and transfer instructions](ONE_DESK/docs/GD11/OPERATIONS.md)

[Changes in GD11.1](ONE_DESK/docs/GD11.1/RELEASE_NOTES.md) · [Test results and limits](ONE_DESK/docs/GD11.1/ACCEPTANCE.md) · [File-by-file release manifest](GD11.1_MANIFEST.json)
