> **สถานะ:** เอกสารนี้เป็นประวัติการแก้รุ่น 2.5.6 ซึ่งวางบอสไว้ก่อนเส้นชัย; ข้อกำหนดดังกล่าวถูกแทนที่ด้วยรุ่น 2.5.7 ที่ย้ายบอสทั้ง 8 ตัวไปหลังเส้นชัย ดู `BOSS_POST_FINISH_PLACEMENT_2.5.7_TH.md`

# Handoff — AEIOU Boss Visual-Envelope Finish Clearance v2.5.6

## เป้าหมาย
บอสทุกตัวต้องอยู่ก่อนเส้นชัยอย่างชัดเจนบน Host Web, Android APK/WebView และ User Join โดยภาพ sprite, aura และวงเอฟเฟกต์หลักไม่กินเข้าไปในแนวเส้นชัย

## สิ่งที่แก้
- เพิ่ม `getAeiouBossLayout(w,h,isMobile)` ให้คำนวณขนาดและจุดศูนย์กลางจาก viewport ที่ใช้งานจริง
- กำหนดขอบเขตแนวนอนแบบอนุรักษ์นิยม `0.90 × bossSize` ครอบคลุมตัวภาพและออร่าหลัก
- ลดขนาดเป็น 25% width / 48% height / สูงสุด 320 px
- กันช่องว่างจากเส้นชัยอย่างน้อย 36 px หรือ 3% ของสนาม พร้อมเผื่อ warning shake, camera shake และ rasterization
- ส่ง `bossLayout.size` เข้า `drawGiantMonsterTo()` โดยตรง ไม่ให้คำนวณขนาดซ้ำคนละสูตร
- ปรับ safe clamp ให้ไม่ดันศูนย์กลางบอสกลับไปทางเส้นชัย
- วาด finish marker หลัง boss/VFX
- ใช้ Renderer ร่วมกันใน Host, APK WebView และ User Join; ไม่เปลี่ยน gameplay rules/score/finish threshold/network protocol

## การตรวจที่ทำจริง
- Production `renderWorldToCanvas()` ผ่าน Headless Chromium พร้อมภาพบอสและฉากจริง 8 ตัว × 7 viewport profiles × 2 phases = 112 scenarios; ทดสอบพิกเซล alpha จริงโดยวาด `drawGiantMonsterTo()` ลง Canvas โปร่งใส
- ทุก scenario ผ่าน; minimum sprite-quad clearance 74.91 px; minimum actual visible alpha-pixel clearance 48.60 px
- ใช้ screenshot preview จากสาม viewport profiles: Host Web landscape, Android APK landscape และ User Join wide mobile
- JavaScript source syntax, build reproducibility, archive integrity และ regression 49 suites / 339 assertions ผ่าน / 0 fail

## ยังไม่ได้ยืนยัน
- ยังไม่ได้ Push/Deploy GitHub Pages จริง
- ยังไม่ได้ compile/install APK บนอุปกรณ์ Android จริงใน environment นี้
- ยังไม่ได้ทดสอบ PeerJS ข้ามเครือข่ายจริง; ผู้ใช้ต้องทดสอบหลัง deploy

## ไฟล์หลัก
- `src/render/renderer.js`
- `index.html` (สร้างใหม่จาก `python3 build.py`)
- `QA/run_boss_visual_envelope_acceptance.py`
- `QA/boss_finishline_actual_renderer_summary_v2.5.6.json`
- `QA/boss_finishline_preview_three_platforms_v2.5.6.jpg`
