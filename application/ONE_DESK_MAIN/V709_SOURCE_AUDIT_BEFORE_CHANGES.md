# Luna Desk v7.0.9 — Source Audit Before Modifications

**Baseline:** Actual cumulative v7.0.8 application extracted in this build environment.  
**Scope:** LD-DIRECTIVE-009. This audit documents observed source contracts, not claims of genuine Windows/Hermes operation.

## Grounded pre-change findings

| System | Pre-change evidence from inspected source | Gap |
|---|---|---|
| Institutional meeting | `nexus/institution/committeeV70.js` runs bounded authenticated research and preserves research records. | Its CEO final decision is research authority, not supervisory permission to change an existing position. |
| Research-to-execution | `nexus/institution/tradingIntegrityV703.js`, `derivativesExecutionV705.js` bridge research and authorised paper entry. | No CEO-generated lifecycle action from a live position to a reduction/close. |
| Trading-agent conversation | `nexus/tradingAgentChatV707.js` supports direct Dimon, Meridian, Circuit replies and one-shot Mode B entry. | Dimon explicitly has no execution authority in ordinary chat; an advisory review cannot initiate a paper reduction/close. |
| Mode B paper | `nexus/derivativesPaperV704.js` operates a separate $100,000 derivatives-referenced account; `close` closes an entire symbol position. | No partial reduction or persistent supervisor-review reference, no resumable management intent. |
| Mode A paper | `nexus/terminalPaperV691.js` operates the independent original cross-margin account; `close` closes an entire symbol position. | Same lack of position-specific partial reduction and authority attribution. |
| Financial reconciliation | `nexus/institution/ledgerIntegrityV703.js` replays opening fees and full-close net changes and rejects duplicate closes. | Could not account for multiple partial realizations from one position. |
| Market monitoring | `derivativesRoutesV704.js` checks enabled Mode B approximately every 8 seconds; `terminalRoutesV691.js` checks Mode A approximately every 30 seconds. | These sampled, server-side checks are not continuous exchange execution and do not prompt CEO reassessment. |
| Owner approvals | Existing one-shot entry requires explicit model-cost and one-trade approvals. | No bounded, per-position, revocable CEO supervision mandate or model-call budget. |
| Research/performance memory | `alphaValidationV708.js` and existing forecast stores preserve timestamped research outcomes. | No linked record of a CEO's initial position thesis, reassessment, action, and observed paper financial event. |
| Windows acceptance | `RUN_WINDOWS_V708_ACCEPTANCE.bat` uses read-only API checks. | No real verified Dimon management or position-reduction lifecycle. |

## Design implications

1. **Extend instead of replace.** Add a narrow supervisor using the *existing* Hermes `converse` runner and existing paper engines; no third account or new agent.
2. **Journal source of truth stays financial engine.** Dimon can recommend only; paper engines own changes to cash, quantity, margin and closing costs.
3. **Partial reductions need explicit ledger support.** Add `REDUCE` event handling to both engines and the existing reconciliation calculation, retaining historical full `CLOSE` event shapes.
4. **Bound the monetary/model risk.** Paid model calls require specific Owner approval or a per-position mandate. Persist call admission *before* dispatch, pause scheduling on restart, never retry an uncertain billable request automatically.
5. **Preserve uncertainty.** Public quotes do not prove exchange fills; do not treat funding assumptions, unobserved gaps or model claims as real exchange events.
6. **New UI belongs inside Trading.** Use one embedded supervision panel alongside existing three-agent chat; don't create another separate terminal.

## Audit limits

This was a **source-level** assessment. No private Hermes configuration, actual Owner history, real Windows browser interaction, authentic provider-model completion, provider fee schedule, or actual exchange execution was available for validation. Existing full-suite historical test failures require classification rather than silent exclusion.
