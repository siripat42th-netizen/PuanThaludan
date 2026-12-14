# รายงานการตรวจระบบ — ป่วนทะลุด่าน

**วันที่ตรวจ:** 14 ธันวาคม 2026  
**Android metadata:** `versionName 2.5.1` / `versionCode 29`  
**Build SHA-256:** `9be0c03897b4650bb1ffabad83be343b7f4a923bf862786a5d89db4754478c62`

## สถานะที่มีหลักฐาน

- Source เป็น Vanilla HTML/CSS/JavaScript และ Android WebView wrapper; เมนูเปิดใช้งาน 5 โหมด
- Dash มี 8 stages; mascot manifest มีตัวละคร 52 ตัว; AEIOU มีบอส 8 ตัว
- Build `python3 build.py` ผ่านและสร้างซ้ำได้ hash เดียวกัน
- JavaScript source ทุกโมดูลและ inline bundle ผ่าน `node --check`
- Regression suite **47 suites / 308 assertions PASS / 0 FAIL**
- Asset manifests มี 146 + 104 references ตรวจไม่พบไฟล์หาย; ไม่พบ path case collisions
- แก้ตำแหน่งบอส AEIOU จากหลังเส้นชัยให้มาอยู่ก่อนเส้นชัย โดยใช้ขอบภาพบอส responsive; จุด finish threshold และ gameplay ไม่เปลี่ยน
- Boss art 8/8 และ Dash backgrounds 8/8 ผ่าน asset acceptance suites
- Security, reconnect, lifecycle, audio, UI structure และ GitHub pipeline source tests ผ่านตาม scope ของ regression suites

## ข้อจำกัดของการตรวจรอบนี้

Chromium ถูก environment บล็อกการเปิดทั้ง local HTTP และ `file://` ด้วย `ERR_BLOCKED_BY_ADMINISTRATOR`; จึงไม่อ้างว่า Browser visual/E2E ผ่านจริง ส่วน Android APK compile/install, orientation, safe-area/thermal และ P2P ข้ามเครือข่ายยังต้องยืนยันบน CI/อุปกรณ์จริง

รายละเอียด: `QA/QA_REPORT_FULL_SYSTEM_VISUAL_REGRESSION_2026-12-14.md` และ `Handoff/REMAINING_WORK_TH.md`
