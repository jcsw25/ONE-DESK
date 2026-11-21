# Luna Desk v6.3 — Hourly Meeting Room, Owner Transcript and CEO-Directed Paper Trading

## Release scope

**Complete cumulative Windows application**, retaining v6.2 Research Pipeline, Messenger, Hermes gateway auto-connect, primary-source retrieval, committee governance, and prospective paper desk. User/runtime/private data is NOT included in this ZIP.

## What changed

1. **Hourly Meeting** is again prominent in the left navigation of Mission Control, Messenger, Research Pipeline, and Trading Desk. Primary entrypoint: `/hourly-meeting-room.html`. Older `/investment-committee-v60.html` is retained for bookmarks; historical `/hourly-meetings-v59.html` is still available.
2. **The actual boardroom remains**: eight visual seats around the table, attendee portraits and statuses, observed active-speaker lighting, and source-backed agenda/question/horizon in the middle of the table. For a 28-agent full-council session, the complete roster remains visible in attendance and the table pages through eight seats at a time.
3. **Continuous Owner-visible transcript:** real Hermes message deltas, where the gateway provides them, are displayed as *provisional*. Verified completed model output replaces draft text after a genuine completion receipt. Speaker, meeting phase, exact visible contribution, timestamp, ballot status and completion failure are recorded in order. No synthetic dialogue or private hidden chain-of-thought is revealed.
4. **Permanent saved meeting archive:** every turn is stored in the existing checksummed per-meeting record, surviving server restart. Owner can reopen prior meetings and export full visible transcripts as Markdown, TXT and JSON. Evidence references, votes, decision, CIO/CEO syntheses and provenance are included.
5. **Trading Desk now shows live paper execution handoff**, at `/trading-desk-v63.html` (legacy `/paper-desk-v62.html` preserved). The three steps are separately visible: Dimon post-meeting position instruction; Meridian strategy challenge; Circuit execution-risk approval or block. The Owner can inspect complete visible agent replies and any failure.
6. **Explicit CEO paper parameters:** Dimon must provide exact hypothetical notional USD, borrowed leverage %, stop-loss %, take-profit % and maximum holding hours in a *separate real Hermes response* after the board decision. Neither trading agent may change these parameters. The deterministic risk engine checks them again before a fictional fill.
7. **No borrowed leverage**: 0% additional borrowed capital (1x gross) is still the only accepted value. If Dimon requests 25% borrowed leverage, excessive size, unavailable quote, or unsupported stop, the paper order is BLOCKED. There is no silent down-sizing or fake fill.
8. **Fictional paper P&L**: existing 30-second sampled public quotes, source timestamps, SL/TP/expiry checks and locally persisted simulated results remain. Crypto feed uses Coinbase; NVDA/SPY require a separately configured fresh equity quote provider. A board SHORT in NVDA does NOT mean an NVDA paper position will open without that provider.
9. **Paid model call change**: up to three Hermes completions per paper candidate after the committee — one extra CEO sizing instruction plus Meridian and Circuit. Separate Owner paper-desk authorisation is required; no requests are sent when paper trading is paused or a required quote fails preflight.
10. **Migration**: existing v6.2 user meeting records are NOT copied into the new ZIP, by design. Preserve old installation and local data; Run `MIGRATE_PREVIOUS_MEETINGS.bat` after extracting the new release to import verified meeting records from a sibling v6.2 installation, or drag the old `LunaDesk_MAIN` folder onto that batch file. Existing target records are never overwritten; settings/keys/paper orders/chats are not moved. A fresh v6.3 folder without migrated records starts with an empty archive.

## Decision and record boundaries

- Source lead → specialist proposal → Sophia screening → Rachel research approval → Alex dossier → 8-person or explicitly authorised full council → independent openings and recorded debate → Rachel CIO synthesis → Dimon final LONG/SHORT research call.
- **Only then**, if paper desk armed and a fresh approved quote is available: Dimon supplies fictional position amount/leverage/TP/SL/horizon → Meridian challenges/reproduces CEO terms → Circuit approves/blocks → deterministic risk budget and re-quote → simulated position. No real broker interfaces.
- Missing votes may still make a meeting *needs-review*, so a visually completed roster alone does not guarantee a valid final decision. This release does not fabricate or automatically repair invalid ballots.
- Subjective confidence is not calibrated probability. A paper short/long is not a proven profitable trade.

## Verification and open gates

- v6.3 four focused meeting/trading regression files: **36/36 passed**.
- Whole historical automated suite: **670/679 passed**, with nine remaining historical failures. None was silently re-labelled as passed.
- Windows/Hermes/live quote acceptance remains **PENDING**. A read-only local script is available: `RUN_WINDOWS_V63_ACCEPTANCE.bat`.
- No historical chats, local evidence, account credentials, model tickets, runtime conversation files or personal trading balances are packaged.
