# Device & Runtime Test Matrix — 17 ธันวาคม 2026 (v2.5.9)

| Test Area | Status | Evidence / Remaining action |
|---|---|---|
| Build + source syntax | **PASS** | Reproducible SHA-256 in `docs/BUILD_INFO.txt`; all source JS modules and generated bundle checked |
| Full automated regression | **PASS** | 49/49 suites, 342/342 assertions; logs in `QA/current_v259_regression_logs/` |
| Boss post-finish placement | **PASS** | 320 production-renderer scenarios; real PNG alpha silhouette including tail; min finish clearance 21.44 px; min right margin 18.16 px |
| Reference viewport 1838×1024 | **PASS** | Cat sprite draw size 342.73 px; alpha bounds x=1464–1789; finish marker right edge 1404.88; gap 59.12 px in idle preview |
| Host Web / Android WebView / User Join wiring | **PASS** | Shared `renderWorldToCanvas()` and `getAeiouBossLayout()` source; Android workflow builds WebView assets from `index.html` |
| Android release metadata | **PASS** | `versionName 2.5.9`, `versionCode 37`; APK artifact paths aligned |
| GitHub Pages deployed live E2E | **NOT VERIFIED** | Requires post-push deployment check on public URL |
| Android APK build/install/upgrade | **NOT VERIFIED** | Requires Android build and physical-device acceptance |
| iOS Safari rotation / audio / safe-area | **NOT VERIFIED** | Physical iPhone/iPad acceptance required |
| P2P over different networks | **NOT VERIFIED** | Test home/mobile hotspot/enterprise Wi-Fi; current ICE config has STUN, no TURN |
| FPS / thermal / DPR / safe-area | **NOT VERIFIED** | Measure on representative physical phones/tablets |

Viewport profiles: 1440×640, 1280×720, 1536×648, 844×390, 390×844, 1920×1080, 1838×1024 and 2560×900. Renderer harness loads production PNG assets, draws with production `renderWorldToCanvas()` in Chromium and scans actual alpha pixels; this does not replace deployed-browser or physical-device testing.
