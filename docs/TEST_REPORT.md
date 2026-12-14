# รายงานการตรวจระบบ — ป่วนทะลุด่าน

**วันที่ตรวจ:** 14 ธันวาคม 2026  
**Android metadata:** `versionName 2.5.2` / `versionCode 30`  
**Build SHA-256:** `ce46ec42da28dc42585a02506d5648af8db7e0879791bef3602d249de06805e1`

## สถานะที่มีหลักฐาน

- Source เป็น Vanilla HTML/CSS/JavaScript และ Android WebView wrapper; เมนูเปิดใช้งาน 5 โหมด
- Dash มี 8 stages; mascot manifest มีตัวละคร 52 ตัว; AEIOU มีบอส 8 ตัว
- Build `python3 build.py` ผ่านและสร้างซ้ำได้ hash เดียวกัน
- JavaScript source ทุกโมดูลและ inline bundle ผ่าน `node --check`
- Regression suite **49 suites / 335 assertions PASS / 0 FAIL**
- Asset manifests มี 146 + 104 references ตรวจไม่พบไฟล์หาย; ไม่พบ path case collisions
- แก้ตำแหน่งบอส AEIOU จากหลังเส้นชัยให้มาอยู่ก่อนเส้นชัย โดยใช้ขอบภาพบอส responsive; จุด finish threshold และ gameplay ไม่เปลี่ยน
- Boss art 8/8 และ Dash backgrounds 8/8 ผ่าน asset acceptance suites
- Security, reconnect, Host-required User Join, lifecycle, audio, UI structure และ GitHub pipeline source tests ผ่านตาม scope ของ regression suites

## ข้อจำกัดของการตรวจรอบนี้

Chromium ถูก environment บล็อกการเปิดทั้ง local HTTP และ `file://` ด้วย `ERR_BLOCKED_BY_ADMINISTRATOR`; จึงไม่อ้างว่า Browser visual/E2E ผ่านจริง ส่วน Android APK compile/install, orientation, safe-area/thermal และ P2P ข้ามเครือข่ายยังต้องยืนยันบนอุปกรณ์จริง; โปรเจกต์ตั้ง STUN สาธารณะไว้ แต่ยังไม่มี TURN relay สำหรับเครือข่าย NAT ที่เข้มงวด

รายละเอียด: `QA/QA_REPORT_FULL_SYSTEM_VISUAL_REGRESSION_2026-12-14.md` และ `Handoff/REMAINING_WORK_TH.md`
