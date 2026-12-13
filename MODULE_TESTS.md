# Runtime validation (v0.2.0)
The following are limited local smoke tests, not full integration certification.

| Component | Result |
|---|---|
| All 13 reference repositories | Selected paths present at the pinned commits |
| Module router | Design route returned five relevant modules |
| SQLite | Persistent synthetic record survived close/reopen |
| Pixelmatch | Exact 1/2 pixel difference detected |
| ONNX Runtime 1.31.1 | Native library and tensor creation passed; inference not tested |
| OpenCV | Synthetic image pixel-count test passed (cv2 4.10.0 loaded) |
| PaddleOCR 3.8.0 + PaddlePaddle 3.3.1 | Imports and CPU tensor passed; OCR model not loaded |
| Whisper.cpp | SHA-256 checked archive, CLI version responds; model/transcription not tested |
| Playwright CLI 0.1.26 | CLI version responds; existing web fixture uses Playwright Core |
| FlaUI 5.0.0 | UIA2 and UIA3 identified the owned test window, eight descendants each; no FlaUI click test |
| Maestro 2.13.0 | SHA-256 checked release, portable Temurin 21 and CLI version respond; device flow not tested |
| Figma, Superpowers, design, animation, games, profiling, security references | Registered and downloaded, not independently certified in Codex |

Install optional runtimes through `install-runtimes.ps1` using the explicit group switches. No paid tools, model weights, external accounts or unrestricted scripts were enabled by OBREA. Python dependencies currently include two OpenCV distributions that share the cv2 namespace; the tested import was 4.10.0, not certification of both builds. Review and resolve this before production use.

The archive hashes, pinned reference commits, npm lock and Python version snapshot are recorded in this repository. All upstream owners retain their rights. Additional dependency credits: Eclipse Adoptium/Temurin, PaddlePaddle, OpenCV contributors, Microsoft ONNX Runtime, mapbox/Pixelmatch, pngjs, ggml-org/whisper.cpp, SQLite authors, uv/Astral, and the respective transitive dependencies. See MODULES.md for all upstream project links, and modules.lock.json for reported license identifiers. Remotion and per-component licenses require separate review; this repository does not grant upstream rights.
