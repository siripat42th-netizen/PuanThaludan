> Historical artwork scale-up report. Its earlier 480px boss-size policy and pre-finish placement are superseded by the post-finish visual-envelope policy in release 2.5.7; see `QA_BOSS_LAYOUT_CROSS_PLATFORM_2026-12-14.md`.

# QA Report — Boss Artwork Scale-Up + Visual Integrity

**วันที่:** 14 ธันวาคม 2026  
**ผล Automated QA รอบล่าสุด:** **47/47 suites PASS · 308/308 assertions PASS · 0 FAIL**

## งานภาพที่เปลี่ยน

- อัปเดต sprite บอสครบ 8 ตัวที่ `assets/monsters/` เป็น PNG 1024×1024 RGBA โดยคงชื่อไฟล์และ registry เดิม
- ภาพแมวยักษ์ใช้ภาพตัวละครใหม่ที่มีรูปร่าง/เกราะใหญ่ขึ้นและโทนดุดันขึ้น
- ปลาหมึก มังกร ผีไทย นกฮูก หุ่นยนต์ แม่มดน้ำแข็ง และยักษ์ตาเดียวคงซิลูเอตหลักเดิมเพื่อรักษาอัตลักษณ์ของตัวละคร แต่ได้รับการอัปสเกล เพิ่มความคมชัด/คอนทราสต์ และแสงธาตุแบบนุ่มรอบตัว
- ภาพทั้ง 8 ถูกจัดวางให้อยู่ในกรอบโปร่งใส 1024×1024 โดยตรวจว่าขอบตัวละครไม่หลุด canvas และมุมทั้งสี่ยังโปร่งใส

## ปรับขนาดบอสในเกม

- ขนาดการวาดใหม่: 42% ของความกว้าง viewport บนมือถือ / 40% บน desktop
- เพดานขนาด: 256 px บนมือถือ / 480 px บน desktop พร้อมปรับตามความสูง viewport
- เพิ่ม safe bounds เผื่อการ lunge เพื่อป้องกันภาพบอส/เอฟเฟกต์ถูกตัดที่ขอบ
- เพิ่มวง aura พื้นสนามและ ground presence เพื่อให้ตัวบอสอ่านเป็นตัวใหญ่และมีน้ำหนักมากขึ้น
- ปรับขนาด/แสงของป้ายชื่อให้ยังอ่านง่าย
- แก้ตำแหน่งบอสให้อยู่ก่อนเส้นชัย โดยคำนวณจากขอบ sprite จริงและเว้นระยะ responsive อย่างน้อย 2.4% ของความกว้างสนามหรือ 8/12 px
- Reduced Motion และ Low FX paths ยังคงอยู่

## Visual asset integrity

- 8/8 ไฟล์เปิดอ่านได้
- 8/8 มีขนาด 1024×1024 และโหมด RGBA
- 8/8 ไม่มี EXIF metadata
- 8/8 มุมทั้งสี่ยังโปร่งใส
- 8/8 มี alpha bounding box ครบถ้วนภายใน canvas
- Contact sheet: `QA/boss_artwork_redesign_contact_sheet.jpg`

## ขอบเขตการเปลี่ยนแปลง

เปลี่ยนเฉพาะภาพใน `assets/monsters/`, การวาดบอสใน `src/render/renderer.js`, ไฟล์ build `index.html`, ชุดทดสอบ และเอกสาร QA/Changelog เท่านั้น ไม่แก้กติกา movement, collision, timing, score, bot behavior หรือ network gameplay

## ผลการตรวจระบบรอบสุดท้าย

- Regression: **47 suites / 308 assertions PASS, 0 FAIL**
- `node --check` สำหรับ JavaScript ทุกไฟล์: PASS
- `python3 build.py` สองรอบได้ SHA-256 ตรงกัน: `9be0c03897b4650bb1ffabad83be343b7f4a923bf862786a5d89db4754478c62`
- Gameplay logic comparison against previous ZIP: `src/games/dash.js`, scoring, loop และ network modules unchanged

## ข้อจำกัดที่ยังต้องยืนยัน

- Browser visual/runtime E2E: NOT VERIFIED (Chromium ถูกบล็อกทั้ง localhost และ file URL)
- Android APK compile/install และ physical-device testing: NOT VERIFIED (ไม่มี Android SDK/ADB)
- Frame time / thermal behavior และ P2P ข้ามเครือข่ายจริง: NOT VERIFIED

