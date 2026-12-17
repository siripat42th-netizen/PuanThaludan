> Historical baseline report for release 2.5.3. Current 2.5.7 boss post-finish regression results are in `QA/QA_BOSS_LAYOUT_CROSS_PLATFORM_2026-12-14.md` and `QA/current_v257_regression_summary.txt`.

# QA Report — Full System & Visual Regression (v2.5.3)

**วันที่ตรวจ:** 14 ธันวาคม 2026  
**Android metadata:** `versionName 2.5.3` / `versionCode 31`

## 1. AEIOU Boss Layout Hotfix

แก้ปัญหาขนาดและตำแหน่งบอสไม่สัมพันธ์กันระหว่าง Host Web, Android APK และ User Join: รวมสูตรขนาดเป็น `min(0.36 × viewport width, 0.76 × viewport height, 480 px)` และวางจุดกึ่งกลางบอสที่แนวเส้นชัย `x=0.76` ทำให้ภาพบอสคร่อมเส้นชัยแทนการอยู่ก่อนเส้นชัยทั้งตัว

Renderer สำรองพื้นที่สำหรับสเกลโจมตี+Enrage สูงสุด 1.1236× และระยะปลอดภัยจากขอบสนาม ไม่เปลี่ยน finish threshold, movement, scoring, collision, timing, bots หรือ network protocol

## 2. การตรวจทั้งสามแพลตฟอร์ม

- GitHub Pages Host: ใช้ `resizeStage()` และ `renderWorldToCanvas()`
- Android APK: WebView โหลด `index.html` ที่ GitHub Actions สร้างด้วย `build.py` แล้วคัดลอกเข้า `android/app/src/main/assets/www/`
- User Join: รับ Live Frame, decode state และเรียก `renderWorldToCanvas()` บน `mLiveCanvas`
- ทั้งสามใช้ source renderer กลางเดียวกัน; แก้ mobile-specific boss size override เพื่อให้ geometry ตรงกันเมื่อ viewport เท่ากัน

## 3. ผลตรวจอัตโนมัติ

- **49 suites / 336 assertions PASS / 0 FAIL**
- Boss layout suite: 9 PASS / 0 FAIL
- Geometry: 10 viewport combinations ครอบคลุม portrait, landscape, tablet, desktop และ superwide
- JavaScript source และ generated inline bundle syntax: PASS
- Inline Chromium canvas runtime harness เรียก Renderer จริงในขนาดหน้าจอตัวอย่าง: PASS
- Asset manifests: 146 + 104 references; ไม่มี missing file / path case collision
- Deterministic build: PASS; SHA-256 `a2acdfad6fbcf6623c8b30768aec770a15f7cf06ff8ffb3fa6258bb27b9ea852`

## 4. ข้อจำกัดที่ยังไม่ถือว่าผ่าน

- Deployed GitHub Pages browser E2E และ real PeerJS join ยังต้องทดสอบจาก public URL/อุปกรณ์จริง
- Android APK compile/install/upgrade และ native WebView visual acceptance ยังไม่ได้ยืนยัน เพราะ environment ไม่มี Android SDK/ADB
- P2P ข้ามเครือข่ายและ TURN relay ยังไม่ได้ทดสอบจริง; ICE config ปัจจุบันมี public STUN เท่านั้น
- iOS Safari orientation lock, safe-area และ audio permission ต้องทดสอบบนอุปกรณ์จริง

ดู `QA/QA_BOSS_LAYOUT_CROSS_PLATFORM_2026-12-14.md` และ `QA/DEVICE_TEST_MATRIX.md` สำหรับขอบเขต/ข้อจำกัดฉบับเต็ม
