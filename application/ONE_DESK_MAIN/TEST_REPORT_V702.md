# Luna Desk v7.0.2 — Recorded local test results

Environment: isolated Linux Node.js 22.16.0. No provider credentials, private Windows data or actual Hermes model requests were used.

- New research recovery tests: **22/22 passed**.
- Selected market intelligence, debate, prior committee, paper ledger and recovery tests: **79/79 passed**.
- Full `node --test tests/*.test.js`: **768/773 passed**, five pre-existing legacy failures not excluded.
- `node scripts/integration-audit.js`: **passed**.
- Release file-hash manifest verification: regenerated at packaging and checked after ZIP extraction.

These tests do not prove actual market-data connectivity, exact API charges, Windows UI behaviour or live 32-call Hermes execution. Those gates are explicitly pending.
