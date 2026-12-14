# รายงานการตรวจระบบ — ป่วนทะลุด่าน

**วันที่ชุดส่งมอบ:** 14 ธันวาคม 2026  
**Android metadata:** `versionName 2.5.1` / `versionCode 29`  
**Build:** `python3 build.py` ผ่านและสร้างซ้ำได้ hash เดิม โดย SHA-256 `90fc6218027ff1e34ad495f83ff8c25317e79107ef3651341be9305453f71b81`

## สถานะที่มีหลักฐาน

- Source เป็น HTML/CSS/JavaScript แบบ Vanilla และ Android WebView wrapper
- เมนูมีโหมดที่เปิดใช้งาน 5 โหมด
- Dash มี stage catalog 8 รายการ
- Manifest มีมาสคอต 52 รายการ พร้อมภาพเต็มตัวและ portrait
- GitHub workflows มี reusable verification สำหรับ JavaScript, build และ regression suite
- Regression suite รอบส่งมอบนี้ผ่าน 45 suites / 288 assertions รวม Dash artwork acceptance 8 checks
- JavaScript source modules ทุกไฟล์ผ่าน `node --check`
- Dash artwork acceptance: 8 PASS / 0 FAIL; ตรวจรูปแบบภาพ, manifest, preload, viewport-aware render และการแยก hazard ออกจากพื้นหลัง
- Epic Boss + Dash Atmosphere VFX: 12 PASS / 0 FAIL; บอส 8 ตัวและบรรยากาศ 8 ด่าน; รวม regression 45 suites / 288 assertions ผ่าน
- Boss/Dash VFX เป็น renderer-only; ไม่เปลี่ยนเกมเพลย์, collision, timing, scoring หรือ networking; รองรับ Reduced Motion / Low FX

## ข้อจำกัดของการตรวจรอบนี้

การตรวจรอบนี้ครอบคลุม static/source regression และ browser navigation smoke attempt เท่านั้น ไม่ได้แทนการทดสอบ Browser E2E, P2P ข้ามอุปกรณ์ หรือ Android APK/device acceptance ซึ่งยังไม่ยืนยันใน environment นี้ (Chromium ถูกบล็อกเมื่อเปิด localhost; ไม่มี Android SDK/ADB)

รายละเอียดงานค้างอยู่ใน `Handoff/REMAINING_WORK_TH.md` และผลตรวจฉาก Dash อยู่ใน `docs/DASH_ARTWORK_ACCEPTANCE_TH.md`
