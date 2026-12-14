# QA Report — Full System & Visual Regression

**วันที่ตรวจ:** 14 ธันวาคม 2026  
**โปรเจกต์:** ป่วนทะลุด่าน (PuanThaluDan / MAD DASH)  
**Android metadata:** `versionName 2.5.1` / `versionCode 29`

## 1. จุดผิดปกติที่พบและแก้ไข

พบว่า renderer วางบอส AEIOU ที่ `x = 0.88` ของสนาม ขณะที่เส้นชัยอยู่ที่ `x = 0.76` ทำให้ภาพบอสอยู่เลยเส้นชัยไปด้านหลัง ไม่ตรงกับลำดับฉากที่ควรให้ผู้เล่นพบกับบอสก่อนถึงเส้นชัย

แก้เฉพาะ `src/render/renderer.js` โดยคำนวณตำแหน่งศูนย์กลางจากขนาดภาพบอสจริงใน viewport และระยะเผื่อแบบ responsive ให้ขอบขวาของ sprite อยู่ก่อนเส้นชัยโดยมีช่องว่างอย่างน้อย `max(8/12 px, 2.4% ของความกว้างสนาม)` ทั้งนี้ขนาด sprite มือถือ/เดสก์ท็อปยังใช้สเกล responsive เดิม

**ไม่เปลี่ยน** จุดตัดสินผู้ชนะ `finishX = 0.76`, การเคลื่อนที่, ระยะเวลา, การลงโทษ, การคัดออก, คะแนน หรือ AI/Bot ของ AEIOU และไม่เปลี่ยนกติกาหลัก/คะแนนของ Dash; มีการปรับเฉพาะกลไกเตรียมฉากและความปลอดภัยของ callback ตามหัวข้อเพิ่มเติมด้านล่าง

### เพิ่มเติม: อาการค้างระหว่างเปลี่ยนฉากตะลุยด่าน 8 ด่าน

ตรวจพบความเสี่ยงใน code path ว่าการโหลดไฟล์ภาพเสร็จยังไม่ยืนยันว่า Browser ถอดรหัสภาพเสร็จก่อนวาดเฟรมแรก และการ fetch/decode เพลงฉากถัดไปอาจทำงานพร้อมกันช่วงเปลี่ยนฉาก จึงเพิ่มการเตรียมภาพ/เพลงล่วงหน้า, `Image.decode()`, phase `loading`, watchdog 1.6 วินาที และ transition token สำหรับยกเลิก callback เก่า พร้อมส่ง `nextStageId` ให้ Player/Mobile เตรียมฉากถัดไปด้วย รายละเอียดอยู่ใน `QA/QA_REPORT_DASH_TRANSITION_SMOOTHNESS_2026-12-14.md`

ประเด็นนี้เป็นความเสี่ยงที่ระบุจากซอร์สและมี automated simulation รองรับ แต่ยังไม่สามารถยืนยันว่าเป็นสาเหตุเดียวกับอาการค้างบนอุปกรณ์จริงได้

## 2. ขอบเขตการตรวจ

- ตรวจโครงสร้างและ build pipeline ของ Vanilla HTML/CSS/JavaScript และ Android WebView wrapper
- ตรวจการเรียกใช้ asset manifest และไฟล์สื่อที่อ้างอิง
- ตรวจ JavaScript source ทุกโมดูลและ JavaScript bundle ที่ build แล้วด้วย `node --check`
- ตรวจ regression ด้าน UI, viewport/safe-area, โหมดเกม, scoring, multiplayer/security, reconnect, audio, artwork, VFX, GitHub workflows และการเปลี่ยนฉาก Dash 8 ด่าน
- ตรวจความสอดคล้องของหน้า GitHub Pages/APK workflow, ไฟล์ `.nojekyll`, manifests และ Android XML
- เพิ่ม regression suite สำหรับตำแหน่งบอสเทียบเส้นชัย (8 viewport combinations) และการเตรียม/เปลี่ยนฉาก Dash ครบ 8 ด่าน

## 3. ผลตรวจอัตโนมัติ

