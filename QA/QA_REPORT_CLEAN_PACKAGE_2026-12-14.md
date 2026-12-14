# QA Summary — Clean PuanThaluDan Package

**Date:** 2026-12-14

## Scope

This package contains only PuanThaluDan project files. Separate project archives, unrelated Prompts, third-party project handoffs, old prototype bundles and obsolete QA archives have been removed.

## Current source facts

- Five active menu modes: Stage, Dance, AEIOU, Trivia Elimination and Dash.
- Dash stage catalog: 8 entries.
- Mascot manifest: 52 entries with 52 body sprites and 52 portraits.
- Android app metadata: `versionName 2.5.1`, `versionCode 29`.
- Media manifests currently identify version `2.5.2`; this mismatch is listed as an outstanding release task.

## Checks performed for this package

- `python3 build.py`: PASS; generated `index.html` matches the recorded reproducible output hash in `docs/BUILD_INFO.txt`.
- Current roster and Dash-stage counts: checked against both manifests and source constants.
- Package paths: checked for removed Source, Prompt and unrelated project handoff folders.
- JavaScript syntax and regression suites: run by GitHub Actions before deployment; historical report records 43 suites / 268 assertions PASS. A fresh full-suite rerun during this packaging pass exceeded the execution time limit, so this report does not claim a new complete pass.

## Not verified in this environment

- Browser E2E and real PeerJS/STUN multiplayer across physical devices.
- Android APK compilation and installation on a physical device.
- iOS Safari acceptance, real-device rotation and performance.
- Visual acceptance of the outstanding 8-stage art redesign.

See `Handoff/REMAINING_WORK_TH.md` for the remaining release gates.
