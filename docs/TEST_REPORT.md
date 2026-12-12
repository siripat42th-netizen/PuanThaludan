# TEST REPORT — ป่วนทะลุด่าน (MAD DASH) v2.2.0 — Hotfix 2026-12-12

- **Date:** 2026-12-12
- **Android metadata:** `versionName 2.2.0` / `versionCode 25`
- **Build:** `python3 build.py` — PASS
- **Built `index.html` SHA-256:** `6d007a847e5e1918e6fbacb76d74dcb5e7e6f862db21f8c5af3eb137bd26cfd5`
- **Source baseline SHA-256:** `353d482e079849b4cd55158c48671622ebb4a63a55db6649517826e492787fc1` (unchanged)
- **JavaScript syntax:** 25/25 source modules PASS; one built inline script PASS.
- **Automated regression:** **26 suites / 189 PASS / 0 FAIL**. See `QA/TEST_RUN_LOG_2026-12-12_TH.txt`.
- **GitHub workflow YAML:** 4/4 files parse successfully.
- **Known reproduced blocker in original ZIP:** duplicate `else` in `src/games/aeiou.js`, producing `SyntaxError: Unexpected token 'else'` in the generated inline bundle. Fixed in this package.
- **Git upload:** uploader now preserves remote Git history, prunes only obsolete workflow YAML files absent from this package, and never force-pushes.
- **UI/UX:** short-landscape launcher compact rules added; screenshots in `QA/screenshots/` are reference captures, not a complete post-hotfix E2E matrix.
- **Browser runtime E2E:** **BLOCKED** by environment policy (`ERR_BLOCKED_BY_ADMINISTRATOR` on local browser navigation).
- **Android APK compile / install:** **NOT VERIFIED**; no Android SDK or Gradle executable is available locally. GitHub Actions `assembleDebug` and physical-device install remain required.
- **Live multiplayer / P2P:** **NOT VERIFIED** on a real network / multiple devices.

See `QA/PIPELINE_FIX_AUDIT_2026-12-12_TH.md` for root-cause detail, changes, remaining limitations and upload instructions.
