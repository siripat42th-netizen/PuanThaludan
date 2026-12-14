# QA Summary — Clean PuanThaluDan Package

**Date:** 2026-12-14

## Scope

This delivery contains only PuanThaluDan project files needed to build, test and publish the application.

## Current source facts

- Five active menu modes: Stage, Dance, AEIOU, Trivia Elimination and Dash.
- Dash stage catalog: 8 entries.
- Mascot manifest: 52 entries with body sprites and portraits.
- Android app metadata: `versionName 2.5.2`, `versionCode 30`.
- Host page access code configured as SHA-256 for `005162`.
- Standalone Hostless User Join is disabled; User must wait for the live Host.

## Checks performed for this package

- `python3 build.py`: PASS; deterministic `index.html` SHA-256 `ce46ec42da28dc42585a02506d5648af8db7e0879791bef3602d249de06805e1`.
- JavaScript syntax: 25 source files and 2 generated inline script blocks PASS with `node --check`.
- Regression: **49 suites / 335 assertions PASS / 0 FAIL**.
- Join-specific suite: **20 checks PASS / 0 FAIL**; reconnect suite: **10 checks PASS / 0 FAIL**.
- Asset references: 146 asset-manifest refs + 104 mascot-manifest refs, no missing files; case-collision check passed.
- Android build workflow and Pages workflow are present; actual GitHub Actions run remains a publish-side verification step.

## Not verified in this environment

- Browser E2E and real PeerJS/STUN multiplayer across physical devices.
- Android APK compilation and installation on a physical device.
- iOS Safari acceptance, real-device rotation and performance.
- TURN relay; current ICE configuration contains public STUN servers only.

See `QA/QA_USER_JOIN_HOST_REQUIRED_2026-12-14.md`, `QA/DEVICE_TEST_MATRIX.md` and `Handoff/REMAINING_WORK_TH.md` for current limitations.
