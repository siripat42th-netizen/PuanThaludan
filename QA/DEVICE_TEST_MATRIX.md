# DEVICE & RUNTIME TEST MATRIX — v1.2.10

| Test Area | Environment | Status | Notes |
|---|---|---|---|
| Deterministic Build + 22 Automated Suites (160 checks) | Sandbox CI | **PASS** | See `QA/TEST_RUN_LOG.txt` |
| Desktop Host (6 modes, Party flow, Practice Mode, Chat, Bots) | Desktop Chrome/Edge | **NOT VERIFIED** | Pending manual runtime capture |
| Mobile Player (QR/manual join, 116 chars, MOBA landscape, Audio) | Android Chrome (HTTPS) | **NOT VERIFIED** | Pending physical device E2E |
| Mobile Player (iOS Safari audio unlock, rotation, safe area) | iOS Safari (HTTPS) | **NOT VERIFIED** | Pending physical device E2E |
| Android APK Fresh Install & Upgrade over v1.2.4 (vc 16 -> vc 22) | Physical Android Phone/Tablet | **NOT VERIFIED** | Run `build-apk.yml` on GitHub Actions first |
| Viewport Runtime Screenshots | Real Browser | **BLOCKED** | Headless browser not available in sandbox |
