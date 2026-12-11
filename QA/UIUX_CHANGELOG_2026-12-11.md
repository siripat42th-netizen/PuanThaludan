# UI/UX Refinement Changelog — v1.2.1 (2026-12-11)

| ไฟล์ที่แก้ไข | เหตุผลการแก้ไข |
|---|---|
| `src/styles/main.css` | ปรับลำดับความสำคัญปุ่ม 4 ระดับ ลดเงาซ้อนและ bevel สร้าง Host compact sheet สำหรับมือถือ/แท็บเล็ต ปรับเมนูเพิ่มเติมฝั่งผู้เล่น และปรับโหมดแนวนอน |
| `src/templates/body.html` | เพิ่มแถบเริ่มเกมด้านล่างและแผงเลื่อนขึ้น (`#hostControlsSheet`) สำหรับ Host มือถือ, เพิ่ม backdrop รายชื่อ, จัดลำดับ Launcher |
| `src/ui/host-ui.js` | เพิ่ม `toggleHostControlSheet()`, `toggleBotToolbar()`, `syncHostQuickStartBtn()` และป้องกันการเปิด Host ซ้ำ |
| `src/ui/mobile-controller.js` | จัดหัวจอมือถือเหลือชื่อ/คะแนน/ป้ายสถานะเชื่อม+ข้อความ และย้าย กติกา/เพลง/สั่น/ออก เข้าเมนู “⋯ เพิ่มเติม” พร้อมปุ่มเข้าห้องติดขอบล่าง |
| `src/main.js` | เพิ่ม `resolveInitialRoute()` อ่าน `?apk=1` ตั้งแต่ก่อนเริ่มหน้าเว็บ รองรับ APK บนแท็บเล็ตและแนวนอน (>680px) |
| `android/app/src/main/java/com/puanthaludan/maddash/MainActivity.java` | โหลด `index.html?apk=1` ก่อน bootstrap |
| `android/app/build.gradle`, `.github/workflows/build-apk.yml` | ปรับเลขเวอร์ชันเป็น `1.2.1` (versionCode 13) |
| `build.py` | ลบ `maximum-scale=1.0, user-scalable=no` เพื่อรองรับการซูมอ่าน |
| `FORCE_UP_GITHUB.bat`, `force_up_github.sh` | เปลี่ยนเป็น `git push -u origin main` แบบปลอดภัย หยุดทันทีหาก `build.py` พลาด และตรวจประวัติคลังปลายทางก่อนส่ง |
| `src/core/constants.js` | ปรับเฉพาะ `APP_VERSION` เป็น `'1.2.1-premium-uiux'` |
| `docs/*`, `QA/*`, `Handoff/IMPLEMENTATION_NOTES_2026-12-11.md`, `README.md` | อัปเดตเอกสารให้ตรงกับ v1.2.1 และแก้ชื่อไฟล์คู่มือภาษาไทยที่เพี้ยน |
