# Luna Desk v7.0.9 — Release Notes

**Directive 009** — Institutional Portfolio Supervision & Autonomous Paper Trade Management.

- New integrated Dimon supervision panel inside the existing Trading page: on-demand structured review, both paper accounts, bounded per-position authorization, event-driven review triggers, revocation and audit export.
- Optional authentic Meridian + Circuit specialist reassessment, independent Circuit veto, and explicit **paper-only** position reduction or closure.
- Engine-level `REDUCE` event added to Mode A and Mode B with prorated entry fees/margin/position size; original Owner/institutional order origin preserved.
- Existing deterministic stops and targets remain operational without Hermes, subject to the simulation's verified observations and path-uncertainty controls.
- Owner model-call budgets recorded before dispatch; stopped/unknown requests not automatically retried. Mandates pause on restart.
- Full source release including existing institutional intelligence, trading desks, Alpha Validation and research-memory infrastructure; no real-money exchange order code.
- Automated tests and hash manifest included. All actual Windows, provider, three-agent and 32-call committee acceptance gates remain pending.

**Read before installation:** `V709_WINDOWS_ACCEPTANCE_AND_ROLLBACK.md`, `V709_SOURCE_AUDIT_BEFORE_CHANGES.md`, and `V709_IMPLEMENTATION_AND_ACCEPTANCE.md`.
