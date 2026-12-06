# ONE DESK GD07 | Windows Owner manual

## Start here

Extract the entire ZIP to a new folder. Open OPEN_ONE_DESK_GD07.bat and leave the server window open. The browser opens ONE DESK. Use the included WINDOWS_USER_MANUAL.md for the existing Windows and Hermes setup and connection checks. Use the local URL printed by the launcher. Public feeds need network access. Hermes needs a working gateway and configured model. The release has no account credentials or model credits.

## Take a board decision through to a paper exit

1. Open Trading Desk and go to Board paper orders. Select **Manage prospective paper account**, then **Enable paper desk**. Read the confirmation. Arming this existing account also enables processing of eligible queued candidates. Check the queue before arming it.
2. In Hourly Meeting Room, enter the question, for example “Does BTC liquidity support a short over the next day?” Open the board paper controls, select BTC, and enter the local Owner credential. On a standard installation this is the ownerToken field in ONE_DESK/application/ONE_DESK_MAIN/nexus/.owner/governance/credentials.json, created at first run. Keep this file private.
3. Choose **Convene and route the CEO decision**. This authorizes one debate of up to ten model turns and up to three additional paper reviews. Use this specific button for an instrument-bound mandate. The ordinary research meeting continues to handle general topics. Read the transcript and G-Dragon's final direction. The existing charter gives the CEO the decision even if the committee is split.
4. In Trading Desk, scroll to **Board paper orders**. A qualifying decision creates a candidate. G-Dragon specifies market entry, fictional USD amount, stop distance, target distance and maximum hold. Meridian checks the terms, Circuit reviews the risk, and a second fresh quote supplies the simulated fill. The ledger records the entry price, quantity, stop price, target price and UTC exit deadline. It refreshes in the visible terminal about every 15 seconds.
5. The server monitors open positions. Leave it running to observe new quotes. The first eligible observation at a stop, target or after expiry can close the position. Stops and targets are sampled. A gap or downtime can produce a different exit price. Inspect the exit reason, time, fees and net P&L in the ledger and account detail.

A blocked source, unsigned decision, unconfirmed market entry, unavailable price, inconsistent bracket or risk veto can leave the account flat. Check the meeting outcome for failures before a candidate exists, then the order queue for subsequent failures. Confirm the selected symbol and research question agree. This release supports automated brackets for BTC, ETH, SOL, DOGE, NVDA and SPY. The equity feed requires FINNHUB_TOKEN and a fresh quote. No margin borrowing or broker connection is provided.

## Use the market terminal

Choose a market tile. The page scrolls to its chart. Select a range, inspect a bar or open the TradingView panel. Market prices can be delayed, end-of-day or unavailable depending on provider and market hours. Use **Ask G-Dragon for a market verdict** to prepare a market conversation. Sending a message uses the existing Hermes connection. The manual derivatives ticket and board positions use separate paper accounts. Selecting a supported crypto tile updates the manual symbol. Check the ticket for other assets.

## Run accountable research

Open Research Committee and choose the research operating queue. Unlock it using Owner or assigned-seat credentials. The initial view is read-only. Open **Record an action** to make an authorised change.

1. As Owner, save a policy with limit 3 and Activate checked. Create a priority, then activate it. Extra active priorities require a recorded exception. Lowering the cap exposes the excess for reconciliation.
2. Propose a task linked to that priority. Provide one eligible lead, an independent reviewer, a decision question, deliverable, criteria, any dependencies and optional due date. Queue the task. The records section displays IDs and versions. Example seat keys are sophia and victor.
3. Propose separate lead and reviewer grants for the task, then authorize each. Give each seat only its own token through your approved private channel. Revoke and reissue if lost. A CEO read grant uses seat key dimon. Owner handles commissioning, assignments, decisions, exceptions and closure. No token is distributed to Hermes automatically.
4. The lead starts the task. Owner can capture a listed official source. The lead submits the evidence, findings, assumptions, countercase, falsifier, confidence, limitations and next verification action. Include every captured source identifier and its linked claim. Manually reported evidence requires a dated observation and passage. For a quantitative submission include reproduction details. Source lookup errors and expired observations require resolution.
5. A separate reviewer opens the exact submission version and records acceptance, changes requested or rejection with assessed objections. The lead revises as required. Request a decision after an accepted review. Owner records accept, reject or defer plus the rationale, contrary evidence, dissent and revisit trigger. Completion requires the current accepted review, final disposition, resolved dependencies and current evidence. Reopen using a reason; inspect **Show version history** for prior decisions.
6. The CEO dashboard can retrieve shared status, changes after a checkpoint, blockers, proposals for next action and record versions. Counts are across authorised tasks. Blocked and overdue count current matching tasks; evidence gaps count missing or non-current evidence; reopened counts tasks reopened at least once. Review and decision ages are elapsed hours in the pending state. These are operational measurements.

## Upgrade and rollback

Stop the prior server before copying any private state. Back up the entire old installation privately. Extract GD07 separately. A clean start has empty journals. Existing GD06 research uses nexus/data/gd06/research.sqlite. GD07 adds two tables there on first authenticated use; earlier rows and historical ledger formats stay intact. Existing local credentials, .owner and data must be kept together with the same installation when moving your records. Do not overwrite a running database or combine ledgers from different installations. This package contains no migrated personal history. To roll back, stop GD07 and restart the backed-up prior installation. Retain the GD07 folder privately if you need its new records.
