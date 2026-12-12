# ภาพอ้างอิง UI/UX — v2.2.0 Hotfix (12 ธันวาคม 2026)

ไฟล์ภาพตัวอย่างที่แนบไว้สำหรับตรวจองค์ประกอบ UI บน viewport หลัก:

- `launcher_portrait_360x800_reference.png` — หน้า Entry/Launcher มือถือ Portrait ขนาดเล็ก
- `launcher_tablet_820x1180_reference.png` — หน้า Entry/Launcher บน Tablet
- `host_phone_360x800_reference.png` — เวที Host บนมือถือจอเล็ก
- `host_gate_landscape_932x430_reference.png` — modal ยืนยันสิทธิ์ Host ในจอ Landscape ความสูงสั้น

**ข้อจำกัด:** ภาพเหล่านี้เป็น reference captures จากรอบตรวจ visual ใน workspace ไม่ใช่หลักฐาน E2E ว่าทุก interaction ทำงานหลัง hotfix ล่าสุด การเปิด local page ผ่าน Chromium/Playwright ในรอบยืนยันนี้ถูก environment บล็อกด้วย `ERR_BLOCKED_BY_ADMINISTRATOR` จึงยังต้องตรวจซ้ำบน GitHub Pages และ Android/iOS จริง

รายการ viewport ที่ควรยืนยันต่อ: 360×800, 390×844, 430×932, 844×390, 932×430 และ 820×1180; ให้ตรวจหน้า Launcher, Host drawer, Host gameplay, Player join, modal/keyboard และ safe-area.
