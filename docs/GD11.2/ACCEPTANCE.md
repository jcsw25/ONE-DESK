# GD11.2 trial results

The three Living World features ran against ONE DESK on Windows with a local Ollama model and public sources. The host and guest checks used separate Edge profiles. The full Windows suite recorded **1,232 passes, four failures and one platform-specific skip** out of 1,237. GD11.1 recorded the same four failures and skip. [Regression evidence](evidence/regression.json)

## What was exercised

| Acceptance item | Observed result |
| --- | --- |
| A · Autonomous conversation | An existing assignment asked what a Coinbase BTC/USD observation could establish. Rachel chose Alpha, identified the missing time series and initiated a discussion. The case recorded a follow-up assigned to Alpha. On a separate Apple assignment, Rachel chose Ethan. The browser displayed the approach, overhead speech and conversation menu. [Conversation screenshot](../../../screenshots/GD11.2/01-colleague-conversation.png) |
| B · Observe and join | The host read the existing thread without an additional model request, joined the same case and addressed a participant. The follow-up was admitted once and the addressed seat replied. The original messages remained in the thread. |
| C · Shared table | From a physical café table in a fresh installation, the host selected Bobby, G-Dragon and JARVIS. All three reached their assigned chairs. Their independent SEC filing assessments, shared AAPL chart, challenge, revision and final report appeared. Minimize and resume restored the joined workspace. G-Dragon answered an addressed message, and the host assigned JARVIS a recorded follow-up. The Research Room displayed its case register. [Table](../../../screenshots/GD11.2/02-shared-research-table.png) · [Seating](../../../screenshots/GD11.2/04-cafe-arrival.png) |
| D · Meeting referral | The reports reached the existing Hourly Meeting Room register with case and run IDs, sources, findings and disagreements. Repeated submission reused the referral. A controlled test checked the native convening handoff and duplicate meeting ID. A new paid debate was outside this trial. |
| E · Proactive approach | At the end of the café investigation G-Dragon walked toward the host with the recorded report. The menu offered review, discussion and reminders. Reviewing opened stored findings. Discussing attached the finding to the existing private channel. [Approach screenshot](../../../screenshots/GD11.2/03-agent-report.png) |
| F · Notification persistence | A controlled test deferred a notice, reopened its SQLite store and advanced a test clock. Reconnect, next visit, do-not-disturb, private activity, cooldown and suppression before the due time were exercised without waiting an actual hour. |
| G · Connected workflow | The BTC case progressed from Rachel’s autonomous specialist selection through consultation, table reservation, five native report contributions, an addressed follow-up, a genuine board referral and explicit validation into institutional memory. The choice of colleague was made by the model. Arrival and seating were computed by the world pathfinder. The three-seat café investigation separately verified the physical presentation and report delivery. [Runtime evidence](evidence/live-research.json) |
| H · Privacy and governance | An unauthenticated request was refused. Tests exercised eligibility, case limits, Owner grants and revocation for Hale, independent Officer credentials and referral authorization. The guest visitor service exposes the visit and shared human activity. Research and execution permissions continue through the host services. No live brokerage order or paper fill was requested during these research trials. |
| I · Regression and performance | 20 host research-browser checks, 25 café browser checks and 31 host/guest gameplay checks passed. These included desktop and 390-pixel mobile layouts, JARVIS’s real on-device chat response, guest character selection, movement, two-way messages and bubbles, wave, high five, reconnect and revocation. The release launcher started the dashboard, 33 world colleagues and a ready Officer Hale service. [Browser results](evidence/browser-and-visit.json) · [Windows startup](evidence/windows-start.json) |

## Resource measurements

- The end-to-end BTC case used **8 local model turns and 12,432 reported tokens**. The final three-seat café case used **7 local turns and 17,800 reported tokens**. Those seven included G-Dragon’s reply after the written report. Both used `qwen2.5:7b`.
- Across the disposable research trials, the ledger recorded **40 admissions and at least 95,681 reported tokens**. An early run stopped on an incomplete model response. Its incomplete work could not be fully metered. The successful repeat linked every report contribution to a returned receipt. These figures cover the research trials. The multiplayer regression also exercised one separate local JARVIS chat with `llama3.2:3b`. No paid Hermes calls were made.
- In the final café run, 25 host activity requests had a **29.7 ms median and 43.4 ms 95th percentile**. The sampled renderer reported approximately **60 fps** on this test PC. Polling left the case turn count unchanged. These are single-machine loopback observations.
- Public-source tests used a Coinbase Exchange spot response and SEC filing metadata. The interactive charts used returned historical candles with timestamps. A single trade does not prove a trend. SEC filing metadata alone does not establish a company’s research expenditure.

## Reproduction and unresolved coverage

Run `node ../scripts/verify-release.js` from `ONE_DESK/application/ONE_DESK_MAIN/nexus` to check the shipped source. On the test installation, all **1,080** application checkpoint hashes matched. For the isolated automated tests use Node 24 on a fresh installation, initialize its source checkpoint with `node ../scripts/bootstrap-evolution-git.js`, and run `node --test --test-concurrency=1 "tests/*.test.js"`. The eight new tests live in `tests/research-tables-gd112.test.js`. They use controlled clocks, model doubles and local storage. The live evidence above comes from separate runtime trials.

| Inherited check | Reason it still fails or skips |
| --- | --- |
| `liveDesktopReadiness.test.js` | Expects the legacy `START_LUNA_DESK_DEMO.bat` launcher. The current GD11.2 Windows launcher passed its own startup trial. |
| `researchHandoffsViewer.v14.test.js` | Requires the absent historical fixture `LD-R4-20261117.json`. |
| `step5ServerPatch.v14.test.js` | Requires the absent historical module `patchStep5Readiness`. |
| `step6bInstaller.v14.test.js` | Requires the absent historical installer `install-step6b.js`. |
| GD02 constrained Linux container boundary | The check skips on this Windows host. |

Browser tests used one Windows PC and a phone-sized browser viewport. A separate physical phone, another router and a new public internet tunnel were not exercised for GD11.2. The parent release has a recorded public-invitation trial. A dedicated live paid board meeting, every model, every ticker, every notice category from a live external incident, and long-term unattended operation were not exercised for this release. Public feeds and model availability determine what evidence a future run can retrieve.

[Windows quick start](../../../START_HERE_GD11_2.md) · [Changes and visual comparison](RELEASE_NOTES.md) · [Source, exact commit and per-file hashes](../../../GD11.2_MANIFEST.json)
