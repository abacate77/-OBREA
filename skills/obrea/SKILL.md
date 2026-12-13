---
name: obrea
description: Unified skill for authorized software study, visual design, screenshots, recordings, independent reconstruction and reproducible verification with REA, Craft Anything, REA Companion and REA Games.
---

# OBREA v0.1

## Mandatory menu
At each new invocation or new target, present these options in Portuguese and wait for the user's choice. If the user already selected one, confirm it instead. Never ask again in the same confirmed scope.
1. Funcionamento e arquitetura
2. Design, telas e navegacao
3. Capturar prints, videos e audio
4. Reconstruir interface
5. Reconstruir funcionalidades
6. Jogos, mods e animacoes
7. Comparar e validar
8. ULTRA REBUILD
9. Retomar sessao
10. Diagnostico
Ask only missing target, platform, deliverable, authorization and scope. No target access before scope confirmation.

## One entry point
Read root.txt beside this SKILL.md for the installation root. If missing, ask where Obunga REA is installed. Run node <root>/obunga.mjs doctor for readiness when needed. Read the pinned engine lock in <root>/engines.lock.json. These engines are internal references, not separate active skills. Do not load companion recursively or run its updater. Use the installed REA MCP registration only when needed and report if not healthy. Do not set up third-party agent plugins that expose duplicate skills.

| Route | Engine and method |
| --- | --- |
| 1 | REA authorized artifact/source evidence; companion for requirements when relevant |
| 2-4 | Craft CLI observation and approved UI capture; companion for design specification |
| 5 | REA and companion; implement independent code and validate |
| 6 | REA Games observable behavior, deterministic test cases; Craft visual observation |
| 7 | Companion traceability; Craft visual comparison and Games behavior verification |
| 8 | All applicable engines in one evidence-driven session |
| 9 | Read existing session ledger and confirm scope |
| 10 | Unified doctor and relevant provider health checks |

Read the engine's SKILL.md at the location specified by engines.lock.json and its relevant references. For Craft use <root>/engines/craft-portable/craft-anything-0.7.0-windows-x64-portable/craft-anything-cli.exe; inspect commands and tool help before selecting operations. Default to clean-room observation. Do not pass --allow-run; do not start nested AI agents or paid tools automatically. Games CLI: node <root>/engines/games/bin/rea-games.mjs; inspect help and use supported tests. Check optional Android/Windows/web capture dependencies; use only authorized app windows and test data.

## Shared workflow
Create one session using node <root>/obunga.mjs new-session. Maintain scope, evidence index, UI/state map, requirements, decisions, test results and unresolved questions. Mark evidence observed, inferred or unknown. Keep captures local and exclude personal data, credentials and private content. Ask before launching untrusted programs, changing source, recording personal content, installing dependencies, publishing or transferring files. Never bypass access controls or protections.
For design record dimensions, component positions, typography, colors, states and motion; compare same viewport and state. For games compare deterministic input and state traces, not just screenshots. For reconstruction use separate project, original code and authorized assets. Compile, run, compare, fix and retest. Never claim parity without measured evidence; report untested states and unavailable backend services.
No extra charges, subscriptions, metered APIs, cloud services or automatic updates. Preserve upstream licenses and attribution. At completion report engines actually used, evidence paths, measured results and limitations.
