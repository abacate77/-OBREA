# OBREA Core Systems v0.2.2

These modules work on authorized project sessions only. The Codex agent remains responsible for implementation decisions, permission, and functional acceptance; the CLI enforces the bounded operations described below.

## AutoRefine

- `node obunga.mjs refine evaluate ID BEFORE_REPORT AFTER_REPORT [BEFORE AFTER ...]`: compares up to ten matching states using CrossCheck PNGs and reports. Recomputes scores from SHA-256-checked image bytes, rejects changed evidence, unequal reference/threshold, duplicate reference cases and false scores. A change is eligible for behavioral review only if at least one state improves and none worsens. An unchanged or worse result returns 2.
- `node obunga.mjs resource run ID standard refine`: executes the bounded self-test in a new session. The owned local web fixture deliberately starts with three incorrect CSS parameters, tests each correction, captures three states, runs actual navigation and rejects non-improving or regressing proposals. The final candidate config and report remain local.
- Real projects: capture matching states, record initial functional tests, make one authorized candidate change, recapture, run CrossCheck, evaluate before/after, and run functional regression tests before keeping it. Revert your own change if regression occurs; never overwrite the original. The workflow has a three-recorded-attempt cap per stage. The general evaluator does not generate arbitrary code or roll back files by itself.

## Memory

SQLite per session (obrea-memory.sqlite), with WAL, transactional workflow imports, deduplicated event fingerprints, current workflow snapshot and an artifact SHA-256 index. Workflow writes sync automatically; CrossCheck and the core modules register their evidence/results. Artifacts stay on disk; the database stores metadata, not screenshots or media bytes.

- `memory resume ID`: restore the workflow and latest 20 events.
- `memory note ID decision KEY NOTE`: save an approved short note; supported categories decision, requirement, limitation, test and checkpoint.
- `memory index ID RELATIVE_FILE`: register an evidence artifact (maximum 32 MiB).
- `memory verify ID`: check indexed hashes; exit 2 means missing or changed evidence. Historical hashes are retained, so intentionally replaced files are still reported as changed; prefer immutable snapshots.
- `memory sync ID`: recover the SQLite snapshot from the authoritative workflow.json after an interrupted sync. Repeated syncs deduplicate imported events.

Do not store credentials, private messages or sensitive personal data; no cross-project sharing or external transfer by default. SQLite is local, not encrypted. A filesystem error may prevent memory sync; the JSON workflow remains authoritative.

## Resource Manager

- `resource status`: detect logical CPUs, available/total RAM and installation-volume disk space.
- `resource context ID TEXT_FILE ...`: deduplicate by hash, bound input to 20 files and 2 MiB total, and estimate context size using UTF-8 bytes/4. This is an estimate, not a Codex tokenizer or actual model budget.
- `resource run ID PROFILE TASK [ARGS]`: runs one allowlisted local job (memory, vision, web, refine, crosscheck) with a global exclusive lock, minimum available RAM and 512 MiB disk guard, Node old-space heap limit, cooperative thread environment, time limit and bounded output. Job metadata is saved in session memory.
- For crosscheck supply reference PNG, candidate PNG, and tolerance. Use a fresh session for fixture jobs.

| Profile | Cooperative threads | Node old-space heap | Minimum free RAM | Time limit |
|---|---:|---:|---:|---:|
| low | up to 1 | 256 MiB | 512 MiB | 45 s |
| standard | up to 2 | 512 MiB | 1024 MiB | 75 s |
| deep | up to 4 | 768 MiB | 1536 MiB | 90 s |

The manager does not change system settings, terminate unrelated programs, impose hard machine-wide RAM/CPU limits, control Codex compute or actual token usage, or guarantee descendant process cleanup on a timeout. Only managed jobs obey its gate. If a stale lock remains after a crash, confirm that the original process has exited before manually removing it. No automatic lock stealing.

## Local results

- Controlled AutoRefine: three accepted CSS corrections; average flagged pixel fraction across three states 0.09780989583333334 -> 0, with navigation preserved. Strict pixel threshold 0 in the fixture; CrossCheck uses its documented threshold 0.1.
- Reproducible integrated regression: 20/20 checks passed using node obunga.mjs core-selftest, including workflow auto-sync, deduplication, multi-state improvement, visual regression and false score rejection, evidence integrity, context budget and managed jobs.
- Additional checks: evidence modification detection, context deduplication, exclusive job lock rejection.
- Controlled test ran on the standard profile in approximately 4.5 seconds. These are local component/fixture tests, not certification of arbitrary applications or live Codex orchestration.
