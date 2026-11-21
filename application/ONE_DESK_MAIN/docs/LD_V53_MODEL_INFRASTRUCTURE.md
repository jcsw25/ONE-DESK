# Luna Desk v5.3 — Provider evidence and access boundary

- Existing Hermes is the only model backend; no paid call or tool permission is initiated by readiness probes.
- Every observed `message.complete` may carry **gateway-reported** provider, model, request ID, usage and spend. Only restricted, validated fields are retained. These fields are NOT independently reconciled against the provider and must never be presented as attestation.
- Missing cost data means **UNKNOWN**, not zero. There is no certified per-request preflight dollar cap because Hermes does not expose enforceable price quotations in this integration.
- Four-agent mission start now requires the **existing Governance Owner bearer token** and a healthy governance ledger, checked server-side. The browser prompts for the token for each paid run and never persists it. Purely numeric draft creation and GET-only diagnostics remain free and local.
- Existing single-owner explicit confirmation, 2 mission admissions/day, zero-tools Hermes session policy, duplicate prevention and cancellation remain enforced.
- Owner identity is still a locally authenticated bearer credential; this does NOT establish Windows user account isolation or independent hardware-signed authorization.
- No claim of GPT-6, GPT Responses API support, actual provider billing, model answer accuracy or live Hermes acceptance until end-to-end Windows and provider-bill evidence is obtained.
- No broker access or order execution. The Owner must **not share** `.owner` data or tokens.

**API compatibility:** The original `/api/research-missions-v51` service retains its v5.2 status/diagnostics release identifier for backwards-compatible scripts. v5.3 evidence and Owner gating are exposed through new fields and `/api/model-evidence-v53`.
