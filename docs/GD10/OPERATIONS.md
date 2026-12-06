# Operations, architecture and recovery

## Baseline and migration

The public main branch was inspected at `e9aa45e606ba0c64559deea2cbc8388b2e3480cb`, a GD06-02 checkpoint. The cumulative GD09.1 ZIP contains subsequent work, including the Hale station, hourly CIO workflow and expanded manual market directory. Development started from a hash-verified extraction of that ZIP. The isolated development repository records the package import as `f891592e4bc83389109116d0ec3f19d847ca2dd9`. This is a separate package-import history. See the top-level release manifest and development diff for the precise shipped files.

1. Stop the previous research app and its separate Officer service. Complete or record outstanding model calls before changing versions.
2. Back up the full extracted installation, including hidden directories, SQLite databases with their journal/WAL companions, private keys, chat and paper ledgers, environment configuration and the separate Officer data directory. Include any external storage locations set by your launcher. Keep the backup private. A release ZIP is a distribution of the application source and runtime assets.
3. Extract GD10 into a **new** directory. Verify that Node on the machine includes `node:sqlite`; retain the distribution's existing Node setup and locked dependency workflow. Open the GD10 launcher from that extracted directory. Test with an empty installation first if the existing ledgers matter.
4. To use your existing records, stop both installations before copying the backed-up private storage into the corresponding locations in the new installation. Do not replace new program files with the old program. Set any external data-directory paths to intentional destinations. Avoid running two application servers against the same data. Check the research list, message history, account balances, positions and Officer log before resuming any mandate.
5. To roll back, stop the new services, preserve a copy of new records for reconciliation, and reopen the prior application with the matching pre-upgrade backup. Review work performed since the backup before authorizing a fresh request or order. A rollback can otherwise lose visibility of a charge, position or reply that already exists.

GD10 opens the existing `nexus/data/gd06/research.sqlite` through the operating ledger. Additive tables `gd10_config`, `gd10_runs`, `gd10_budget` and the on-demand `gd10_invoices` store configuration, run records, reservations and Owner-entered billing references. Runs reference existing task IDs. A partial unique index prevents two running entries for the same case. Earlier revision and paper-account tables remain in their historical formats. An upgrade of a particular Owner's personal data needs a backup-and-restore check on that installation.

## Request and event path

| Boundary | Code | Responsibility |
|---|---|---|
| Primary shell | `public/one-desk.html`, `one-desk-v800.js`, `institution-gd10.js` | Workspace navigation, unlock dialog, shared case list, search, inspector and deep links. |
| Owner access | `governanceRuntime.js`, `meetingSessionsGD8.js` | Local-host and origin checks, Owner token verification and existing scoped Meeting Room grants. GD10 uses the full governance Owner token. |
| Operating record | `institution/operatingGD07.js` | Versioned tasks, identity and scoped delegation, request IDs, record hashes and history. |
| Case execution | `institution/institutionGD10.js` | Admission, evidence capture, dispatch authorization, request receipts, report approval, memory retrieval and evaluations. |
| Evidence | `primarySourcesV54.js`, `agentLookupGD05.js` | Allowlisted primary observations, source IDs and discovery headlines. Filing metadata supports claims about filings and their dates. |
| Providers | `providersGD10.js`, `institutionGD10.js` | Fixed vendor destinations and fixed loopback destinations, model identity checks, completion state, token usage where available and timeouts. |
| Other research | `researchOriginationV61.js`, `cioLoopGD09.js`, `investmentCommitteeV60.js` | Rachel's source watcher and docket, existing board meetings and CEO conclusions. These retain their own stores and mandates. |
| Paper accounts | `prospectivePaperDeskV62.js`, `derivativesPaperV704.js` | Board-directed and manual simulations in their respective books. A GD10 case run does not write an order. |
| Independent oversight | `officerHale.js`, `officerCore.js` | Separate loopback service, dedicated credentials, signed Officer activity and private conversation. |

An Owner commissions a case in the operating ledger. GD10 records a separate run against that task. The lead and reviewer first receive the question and source packet independently. The reviewer receives both assessments for the rebuttal. The lead receives the lead assessment and rebuttal for revision. G-Dragon receives all four reports for synthesis. Each receipt stores the seat, provider, model, task ID, input hash, prompt revision, start time, completion state, output and available usage. A task can retain its proposed operating state while a linked research run awaits review. Use the inspector to inspect both states.

The model receives only the chosen evidence, its seat method, permitted prior-stage text and up to two relevant approved reports. This is prompt-scoped separation. An independently verified OS sandbox for every model or a cryptographically immutable change log for every field in `gd10_runs` has not been established.

## Institutional memory and scoring

An Owner may approve a completed run for reuse. Retrieval selects up to two earlier approved reports from other cases with an overlapping research term, preserving their original question, conclusion, evidence and run time. Evidence can age between cases. Inspect source dates and uncertainty again before relying on earlier findings. Matching is lexical and can omit synonyms or select coincidentally related topics. Sensitive Officer conversations and personal Messenger conversations are outside this retrieval path.

The evaluation form records Owner judgments of evidence support and decision usefulness on 1–5 scales, the chosen evidence ID, review time and a rationale. A sensible guide is 1 for unsupported or unusable, 3 for partial support with material uncertainty, and 5 for well-supported or directly useful within the source's limits. The values are subjective report-level judgments. They do not establish an agent win rate, a measured change in intelligence or a general performance ranking. Historical reviews remain available for comparisons. Numerical series can be checked independently in the inspector by supplying two indexed years and a claimed difference. The resulting check preserves the original claimed number, inputs, source digest and recomputed result.

## Security and incident response

Keep Owner credentials out of notes, screenshots, source control and case text. The research token is held in page memory. **Lock** clears private case views for that shell session. Use Hale's independent lock for his station. A previously remembered Meeting Room permission is separately revocable there. Keep server API keys and rate configuration outside the browser. Treat model responses and linked evidence as untrusted material.

Use **Pause research** to stop new work in the named dispatchers. If one worker reports a failure, inspect its original workspace. A timeout, process crash or lost reply can leave a charge uncertain. GD10 records an unconfirmed receipt or an interrupted run where detectable. Its recovery rule checks the previous process ID and avoids replaying the run. A reused or inaccessible process ID can require manual investigation. For a reconciled provider charge, enter the actual cents and billing reference. The release does not provide an end-user operation to resume an interrupted stage in place.

Paper positions continue monitoring under their own service. Closing ONE DESK suspends its local sampling. A vendor can report stale quotes, delayed data or partial coverage. The release does not enable live brokerage, cross-account execution or automatic production deployment.
