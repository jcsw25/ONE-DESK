# From GD06-02 to GD14

GD06-02 was the previous public GitHub release. GD14 collects the intervening Windows builds into one release candidate.

| Version | What changed and what you can do |
| --- | --- |
| GD07 | Select a market tile to open its chart, talk to G-Dragon and track board paper orders alongside manual orders. Research cases gained assignments, evidence review and Owner decisions. |
| GD7.1 | Commission one paper fill on G-Dragon’s closing vote. The meeting displays the linked order, entry, size, stop, target, time limit and result. A fill requires an eligible instrument, fresh quote and valid terms. |
| GD08 | The desk adopted a common neon cockpit layout. Meeting and paper-order forms remember an expiring Owner unlock and identify the specific invalid order field before a debate starts. |
| GD09 | Rachel ranks three illustrated research topics hourly. An authorised topic can move through the board to a tracked paper position. Officer Hale has a dedicated dashboard, private chat, heartbeat and audit checks. |
| GD09.1 | The Trading Terminal lets you search the provider’s eligible contracts for manual paper orders. Other instruments can open in TradingView. Its chart catalogue is broader than the local paper ledger’s coverage. |
| GD10 | Commission a research case, assign models to its lead and reviewer, follow rebuttal and synthesis, then review the evidence for institutional memory. Model connection checks and operating guides help diagnose unavailable services. |
| GD11 | Explore a walkable town with ONE DESK HQ, gardens, Candy’s flower statue and places to meet agents. The town and dashboard share the research and formal meeting records. |
| GD11.1 | The redesigned office gives Bobby and G-Dragon their own spaces. Talk to agents in the world, read character speech bubbles and chat history, form a party, gather at the boardroom or use the ideas board. A guest can choose a character and visit. |
| GD11.2 | Watch or join conversations agents initiate, assemble colleagues at a shared research table, and carry evidence, tasks and findings into a board referral. Agents can approach you with a report to review, discuss or defer. |
| GD12 | Party members can answer from their town context, travel to named destinations and take seats. The host can explicitly share party history with a guest and let them address participating agents. |
| GD13 | Customise characters and see their appearance as they walk and sit. The formal meeting dashboard opens when the first confirmed participant sits. Agent menus and Research activity make existing conversations and tables easier to find. |
| GD13.1 | Type a company, ticker or market into the research question. The board can complete its analysis and flag missing paper coverage in the office. Friend links check the public visit before copying and reserve the guest place on Join. Drag the chat divider over the map or read the full-height meeting transcript. |
| GD14 RC | Inspect each of 28 eligible agents’ own rooms, sight lines and nearby objects. Ask an agent to follow, use a doorway, reserve a seat or invite a colleague. The recipient answers in a separate model turn. The Owner can cap turns, pause actions and opt into scheduled discussions. |

## What was verified in GD14

G-Dragon invited Chloe to the café. Chloe accepted in her own Hermes turn, and the town recorded her arrival. The live test budget ended there. Automated tests covered discussion after arrival.

The full regression run recorded **1,278 passes, one skip and one failure**. The installer rollback check refused to run while an existing desk was open. All five installer tests passed separately. Hermes accepted image uploads, but the model reported receiving text in both live trials. Visual recognition, continuous follow after reconnect and internet multiplayer from a second device remain open checks on this build.

[Windows quick start](START_HERE_GD14.md) · [Hermes setup](docs/GD11/HERMES.md) · [Full verification and known limits](GD14_REPORT.md)
