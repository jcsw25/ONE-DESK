# v8.1.0 — Defect Register

The aim is to distinguish identified defects from unverified possibilities, not claim that all software bugs have been eliminated.

| ID | Component | Finding | Outcome | Evidence |
|---|---|---|---|---|
| 810-01 | ONE DESK / v70 | Research dispatch lacked a stable, persistent cross-service identity | FIXED for newly initiated v8.1 workflows | `workflowV810.test.js` request-ID and restart tests |
| 810-02 | Committee prompts | Named specialist perspectives were not explicit at the 32-turn prompt builder | IMPROVED | Role prompt test, original committee regression tests |
| 810-03 | Handoff | Committee completion required manual transfer to candidate interface | IMPROVED with explicitly consented zero-paid-call handoff | Workflow handoff and duplicate tests |
| 810-04 | Model dispatch | Browser duplicate could imply duplicate approved paid meeting | FIXED for new workflow dispatch route | Request-ID fixture, uncertain state test |
| 810-05 | Candidate | Restart during handoff might tempt automatic retry | FIXED via reconciled/NEEDS_REVIEW states | Failure injection/restart tests |
| 810-06 | Review/paper approval | Fragmented controls; difficult to verify request identity | IMPROVED via in-place ONE DESK delegated actions | Review/paper tests and original approvals preserved |
| 810-07 | ONE DESK | `crypto.randomUUID()` unavailable in some embedded/injected browser contexts | FIXED with Web Crypto random-byte fallback | Chromium desktop/mobile fixture interaction |
| 810-08 | UI | Analytic focus text box lacked proper dark styling | FIXED | CSS and browser fixture |
| 810-09 | Data | New workflow archive not included in historical importer integrity schema | FIXED | `import-v70-history.js` source check |
| 810-10 | Financial status | Risk of paper-order/evaluation stages being inferred without an original source record | IMPROVED source-only lifecycle reporting | `workflowV810.js` and existing paper audit tests |
| 810-11 | Full historical regression | Five older tests fail because old artifacts or Express are missing | UNRESOLVED, explicitly classified | Full suite output |
| 810-12 | Live Windows/Hermes | No complete authentic live workflow witnessed | PENDING | Windows acceptance checklist |
| 810-13 | Fully independent post-trade evaluation and memory link | Existing evaluators do not yet expose a verified per-workflow closed trade outcome link | PARTIAL | Lifecycle reports NOT_INDEPENDENTLY_LINKED; no invented alpha |
| 810-14 | Web/browser/backend live integration | Actual local running Express server and real endpoint buttons unavailable here | PENDING | Browser fixture explicitly labelled mock |

No historical financial records, Hermes receipts, research conclusions, agent roster or accounts were intentionally rewritten by this release.
