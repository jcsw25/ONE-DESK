# GD11.1 trial verification

Verified on Windows on 5 December 2026. Gameplay screenshots are included in the archive under `screenshots/GD11.1`.

## What ran

| Area | Observed result |
| --- | --- |
| Windows startup | **OPEN_ONE_DESK_GD11_1.bat** started the dashboard, all 33 world colleagues, a fresh Git checkpoint and a connected Officer Hale station on isolated test ports. All 1,071 hashes in the application checkpoint matched. |
| Human multiplayer | 31 desktop and mobile browser checks passed across two independent browser profiles. The host invited the guest, each selected a character, both moved into HQ, messages crossed in both directions and appeared in character balloons, then the two exchanged a wave and a high five. Reload restored the guest’s session. Ending the visit revoked access. |
| Internet invitations | A real temporary public address served the guest game. A host and guest shared positions, exchanged both messages and ended the visit through the official Cloudflare service. Two separate Edge browser profiles also completed the visit via the public HTTPS address, including the guest character creator, two-way movement and messages, a return high five, reconnect, mobile layout and revocation. |
| Agent chat and parties | Clicking Bobby or G-Dragon selected that colleague in the scene. Two companions created a persistent Messenger group. JARVIS produced a verified reply with the installed `llama3.2:3b` model, in the lower conversation and a balloon above his character. |
| Headquarters board | Resumed a genuine previously blocked research meeting on this build using `qwen2.5:7b`. Eight members travelled to individual chairs and produced ten contributions, including two rebuttals. The world and committee reported the same meeting ID, count and closing direction. The in-world browser showed the board in progress with eight seated members. This was a research-only run. |
| Ideas Studio | Rachel used a real on-device model with a one-call allowance. She posted “Smart Lighting for Enhanced Wellbeing” with a receipt. The budget was consumed once. The board also has tests for declined and failed suggestions. |
| Cumulative regressions | **1,224 passed, 4 failed, 1 skipped**, out of 1,229. All **21 focused world tests passed**. The same four historical tests failed in the supplied GD11 parent. |

[Browser and public invite evidence](evidence/multiplayer-and-browser.json) · [Board and wishlist evidence](evidence/board-and-wishlist.json) · [Regression evidence](evidence/regression.json) · [Windows launcher evidence](evidence/windows-start.json)

## Limits and unverified cases

- This release hosts **one human guest at a time**. Companion agents are separate. Visits and Friends chat are held in memory and end when the host stops sharing or the eight-hour window expires. The institutional agent conversations and world records use the application’s existing persistent stores.
- Public internet and LAN checks used independent browser sessions on one Windows PC. The public test travelled through Cloudflare over the internet. A friend’s physical phone, router, firewall or carrier may behave differently. The mobile screenshot is a 390-pixel browser viewport. Quick Tunnels are a temporary service and require working connectivity. [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)
- No new paid Hermes requests were made for GD11.1. The private and group chat routes were exercised, and genuine local JARVIS, wishlist and committee outputs were verified. A fresh paid Hermes reply from every individual and a new paid hosted meeting remain unverified for this release. One simultaneous JARVIS browser check did not receive a verified response while the on-device board was running. The subsequent independent JARVIS test passed.
- In the inherited regression suite, `liveDesktopReadiness.test.js` requires a retired demo launcher, `researchHandoffsViewer.v14.test.js` requires a missing historical evidence fixture, and `step5ServerPatch.v14.test.js` and `step6bInstaller.v14.test.js` require absent original installer scripts. The suite skipped its constrained Linux-container test on Windows.
- The tests used disposable records and research-only mode. They did not place an order, access an existing installation’s credentials or migrate a personal database. Hosted provider entitlements and every venue available to the Trading Terminal were outside this GD11.1 trial.

[Start the game](../../../START_HERE_GD11_1.md) · [Release notes](RELEASE_NOTES.md) · [Full list of changed files](../../../GD11.1_MANIFEST.json)
