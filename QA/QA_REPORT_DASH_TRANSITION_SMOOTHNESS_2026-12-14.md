# QA Report — Dash 8-Stage Scene Transition Freeze Fix

**วันที่ตรวจ:** 14 ธันวาคม 2026  
**โปรเจกต์:** ป่วนทะลุด่าน (PuanThaluDan / MAD DASH)  
**โหมดที่แก้:** ตะลุยด่าน (Dash) — ลำดับ 8 ฉาก  
**Android metadata:** `versionName 2.5.1` / `versionCode 29` (คงเดิม)

## 1. อาการและสิ่งที่พบจากการตรวจโค้ด

ผู้ใช้รายงานว่าเกมมีอาการค้างระหว่างเปลี่ยนฉากในโหมดตะลุยด่าน 8 ด่าน

จากการตรวจเส้นทางเปลี่ยนฉาก พบความเสี่ยงที่สอดคล้องกับอาการ 2 ประการ:

1. การโหลดภาพฉากเดิมยืนยันเพียงว่าไฟล์ภาพโหลดเสร็จ (`load` event) แต่ยังไม่ได้ยืนยันการถอดรหัสภาพ (`Image.decode()`) ก่อนเปลี่ยนไปวาดฉากใหม่ จึงอาจเกิดงาน decode หนักในเฟรมแรกหลังเปลี่ยนฉาก
2. เพลงประกอบของฉากถัดไปอาจเริ่ม fetch/decode ในช่วงเปลี่ยนฉากเดียวกัน ทำให้เกิดงานโหลดภาพและเสียงพร้อมกัน

ประเด็นเหล่านี้เป็นความเสี่ยงที่พบจากซอร์สและแก้ไขแล้ว แต่ยังไม่สามารถยืนยันว่าเป็นสาเหตุเดียวกันกับอาการบนอุปกรณ์ของผู้ใช้ เพราะ environment นี้ไม่มีการทดสอบ Browser/Android จริง

## 2. การแก้ไข

- เพิ่ม `AssetLoader.prepareDashStage(stageId)` เพื่อรอภาพพร้อมและเรียก `Image.decode()` ก่อนใช้ฉาก พร้อม cache Promise ของ decode เพื่อลดการถอดรหัสซ้ำ
- เตรียมภาพและเพลงของฉากถัดไปล่วงหน้าระหว่างฉากปัจจุบัน (`prepareDashNextStageAssets`)
- เพิ่ม phase `loading` ระหว่างเปลี่ยนฉาก ป้องกัน `updateDash()` ทำงานกับฉากที่ยังไม่พร้อม และป้องกันการตั้งค่าฉากซ้ำ
- เพิ่ม watchdog 1.6 วินาที เพื่อไม่ให้เกมติดอยู่ใน loading ไม่สิ้นสุดเมื่อไฟล์ภาพเสีย/โหลดไม่สำเร็จ/Promise ไม่ resolve; กรณีภาพไม่พร้อม renderer ยังคงใช้ fallback path ที่มีอยู่
- เพิ่ม transition token และยกเลิก timeout/callback เก่าเมื่อหยุดหรือจบเกม เพื่อป้องกัน callback เก่ากลับมาเปิดฉากใหม่โดยไม่ตั้งใจ
- ส่ง `nextStageId` ไปยัง Player/Mobile เพื่อเตรียมภาพและเพลงฉากถัดไปบนฝั่งผู้เล่นด้วย
- ไม่เปลี่ยนลำดับด่าน, เวลาเล่นต่อด่าน, จุดจบ/เงื่อนไขชนะ, การชน, คะแนน หรือกติกาหลักของ Dash

## 3. ไฟล์ซอร์สที่เกี่ยวข้อง

- `src/assets/asset-loader.js`
- `src/games/dash.js`
- `src/core/state.js`
- `src/core/audio.js`
- `src/network/peer-adapter.js`
- `src/ui/mobile-controller.js`
- `tests/run_dash_transition_smoothness_suite.py`

## 4. ผลทดสอบอัตโนมัติ

- **48 test suites / 315 assertions PASS / 0 FAIL**
- Dash transition regression suite: **7 PASS / 0 FAIL**
- จำลองเส้นทาง intermission/loading/play ผ่านด่าน 1–8 ตามคิว และตรวจว่า timer/reset state ของแต่ละด่านกลับถูกต้อง
- จำลองภาพฉากที่ Promise ไม่ resolve: watchdog 1.6 วินาทีพาเกมออกจาก loading ได้
- จำลองการหยุดเกมขณะยังเตรียมฉาก: callback เก่าไม่สามารถเปิดเกมกลับได้
- ทดสอบ AssetLoader ด้วย Image mock: รอ `decode()` จริง และ reuse decoded image โดยไม่ decode ซ้ำ
- JavaScript source syntax: PASS ทุกไฟล์ใน `src/`
- Built inline JavaScript syntax: PASS
- Reproducible build: PASS; build ซ้ำได้ SHA-256 เดียวกัน

SHA-256 ของ `index.html`: `8c58cccefd4d61edcf0f73fac712d2430156b52eae614f1c82bd99f6d9339ede`

## 5. ข้อจำกัดและสิ่งที่ต้องยืนยันบนอุปกรณ์จริง

- **Browser visual/E2E: NOT VERIFIED.** Chromium ใน environment นี้ถูกบล็อกการเปิด Local (`ERR_BLOCKED_BY_ADMINISTRATOR`) จึงไม่ได้เล่นเกมผ่าน browser จริง
- **Android APK/device: NOT VERIFIED.** ไม่มี Android SDK/ADB ใน environment นี้ จึงไม่ได้ build/install หรือทดสอบบนโทรศัพท์จริง
- **Network/P2P: NOT VERIFIED on real devices.** การทดสอบนี้ตรวจ code path และ simulation เท่านั้น ยังไม่ได้ทดสอบ Host/Player พร้อมกันขณะเปลี่ยนฉากผ่านเครือข่ายจริง
- Watchdog ป้องกันการรอโหลดแบบไม่สิ้นสุด แต่ไม่ได้พิสูจน์ว่าเครื่องทุกระดับจะไม่มี frame drop เมื่อภาพหรือเสียงใช้เวลานานผิดปกติ

ก่อนใช้งานจริง ควร deploy ZIP นี้แล้วทดสอบเกมตะลุยด่านแบบ Host+Player ให้ครบ 8 ด่านบนโทรศัพท์ที่เคยเกิดอาการ โดยสังเกตช่วงเปลี่ยนฉาก, เพลง, timer และการ reconnect
