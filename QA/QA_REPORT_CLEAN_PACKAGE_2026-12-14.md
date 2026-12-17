> Historical baseline report for release 2.5.3. The current package is 2.5.7; see `QA/QA_BOSS_LAYOUT_CROSS_PLATFORM_2026-12-14.md` and `docs/TEST_REPORT.md` for current boss geometry and release metadata.

# QA Summary — Clean PuanThaluDan Package

**Date:** 2026-12-14

## Scope

This delivery contains only PuanThaluDan project files needed to build, test and publish the application.

## Current source facts

- Five active menu modes: Stage, Dance, AEIOU, Trivia Elimination and Dash.
- Dash stage catalog: 8 entries.
- Mascot manifest: 52 entries with body sprites and portraits.
- Android app metadata: `versionName 2.5.3`, `versionCode 31`.
- Host page access code configured as SHA-256 for `005162`.
- Standalone Hostless User Join is disabled; User must wait for the live Host.

## Checks performed for this package

- `python3 build.py`: PASS; deterministic `index.html` SHA-256 `a2acdfad6fbcf6623c8b30768aec770a15f7cf06ff8ffb3fa6258bb27b9ea852`.
- JavaScript syntax: 25 source files and 1 generated inline script block PASS with `node --check`.
- Regression: **49 suites / 336 assertions PASS / 0 FAIL**.
- Join-specific suite: **20 checks PASS / 0 FAIL**; reconnect suite: **10 checks PASS / 0 FAIL**.
- Asset references: 146 asset-manifest refs + 104 mascot-manifest refs, no missing files; case-collision check passed.
- Android build workflow and Pages workflow are present; actual GitHub Actions run remains a publish-side verification step.

## Not verified in this environment

- Browser E2E and real PeerJS/STUN multiplayer across physical devices.
- Android APK compilation and installation on a physical device.
- iOS Safari acceptance, real-device rotation and performance.
- TURN relay; current ICE configuration contains public STUN servers only.

See `QA/QA_USER_JOIN_HOST_REQUIRED_2026-12-14.md`, `QA/DEVICE_TEST_MATRIX.md` and `Handoff/REMAINING_WORK_TH.md` for current limitations.


## AEIOU Cross-platform Boss Hotfix

ดู `QA/QA_BOSS_LAYOUT_CROSS_PLATFORM_2026-12-14.md`: shared renderer/geometry ผ่าน 9 checks และ 10 viewport combinations; deployed browser E2E และ APK device acceptance ยังไม่ verified.
