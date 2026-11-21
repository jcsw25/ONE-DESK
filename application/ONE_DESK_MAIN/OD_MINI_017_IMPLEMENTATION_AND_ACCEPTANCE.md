# ONE DESK / JARVIS — MINI 017: Agent Messenger + Meeting Spotlight

**Classification:** Owner-requested consolidated mini-development preview (not full OD-016 autonomy acceptance).
**Baseline:** ONE DESK v9.0.0 + JARVIS Directive 016 development preview, not v8.5/v9.0 without Jarvis.
**Date:** 20 November 2026.

## Restored specialist conversations

- `#agents` is a distinct, permanent primary sidebar shortcut named **Agent Messenger**.
- `#messenger` continues to host **JARVIS**, with its original red/gold avatar and existing `/api/jarvis` records.
- `#agents` lazy-mounts the **original** `/messaging.html?embed=one-desk` source and `/api/luna-messenger` backend. No replacement chat database, duplicate Messenger iframe or fabricated conversation history.
- Direct `messaging.html` visits route to `#agents`; `?archive=1` retains the original standalone page.

## Hourly meeting additions — no original layout/animation replacement

- Additive `meeting-spotlight-v017.js/.css` projects the same existing `/api/investment-committee-v60` status and meeting objects already used by `investment-committee-v60.js`.
- One **source-backed research-loop strip** shows the backend-approved next dossier, current genuine meeting phase, and authenticated reply count. The pipeline's `next` ID is authoritative; absent approved dossiers are explicitly reported. No speculative topic is generated.
- **Optional speech bubbles** anchor near the selected speaker's original seat. They show verbatim truncated `turn.text` only for recorded completed contributions or `turn.draftText` for publicly emitted provisional drafts. Provisional content is clearly marked **LIVE DRAFT · UNVERIFIED**; historical content is **ARCHIVED RECORD**. No invented dialogue or pseudo-playback.
- Existing v60 UI and rendering functions, orbital animations, stages, original seats, transcript, voting/risk controls and evidence panels are unchanged. A single read-only event is dispatched after the existing paint cycle.
- The spotlight never calls an API directly, starts an hourly meeting, places a trade, consumes paid model calls, or changes the research scheduler.
- `Speech bubbles: ON/OFF` toggle, with reduced-motion CSS support.

## Testing

- New `miniUpdateV017.test.js`: **5/5 passed**.
- Focused source tests, historical v840 routes, original v63 transcript controls, Jarvis: **34/34 passed**.
- Full existing+new Node suite: **1,093 / 1,098 passed**, five **pre-existing** historical failures remain: `liveDesktopReadiness.test.js`, `messaging.test.js` (Express unavailable in isolated runtime), `researchHandoffsViewer.v14.test.js`, `step5ServerPatch.v14.test.js`, `step6bInstaller.v14.test.js`. None are suppressed.
- Browser visual fixture **passed** for two distinct shortcuts, add-on research strip, recorded speaker highlighting, speech toggle, and original orbit DOM. Fixture does **not** represent live Windows/Hermes or authenticated messages.
- Actual Windows/Hermes startup, continuous hourly cycle, and true agent-runtime integration: **PENDING OWNER LOCAL VALIDATION**.

## Historical data and approvals

Application package contains cumulative source and does not include owner-specific runtime records. Do not overwrite an installed version or copy live journals while its server is running. Use `IMPORT_V900_HISTORY.bat` after backing up the previous installation (dry-run first, missing-file-only copy) if history is required. Old `nexus/data` remains in the original folder unless imported intentionally.

The backend still requires explicit Owner authorization for potentially billed hourly Hermes meetings. Existing daily caps and non-execution financial protections remain unchanged. **Jarvis remains a development preview with limited autonomy, not a verified fully self-improving engineering agent.**
