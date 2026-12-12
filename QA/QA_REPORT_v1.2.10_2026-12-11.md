> **SUPERSEDED:** This is the historical v1.2.10 report. Current v2.2.0 hotfix QA is in `QA/PIPELINE_FIX_AUDIT_2026-12-12_TH.md` and `docs/TEST_REPORT.md`.

# QA REPORT — ป่วนทะลุด่าน (MAD DASH) v1.2.10 (2026-12-11)

- **Release Status:** **NOT RELEASE READY YET** (Automated gates 100% PASS; Real-device E2E, Runtime Screenshots & Android APK install/upgrade pending physical devices)
- **Built `index.html` SHA-256:** `e8a850fa9ab6b2d81a1cc23e72c70dccc2d1a08c202f45d622db7b68eddb2e9d`
- **Baseline `Source/index.html` SHA-256:** `353d482e079849b4cd55158c48671622ebb4a63a55db6649517826e492787fc1` (untouched)
- **Automated Verification:** **22 suites / 160 PASS / 0 FAIL** (see `QA/TEST_RUN_LOG.txt`)

## Release Blockers Closed in This Delivery
1. **APK Version & Metadata Alignment (Sprint 0):** `android/app/build.gradle` updated to `versionName "1.2.10"`, `versionCode 22`; `build-apk.yml`, `README.md`, `docs/BUILD_INFO.txt`, `Handoff/BUILD_INFO.txt` aligned and enforced by `run_v1210_release_blockers_suite.py`.
2. **Host UI Gate Trust Boundary (Sprint 0):** Static-site limitation documented honestly as Host UI Gate / casual deterrent (not server-side auth).
3. **PAT & Supply-Chain Protection (Sprint 0):** Removed `localStorage` PAT persistence — strictly in-memory session-only token with legacy purge; `android:allowBackup="false"`; `crossorigin="anonymous"` + `referrerpolicy="no-referrer"` on pinned CDN scripts.
4. **CI Release Gate (Sprint 1):** Created `.github/workflows/reusable-verify.yml` and gated BOTH `deploy-pages.yml` and `build-apk.yml` so zero artifacts publish on test failure.
5. **Production Build Track (Sprint 3):** Separated `PuanThaluDan_v1.2.10_QA-debug.apk` and optional `PuanThaluDan_v1.2.10_Release-signed.apk` via GitHub Secrets.
6. **6 New HERO Characters Added:** `char_111`..`char_116` (200×224 RGBA bodies + 128×128 RGBA portraits, zero EXIF) integrated into `HERO` (หมวดผู้กล้า, total 116 characters).
