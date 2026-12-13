# OBREA Advanced Systems v0.2.3

One entry point, one confirmed scope, one workflow and one session. Run commands through node obunga.mjs from the installation directory. All reports are indexed in local SQLite memory. Inputs must be approved, session-relative JSON artifacts (up to 2 MiB). These are bounded analysis and bookkeeping tools; the Codex agent still makes implementation decisions and validates the actual target.

| System | Command (after node obunga.mjs) | Use in workflow |
|---|---|---|
| Smart Planner | advanced planner ID goal.json | Scope; calculate complexity, profile, stages and state batches |
| Discovery | advanced discovery ID navigation.json | Observe; map captured states, transitions and reachability |
| Design Analyzer | advanced design ID navigation.json | Design; extract measured DOM geometry, color, font and gaps |
| Motion Analyzer | advanced motion ID motion.json | Motion; compute duration, distance, speed and overall trend from tracked samples |
| Architecture Mapper | advanced architecture ID graph.json | Inventory/specify; map known components and explicit unknowns |
| Dependency Manager | advanced dependencies ID | Inventory; check module presence, pinned engines and Node version |
| Regression Guard | advanced regression ID baseline.json candidate.json | CrossCheck/refine/quality; reject missing or failed tests and metric regressions |
| Benchmark | advanced benchmark ID baseline.json candidate.json | Quality; calculate measured changes with tolerances |
| Knowledge Graph | advanced graph ID graph.json | Specify; link requirements, tests and evidence; flag uncovered requirements |
| AutoRecovery | advanced recovery ID | Resume; recheck passed-stage evidence and find earliest invalid stage |
| Final Auditor | advanced auditor ID | After recording handoff; fail if any stage is incomplete or recorded evidence is missing/changed |
| Secure Updater | secure-update stage ID MANIFEST SIGNATURE PACKAGE | Maintenance only; verify and stage a signed local package; never run it automatically |

## Inputs and execution

- Planner goal: {"platform":"web","mode":"rebuild","states":14,"features":["backend","motion"]}. The output includes workflowCommand; use it only after confirming the scope. Complexity and batch sizes are heuristics.
- Discovery and Design Analyzer consume the navigation schema produced by web-selftest (states with name/elements, edges with from/to/action; elements with tag, box{x,y,w,h}, color, background, font, size). On authorized real targets obtain observations through the reviewed platform adapters. Never claim exhaustive discovery from limited observations.
- Motion samples: {"samples":[{"t":0,"x":0,"y":0},{"t":500,"x":10,"y":0},{"t":1000,"x":30,"y":0}]}. Time is milliseconds, positions pixels. Track points from authorized frames first; the tool does not track objects or identify an exact easing curve.
- Architecture/graph: nodes have id, type, status (observed/inferred/unknown/planned), and evidence path for observed nodes. Edges have from, to, type. A requirement links to test and evidence nodes. Do not label inferred or private service internals as observed. The same graph can be passed to both tools; no separate conflicting data store.
- Benchmark/Regression: baseline has metrics [{id,value,unit,direction:"lower" or "higher",tolerance}] and tests [{id,pass}]; candidate uses the same IDs/units/directions and measured values/test outcomes. These are comparisons of reported data, not independent execution. Collect comparable real runs and preserve raw evidence. Require functional acceptance as well as visual improvement.
- Recovery never replays actions; review the scope and use workflow reopen when appropriate. Do not silently change recorded evidence. Auditor is a final evidence-integrity check, not certification of product safety, security, or functionality.

## Secure updater

The local installed build is recorded in engines.lock.json. The production trust anchor must be provisioned separately at update-trust.json by the owner, with a pinned Ed25519 publicKeyPem. Never use a key delivered in the incoming package. Keep the exclusive private signing key outside the app/repo. The signed manifest contains schema:1, product:"OBREA", platform:"windows-x64", version, increasing build, package:"obrea-update.zip", size and sha256. Signature is the raw 64-byte detached Ed25519 signature of the exact latest.json bytes. The current stage command accepts local approved files up to 32 MiB, checks signature, product/platform, newer build and SHA-256, and copies to a new session directory. It does not extract, execute, install, or fetch updates. No production key or distribution channel is configured. A later production release needs secure key provisioning, atomic publishing after upload, staged installation and rollback/recovery testing. Never enable automatic application of updates without separate validation.

## Tests

Run node obunga.mjs advanced-selftest for a reproducible local test. 18 checks passed in development (including actual navigation of an owned web fixture); the updater separately verified nine cases using an ephemeral key. The tests include bad regression, incomplete delivery, altered scope evidence, wrong signing key, stale builds, and package mismatch. Motion, architecture and benchmark data are synthetic. No full live Codex run, unrestricted app exploration, OCR-driven design analysis, arbitrary backend recovery, or real signed update installation is certified.
