# Device & Runtime Test Matrix — 14 ธันวาคม 2026

| Test Area | Status | Evidence / Remaining action |
|---|---|---|
| Build + source syntax | **PASS** | Deterministic `build.py`, all source JS and built bundle syntax |
| Regression | **PASS** | 49 suites / 335 assertions / 0 failures |
| Boss position before AEIOU finish line | **SOURCE PASS** | Geometry suite: 8 viewport combinations; still needs live visual confirmation |
| Manifest assets | **PASS** | 146 asset-manifest refs + 104 mascot-manifest refs; zero missing files |
| Desktop Host in real browser | **NOT VERIFIED** | Chromium navigation blocked by environment; capture after deploy |
| Mobile Player / QR / room-code join | **NOT VERIFIED** | Test on Android Chrome HTTPS, including reconnect |
| iOS Safari rotation / audio / safe-area | **NOT VERIFIED** | Physical iPhone/iPad acceptance required |
| Android APK compile/install/upgrade | **NOT VERIFIED** | Run GitHub Actions build, then install QA-debug APK on device |
| P2P over different networks | **NOT VERIFIED** | Test home/mobile hotspot/enterprise Wi-Fi; TURN not configured |
| FPS / thermal / DPR / safe-area | **NOT VERIFIED** | Measure on representative physical phone/tablet |

Recommended viewport coverage: 360×800, 390×844, 430×932, 844×390, 932×430 and 820×1180. Check Launcher, Host drawer, each active game mode, Player join/controller, modals, keyboard, browser bars and safe areas.


**Network limitation:** PeerJS signaling and STUN-based ICE traversal are covered by source-level tests only; physical cross-network P2P and TURN relay behavior are not verified in this environment.
