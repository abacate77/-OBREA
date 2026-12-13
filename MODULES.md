# OBREA module catalog

The single public skill is `$obrea`. These independently maintained projects are not bundled as separate active skills. Source references are checked out at the revisions in `modules.lock.json` by `install-modules.ps1`; no upstream code is run by that installer. Runtime installation, license acceptance and validation are separate. Do not load all references at once. Select only those needed for the confirmed task.

| Capability | Upstream | Route |
|---|---|---|
| Planning, systematic debugging, TDD, verification | [Superpowers](https://github.com/obra/superpowers) | brain, qa |
| Website design | [Impeccable](https://github.com/pbakaus/impeccable) | design, web |
| App UI/UX | [UI/UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | design, mobile |
| Figma design and implementation | [OpenAI Figma plugin](https://github.com/openai/plugins) | design |
| Motion reference analysis | [Hyperframes / Reverse Any Video](https://github.com/heygen-com/hyperframes) | motion |
| Programmatic animations | [Remotion](https://github.com/remotion-dev/remotion) | motion |
| Game development skill selection | [GameDev Agent Skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | gaming |
| Web interaction | [Playwright CLI](https://github.com/microsoft/playwright-cli) | web |
| Desktop UI automation | [FlaUI](https://github.com/FlaUI/FlaUI) | windows |
| Mobile UI automation | [Maestro](https://github.com/mobile-dev-inc/Maestro) | mobile |
| Screenshot and defensive code review | [OpenAI Skills](https://github.com/openai/skills) | windows, qa |
| Profiling | [Performance Profiler](https://github.com/JayRHa/agent-skills) | performance |
| React performance and web design guidelines | [Vercel Agent Skills](https://github.com/vercel-labs/agent-skills) | web, performance, qa |
| OCR | [PaddleOCR](https://github.com/PaddlePaddle/PaddleOCR) | vision |
| Image processing | [OpenCV](https://github.com/opencv/opencv) | vision |
| Pixel comparison | [Pixelmatch](https://github.com/mapbox/pixelmatch) | vision |
| Local transcription | [whisper.cpp](https://github.com/ggml-org/whisper.cpp) | audio |
| Local session memory | [SQLite](https://github.com/sqlite/sqlite) via Node | memory |
| Local ML | [ONNX Runtime](https://github.com/microsoft/onnxruntime) | vision |
| Existing media/control | FFmpeg, Scrcpy, ADB | existing providers |

## Usage

- `node obunga.mjs modules status` lists the actual local state of all registered modules.
- `node obunga.mjs modules route design` selects the relevant modules for a design task (other route names: brain, motion, gaming, web, windows, mobile, vision, audio, memory, performance, qa).
- `node obunga.mjs module-selftest memory ID` and `node obunga.mjs module-selftest vision ID` run bounded synthetic tests in an existing session.
- Install the references on Windows using `./install-modules.ps1 -Root D:\ObungaREA`.

A reference checkout does not mean a working executable integration. The router identifies local references and candidate runtimes; it does not run downloaded instructions. Before using a module review its relevant SKILL and references, reconcile with OBREA's scope, check its license and verify its tools. Remotion has separate licensing conditions; no commercial or paid use is automatically enabled. The Figma plugin requires an authorized connection and its current mandatory prerequisites. Never auto-install nested agents, run untrusted scripts or activate paid services. Do not upload personal evidence to external tools.

## Shared workflow

For each task, select the least number of appropriate modules. Maintain one evidence ledger and one task plan. Analyze authorized inputs, record requirements, implement original code, validate through independent tests, and repair only observed discrepancies. Distinguish screenshots from behavior tests. No claim of full parity without matching evidence. Keep assets, logs, keys, model weights and dependencies outside Git.
