# Device & Runtime Test Matrix — 14 ธันวาคม 2026 (v2.5.3)

| Test Area | Status | Evidence / Remaining action |
|---|---|---|
| Build + source syntax | **PASS** | Deterministic build; source and generated bundle syntax validation |
| Regression | **PASS** | 49 suites / 336 assertions / 0 failures |
| AEIOU Host Web / APK / User Join geometry | **SOURCE + RUNTIME HARNESS PASS** | Shared boss size/anchor; 10 responsive viewport combinations; inline Chromium canvas harness |
| Boss center relative to finish marker | **PASS** | Boss center anchored at x=0.76 and entire sprite remains within playfield in peak lunge/enrage scale |
| Asset manifests | **PASS** | 146 + 104 references, no missing files / case collisions |
| GitHub Pages deployed live E2E | **NOT VERIFIED** | Requires post-push deployment check on real public URL |
| Mobile Player / QR / room-code join | **SOURCE PASS** | Host-required join/reconnect suites pass; physical HTTPS/P2P still required |
| Android APK build/install/upgrade | **NOT VERIFIED** | CI workflow updated; Android SDK/ADB and physical device required |
| iOS Safari rotation / audio / safe-area | **NOT VERIFIED** | Physical iPhone/iPad acceptance required |
| P2P over different networks | **NOT VERIFIED** | Test home/mobile hotspot/enterprise Wi-Fi; current ICE config has STUN, no TURN |
| FPS / thermal / DPR / safe-area | **NOT VERIFIED** | Measure on representative physical phones/tablets |

Recommended viewport coverage: 320×568, 360×800, 390×844, 430×932, 820×1180, 844×390, 932×430, 1280×720, 1920×1080 and 2560×1080.

**Important:** Inline Chromium runtime harness exercises the real renderer and canvas API, but does not replace testing the deployed website, Android WebView, real join handshake or physical device orientation.