- **48 suites / 315 assertions PASS / 0 FAIL**
- JavaScript source syntax: PASS ทุกไฟล์ใน `src/`
- Built inline JavaScript syntax: PASS
- Reproducible build: PASS; สร้างซ้ำสองครั้งได้ SHA-256 เดียวกัน
- Boss artwork: 8/8 ไฟล์ valid PNG 1024×1024 RGBA; ตรวจ alpha/canvas metadata ผ่าน
- Dash background manifest: 8/8 ด่านเชื่อมโยงภาพฉากและ asset loader ครบ
- Asset manifests: ตรวจพบ asset references 146 รายการใน `assets/asset-manifest.json` และ 104 รายการใน mascot manifest; ไม่พบไฟล์หาย
- Case-insensitive path collisions: 0
- Android manifest XML: โครงสร้าง XML อ่านได้

SHA-256 ของ `index.html` หลัง build: `8c58cccefd4d61edcf0f73fac712d2430156b52eae614f1c82bd99f6d9339ede`

## 4. ข้อจำกัดที่ยังไม่ถือว่าผ่าน

- **Browser visual/E2E: NOT VERIFIED.** ลองเปิดทั้ง local HTTP และ `file://` ด้วย Chromium แล้ว แต่ environment ตอบ `ERR_BLOCKED_BY_ADMINISTRATOR` ก่อนหน้าเว็บโหลด จึงยังยืนยันการจัดวางจริง, การคลิก, keyboard, touch, safe-area, rotation, DPR และ frame rate จาก browser ไม่ได้
- **Android APK/device: NOT VERIFIED.** Environment นี้ไม่มี Android SDK/ADB จึงไม่ได้ compile/install APK หรือทดสอบการหมุนจอบนอุปกรณ์จริง
- **P2P across networks: NOT VERIFIED.** ชุดทดสอบตรวจโค้ดและ lifecycle ผ่าน แต่ยังไม่ได้เชื่อมมือถือ/คอมพิวเตอร์จริงผ่านเครือข่ายต่างชนิด; network ที่บล็อก UDP/P2P อาจยังต้องใช้ TURN relay
- **Security scope:** source regression ผ่าน ไม่ใช่การทดสอบ penetration test หรือการรับรองความปลอดภัยของ static hosting

## 5. งานที่ต้องยืนยันก่อนเผยแพร่

1. รัน GitHub Actions `CI Build & Regression Tests` และ `Build Android APK` กับ commit/ZIP ใหม่นี้
2. เปิด Pages ที่ deploy แล้วทดสอบ Host และ Player แยกกันบน Chrome/Edge และ Android Chrome
3. ตรวจ viewport 360×800, 390×844, 430×932, 844×390, 932×430 และ 820×1180 รวมทั้งเปิด drawer, modal, keyboard และ safe-area
4. เล่น AEIOU ทั้ง 8 บอสเพื่อยืนยันว่าบอสอยู่ก่อนเส้นชัยบนอุปกรณ์จริง และผู้เล่น/เส้นชัยไม่ถูกบัง
5. เล่น Dash ครบ 8 ด่านบน Host และ Player พร้อมกัน ตรวจว่าทุกการเปลี่ยนฉากไม่ค้าง ภาพ/เพลงพร้อม และ timer เริ่มถูกต้อง
6. ทดสอบ P2P, QR/room code, join/rejoin, pause/resume และ audio permissions ผ่านเครือข่ายต่างชนิด
7. ติดตั้ง QA-debug APK บนอุปกรณ์ Android จริง ตรวจ orientation, background/foreground และ upgrade installation

## 6. ข้อสังเกตที่ยังเปิดไว้

- Android Gradle ใช้ `2.5.1` / code `29` แต่ media manifests ระบุ `2.5.2`; คงค่าเดิมไว้เพราะยังไม่ยืนยันว่า manifest version เป็น app release version เดียวกัน ไม่ปรับเลขรุ่นโดยคาดเดา
- มี character asset จริง 52 ตัว; เป้าหมาย 116 ตัวใน metadata เก่ายังไม่ครบ
- GitHub Pages เป็น static hosting; Host UI Gate เป็นเพียงการกั้นหน้า UI ไม่ใช่ authentication ฝั่ง server
