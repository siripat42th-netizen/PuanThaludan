> **ประวัติรุ่น 2.5.7:** รายงานนี้เป็น baseline ก่อนแก้ขนาดบอสและถูกแทนที่ด้วยรายงาน v2.5.9 ที่ `QA/QA_BOSS_FULLSIZE_POST_FINISH_2.5.9_TH.md` ตัวเลขและเกณฑ์เดิมด้านล่างไม่ใช่ผลตรวจล่าสุด

# Handoff — AEIOU Boss Post-Finish Placement v2.5.7

## เป้าหมาย
บอส AEIOU ทั้ง 8 ตัวต้องยืนอยู่หลังเส้นชัยทางด้านขวา โดยใช้ปลายหาง/พิกเซลซ้ายสุดของตัวบอสเป็นจุดตรวจ ไม่ให้บอสอยู่คร่อมหรืออยู่ก่อนเส้นชัย และไม่ให้หลุดขอบสนามด้านขวา

## สิ่งที่แก้
- เปลี่ยน `getAeiouBossLayout()` จากวาง anchor ทางซ้ายของเส้นชัย เป็นวาง anchor ในพื้นที่ด้านขวาหลังเส้นชัย
- คำนวณขนาดจากพื้นที่หลังเส้นชัยที่เหลือจริง รวมความหนาของ marker, gap, warning shake, camera shake และ safe margin ด้านขวา
- ใช้ `visualExtentRatio: 0.78` ครอบคลุม sprite peak lunge, aura/enrage/warning rings และ padding
- ลดขนาด aura/enrage/warning rings ให้พอดีกับพื้นที่หลังเส้นชัย และปรับ font ของป้ายชื่อให้ไม่ยื่นออกนอก envelope
- วาด finish marker หลังบอส/VFX เพื่อรักษาความชัดเจน
- Host Web, Android WebView และ User Join ใช้ production renderer เดียวกัน
- คง finish threshold `x=0.76`, movement, timing, collision, scoring, winner rules และ network protocol

## การตรวจที่ทำจริง
- Headless Chromium เรียก production `renderWorldToCanvas()` พร้อม assets จริง 8 บอส × 7 viewport profiles × 3 phases และ sample animation times รวม 280 scenarios
- ตรวจภาพ sprite บน Canvas โปร่งใสแยกจาก aura เพื่อวัดขอบพิกเซลจริงรวมปลายหาง และตรวจ full boss visual envelope แยกต่างหาก
- ทุก scenario ผ่าน: 280 PASS / 0 FAIL
- Minimum tail/sprite clearance จากขอบเส้นชัย: 25.44 px
- Minimum visual-envelope clearance: 11.44 px
- Minimum right playfield-edge margin: 12.16 px
- Minimum boss size on narrow portrait viewport: 32.18 px

## หลักฐาน
- `QA/run_boss_visual_envelope_acceptance.py`
- `QA/boss_after_finish_actual_renderer_summary_v2.5.7.json`
- `QA/boss_after_finish_tiger_preview_v2.5.7.png`
- `QA/boss_after_finish_all_8_preview_v2.5.7.png`
- `QA/QA_BOSS_LAYOUT_CROSS_PLATFORM_2026-12-14.md`

## ยังไม่ได้ยืนยัน
- ยังไม่ได้ Deploy GitHub Pages จริง
- ยังไม่ได้ Build APK ผ่าน GitHub Actions หรือ install บนอุปกรณ์ Android จริงใน environment นี้
- ยังไม่ได้ทดสอบ PeerJS/P2P ข้ามเครือข่ายจริง
