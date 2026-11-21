# Luna Desk v8.0.0 — Source Audit Before Changes

Date: 20 November 2026. Baseline: complete cumulative Luna Desk v7.0.9 source in the packaged release.

## Inventory and scope

- The v7.0.9 source contains 46 standalone HTML pages under `nexus/public`. The v8.0.0 build retains the 46 and adds the ONE DESK shell as a 47th HTML file; historical pages are not deleted solely by version number.
- The original Node/Express server mounts many retained research, social, historical and paper-trading services in `nexus/server.js`. The most relevant supported control APIs are `/api/v70`, `/api/v705`, `/api/derivatives-v704`, `/api/terminal-v691`, `/api/portfolio-supervision-v709`, `/api/trading-agent-chat-v707`, and `/api/alpha-v708`.
- v7.0.9 maintains two separate financial sources of truth: `nexus/terminalPaperV691.js` (spot-referenced fictional account) and `nexus/derivativesPaperV704.js` (perpetual-book-referenced fictional account). They must never be aggregated into a combined $200,000 portfolio.
- Institutional committee and source-evidence records are independently journalled by `nexus/institution/committeeV70.js`. Derivatives trade candidate lifecycle is in `nexus/institution/derivativesExecutionV705.js` and Dimon discretionary reductions/closures in `nexus/institution/portfolioSupervisionV709.js`.
- Existing trading agent chat is implemented by `nexus/tradingAgentChatV707.js`, including genuine Hermes completion requirements and separate manual/agent attribution. Its frontend is the existing v7.0.4 native derivatives terminal, extended by v7.0.7 and v7.0.9 UI scripts.
- Alpha Validation and prospective shadow records are isolated in `nexus/institution/alphaValidationV708.js`; they have no paper-account order authority.
- Prior Windows launch entry points include `START_LUNA_DESK.bat` and `START_LUNADESK_HERMES.bat`; the canonical v7.0.9 Hermes launcher still opens `/mission-control.html` and prints numerous old-version destinations. History migration is copy-only via `scripts/import-v705-history.js` and explicit Owner consent wrappers.

## Classification

| Classification | Existing representative components | Decision |
|---|---|---|
| CORE — ACTIVE | `server.js`, v7 committee, v7.0.5 research-to-order, v7.0.4 + v6.9 paper engines, v7.0.7 Hermes chat, v7.0.9 supervision, v7.0.8 Alpha, governance | Retain original financial and paid-model authority. |
| SUPPORTING — ACTIVE | Local quote/market providers, error/recovery journals, data readers, Hermes messaging, ledger verification, strategy research | Retain API compatibility and original record IDs. |
| LEGACY — PRESERVED | Older Mission Control, research pages, v6.x committees, historical trading tools, Messenger, Community, Grey | Keep original routes; present as contextual/advanced destinations. |
| REDUNDANT — REVIEW ONLY | Repeated top-level nav bars, duplicated page headers, version labels throughout navigation | Replace visible new entry navigation with one five-workspace IA; no unproven code deletion. |

## Confirmed weaknesses before changes

1. Primary Mission Control contained separate Research, Committee, Execution, Trading, Messages, Community and System top-level links. Many other pages had their own top navigation and legacy versions.
2. Account information, committee state, approvals, supervision and Alpha research required visiting unrelated pages. There was no low-impact read-only view of all these data sources on the same screen.
3. The trading terminal already integrates authentic Hermes chat and bounded supervision, so replacing it with another engine would introduce unnecessary financial risk.
4. The original Windows launch script requires manual dependency handling and displays old destinations; a true five-workspace entrance is preferable.
5. Five historical full-suite failures were present in v7.0.9: `liveDesktopReadiness`, `messaging`, `researchHandoffsViewer.v14`, `step5ServerPatch.v14`, and `step6bInstaller.v14`. Four depend on missing legacy artifacts, and `messaging` cannot load the missing Express package in the isolated Linux verification environment. These cannot be declared fixed by changing their expectations or fabricating historical fixtures.
6. A legacy visual test explicitly requires the v7 root to open Mission Control. That expectation is *intentionally obsolete* for v8 and was updated, without disabling the test, to verify the new canonical route and preserved old page.
7. HTML/CSS on older pages remains complex, and no live Windows browser+Hermes acceptance was available during this audit.

## Preservation gates

- No real brokerage execution, broker credentials, trading-account consolidation, secret export or additional agent.
- No retroactive meeting/forecast/position changes.
- Read-only ONE DESK state projection must fail closed if a reader or financial replay fails.
- Potentially paid research remains opt-in with an explicit 32-call confirmation. Candidate creation never grants specialist or paper execution approval.
- Retain original endpoints so bookmarks and old user history remain accessible.
