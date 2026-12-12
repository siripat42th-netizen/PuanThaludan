# 05 — Delivery Protocol

## 1. ทำงานแบบปลอดภัย

- สร้าง branch ใหม่ เช่น `uiux/premium-refinement-v1.2.1`
- ก่อนแก้ไขให้บันทึก baseline hash และผล tests
- แก้ source files ไม่ใช่แก้เฉพาะ generated `index.html`
- อย่าลบ/ย้าย assets เดิมเพียงเพื่อให้ ZIP เล็กลง
- ห้ามใช้ force push; ส่ง patch หรือ branch ให้เจ้าของตรวจ

## 2. Build และ regression

หลังแก้แต่ละ phase:

```bash
python3 build.py
node --check <built-inline-script.js>
for f in tests/run_*.py; do python3 "$f" || exit 1; done
```

หาก build หรือ test ใด fail ให้หยุดส่งมอบและรายงาน failure พร้อม root cause ห้ามแก้ test เพียงเพื่อให้ผ่านโดยไม่พิสูจน์ behavior

## 3. Screenshot naming

ใช้ชื่อไฟล์ที่สื่อ viewport และหน้าจอ เช่น:

- `host_desktop_1366x768.png`
- `host_tablet_1024x768.png`
- `host_mobile_390x844.png`
- `launcher_390x844.png`
- `player_join_390x844.png`
- `player_stage_390x844.png`
- `player_dance_844x390.png`
- `player_aeiou_390x844.png`
- `player_dash_844x390.png`
- `player_relic_390x844.png`
- `player_fair_390x844.png`
- `apk_tablet_landscape.png`

ระบุ browser/version หรือรุ่นอุปกรณ์ใน `SCREENSHOTS_README.md`

## 4. ZIP structure ที่ต้องส่งกลับ

```text
PuanThaluDan_v1.2.1_Premium_UIUX_QA.zip
├── index.html
├── src/
├── assets/
├── android/
├── .github/workflows/
├── QA/
│   ├── QA_AUDIT_<date>.md
│   ├── UIUX_CHANGELOG_<date>.md
│   └── screenshots/
├── Handoff/
│   └── IMPLEMENTATION_NOTES_<date>.md
└── docs/
    ├── BUILD_INFO.txt
    ├── TEST_REPORT.md
    └── KNOWN_ISSUES.md
```

## 5. Required final report fields

- Version / date / build SHA-256
- Files changed and reason per file
- Design decisions and trade-offs
- Screens tested and screenshot references
- Automated checks: total/pass/fail
- APK build/install: PASS / FAIL / NOT VERIFIED
- Browser visual E2E: PASS / FAIL / BLOCKED
- Device/network test: PASS / FAIL / NOT VERIFIED
- Known issues and follow-up tasks

Do not use terms such as “100% tested”, “all devices supported”, or “production-ready” unless there is evidence for the exact claim.
