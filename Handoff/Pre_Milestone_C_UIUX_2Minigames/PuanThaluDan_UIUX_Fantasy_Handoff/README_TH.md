# ป่วนทะลุด่าน — Fantasy UI/UX Redesign Handoff

แพ็กเกจนี้เป็นแผนออกแบบประสบการณ์และหน้าจอเกมตั้งแต่เปิดเกมจนจบ Party สำหรับ 2 ฝั่งหลัก:

1. **Host / จอใหญ่** — ผู้ดำเนินเกมและอาจเป็นผู้เล่นในแมตช์เดียวกัน
2. **ผู้เล่นที่ Join / มือถือ** — เข้าห้องด้วย QR, ลิงก์ หรือ Room Code แล้วใช้มือถือเป็น Controller ส่วนตัว

> **ขอบเขต:** แพ็กเกจนี้ไม่รวม ไม่แทนที่ และไม่แก้ไขชุดภาพตัวละคร 50 ตัวที่จัดทำก่อนหน้า และไม่แก้ source เกมจริงโดยตรง เป็นเอกสารออกแบบ/ต้นแบบเพื่อให้ Gemini หรือ GPT รับไปพัฒนาต่ออย่างเป็นขั้นตอน

## เปิดต้นแบบ

เปิด `prototype/index.html` ด้วย Chrome หรือ Edge บน Windows ได้ทันที (ไม่ต้องติดตั้ง Engine) ต้นแบบมีปุ่มสลับบทบาท Host/Mobile และเปลี่ยนสถานะหน้าจอตัวอย่างได้ เพื่อใช้คุยเรื่องโครงสร้าง UX เท่านั้น ข้อมูลผู้เล่น/คะแนนเป็นข้อมูลจำลอง ไม่มีการเชื่อมต่อ Network จริง

## เริ่มอ่านตามลำดับ

1. `docs/00_VISION_AND_ART_DIRECTION_TH.md` — วิสัยทัศน์และอารมณ์ภาพ
2. `docs/01_END_TO_END_JOURNEY_TH.md` — เส้นทางผู้เล่นตั้งแต่เข้าเกมถึงจบเกม
3. `docs/02_SCREEN_MAP_TH.md` — รายการหน้าจอทั้งหมด แยก Host/Mobile
4. `docs/03_HOST_EXPERIENCE_SPEC_TH.md` — สเปกหน้าจอ Host
5. `docs/04_JOIN_PLAYER_EXPERIENCE_SPEC_TH.md` — สเปกผู้เล่นมือถือ
6. `docs/05_GAMEPLAY_HUD_SPEC_TH.md` — HUD และ Controller ของเกมแต่ละประเภท
7. `docs/06_VISUAL_DESIGN_SYSTEM_TH.md` — สี ฟอนต์ ระยะ ขอบ ปุ่ม และ Component
8. `docs/07_MOTION_SOUND_FEEDBACK_TH.md` — Motion, เสียง, Haptic และ Feedback
9. `docs/08_STATES_ACCESSIBILITY_RESPONSIVE_TH.md` — สถานะผิดพลาด Accessibility และ Responsive
10. `docs/09_ASSET_PRODUCTION_GUIDE_TH.md` — รายการงานภาพและเสียงที่ต้องผลิต
11. `docs/10_IMPLEMENTATION_ROADMAP_TH.md` — ลำดับพัฒนาและ Milestone
12. `docs/11_QA_ACCEPTANCE_CHECKLIST_TH.md` — เกณฑ์ตรวจรับ
13. `docs/12_EXISTING_GAME_MAPPING_TH.md` — สิ่งที่มีอยู่จริงและสิ่งที่ต้องคงไว้/ออกแบบเพิ่ม
14. `prompts/GEMINI_GPT_UIUX_MASTER_PROMPT_TH.md` — Prompt สำหรับส่งให้ AI รับงานต่อ

## ภาพอ้างอิง

`reference_art/` เก็บฉากหลัง 7 ภาพจากโปรเจกต์เดิมไว้เป็น reference ของโลกเกมและโหมดต่าง ๆ ไม่ใช่ไฟล์ UI final และไม่ใช่ character pack ใหม่

## หลักการสำคัญ

- รักษา HTML/CSS/JavaScript/Canvas เดิมเป็นฐาน ไม่เปลี่ยนไปใช้ Unity/Unreal/Godot
- แยก Presentation Layer ออกจาก Game Logic, PartyDirector, ScoringService และ NetworkAdapter
- อย่าทำ UI ใหม่แล้วตัดฟังก์ชันเดิมทิ้ง
- หน้าจอ Host ต้องเห็นภาพเกมใหญ่ก่อน ส่วนเครื่องมือควบคุมรองลงมา
- มือถือต้องมีปุ่มควบคุมขนาดใหญ่ ใช้งานด้วยนิ้วเดียวได้ และไม่บัง Live View
- ทุกสถานะ Network ต้องสื่อสารตรงไปตรงมา ไม่แสดงว่าเชื่อมต่อสำเร็จหากยังไม่สำเร็จ
- ภาพตัวละคร 50 ตัวที่ทำก่อนหน้าเป็นคนละชุดงาน ไม่รวมใน ZIP นี้ และไม่ถือว่า Runtime รองรับ 50 ตัวโดยอัตโนมัติ
