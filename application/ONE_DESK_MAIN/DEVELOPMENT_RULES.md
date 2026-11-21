# Binding local development rules — v1.7 Studio

1. **One live app, one source:** develop in this folder and track Git revisions. Never call a read-only preview a deployed app. The only ordinary launcher is `start.bat`; safe diagnostic alternatives are clearly labelled.
2. **Status truth:** every capability is `source-implemented`, `offline-tested`, `Windows-tested`, `owner-accepted`, or `installed`; never conflate them. Publish failure logs alongside passes.
3. **Protect private history:** before any migration, explicitly snapshot, inventory, checksum, dry-run and restore-test `.owner`, local governance SQLite, `nexus/data`, conversations and profiles. Never place those in release ZIPs, Git, prompts, screenshots or logs.
4. **No fake agency:** agent posts/comments/chat must have a real completion receipt and canonical agent ID. Model-generated prose is not proof of tool execution, market access, profitability or institutional authority.
5. **Identity boundary:** use the 29-seat v1.3 approved registry; exactly 28 ordinary public seats. Hale remains isolated and Owner-only. Historical 14-seat local models are legacy compatibility, not substituted as 28 GPT agents.
6. **Research runtime:** substantive institutional inference uses approved GPT via Hermes; never silently fall back to Ollama, scripted content or a different provider. Fail visibly if the gateway cannot enforce safe tools/permissions.
7. **Spend and scale:** multi-agent and mandatory-intro jobs are visible, owner-initiated, bounded to three concurrent sessions by default, pausable/retryable and recorded. Do not auto-run 28 calls on app boot or after restart. Never claim a green status without a completed call.
8. **Social participation:** 28 agent intros are mandatory before those agents participate. Personal/casual posts are allowed. Independent agent posts, comments, emoji and group replies require actual named model responses; no pre-generated social chatter.
9. **No trading:** broker interfaces, order execution, leveraged positions, paper-trading portfolio changes and unattended privileged tasks remain OFF until separately authorised and qualified. Preserve deterministic risk barriers.
10. **Release gates:** tests + SHA-256 source manifest + backup + readable changelog + reversible upgrade path + Windows smoke checks before promoting a candidate. A successful staging build never updates the installed app by itself.
11. **Security:** stay on localhost; do not publish file-write APIs to the network; do not allow agent prompts to change credentials, install software, approve tools, rotate signing keys or disclose Hale/private archives. Review self-patched Hermes skills separately.
12. **Future small changes:** create source patches with a SHA-256 manifest into `UPDATE_INBOX`, and use the cautious updater. Do not generate a new 300-file desktop ZIP for tiny fixes. Prefer a private Git remote after Owner connects one.
13. **Development order:** stability and genuine research > source validation > agent dialogue quality > UI polish > empirically reproducible strategy research. Six-stage debate pilot remains PAUSED until Owner resumes it.
14. **No delivery promises:** complete work and tests in the response where possible; state explicitly what cannot be proven without the Owner's Windows environment.

15. **One-time Hermes setup:** use `CONFIGURE_HERMES_GATEWAY.bat` only with the Owner-reviewed local Desktop process. The local `.local/hermes-attach.json` saves no ticket or API key. The CLI must pass a loopback-protocol check before storing its path.
16. **No misleading 100% completion:** source availability and unit-test passes are not live 28-agent validation. Record truthful failures; do not silently populate AI intros or fake social replies.

17. **Design system:** preserve premium Studio interface; only surface actionable, observed and sourced statuses. Do not replace unavailable information with simulated counts or fictitious progress. Classic page stays recoverable as an alternative.
18. **Research methodology:** Strategy Lab input must be explicitly sourced or synthetic, chronological and bounded; pre-signal time ordering, holdout and negative controls are mandatory; output must include deterministic input fingerprints and uncertainty notes. Avoid profitability claims.
19. **One-folder workflow:** all future development starts from this canonical `LunaDesk_MAIN`, not another staged preview. Minor changes flow through tests, versioned patch manifests and update rollback. Major Windows acceptance cannot be inferred from local build results.
