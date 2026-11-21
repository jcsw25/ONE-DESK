# Luna Desk v7.0 — Offline Test Results (19 November 2026)

**Baseline:** v6.9.2 complete application. **Scope:** This session's local Linux/Node 22 environment only. No Windows Hermes gateway, external paid model service, live Coinbase/Hyperliquid provider calls or full browser interaction was successfully executed.

## Tests actually run

- **New v7.0 focused fixture suite:** **14/14 passed.** Tests include evidence freshness, missing source, cross-venue source disagreement, immutable prediction history, forecast outcome settlement, authenticity and citation checks, 32 genuine-callback committee sequence, named challenges and CIO/CEO ordering, fails-closed invalid responses, endpoint registration, owner spending gate and no live order routes.
- **Entire repository Node test discovery:** **741 passed / 746 total / 5 failed**. These five failures match exactly the five original failures in the unmodified v6.9.2 baseline (727/732): `liveDesktopReadiness.test.js`, `messaging.test.js`, `researchHandoffsViewer.v14.test.js`, `step5ServerPatch.v14.test.js`, `step6bInstaller.v14.test.js`. Those failures have not been reclassified as passes.
- **Static integration audit:** passed (routes, presence of files and JS syntax). This is not a real HTTP server deployment.
- **Release hash verification:** must be run against the final packaged manifest; bundle integrity does not demonstrate runtime function.

## Not proven

- Genuine live v7.0 Hermes response chain or model identity, latency, billed costs and restart behavior on Owner Windows machine.
- Live public source retrieval against all providers or provider licensing and availability.
- Successful end-to-end 32-turn GUI acceptance with full chart controls.
- Long-horizon prospective forecast calibration, market regime usefulness, or trading alpha.
- Any real-money broker integration (intentionally absent).

## Owner acceptance

Use `VERIFY_RELEASE.bat` and `V70_INSTITUTIONAL_INTELLIGENCE.md`. Keep v6.9.2 installed as rollback, import data copy-only, and do not treat research votes as trade authorisation. Run a single paid pilot only with explicit consent and a known provider budget.
