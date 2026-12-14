# รายงานทำความสะอาดแพ็กเกจ — ป่วนทะลุด่าน

**วันที่:** 14 ธันวาคม 2026

## ขอบเขตที่เก็บไว้

เก็บเฉพาะโปรเจกต์ ป่วนทะลุด่าน (PuanThaluDan / MAD DASH): `src/`, `assets/`, `android/`, `.github/`, `tests/`, build scripts, launcher/upload guides และเอกสารที่อธิบาย/ทดสอบ/เผยแพร่เกมนี้

โหมดที่เปิดใช้งานตามเมนูปัจจุบันมี 5 โหมด: เวทีอิสระ, เต้นตามจังหวะ, เออีไอโอยู, รู้มั้ย?, วิ่งฝ่าด่าน (8 ด่าน)

## รายการที่นำออก

- โฟลเดอร์ `Source/` ซึ่งเป็นสำเนา/ไฟล์ ZIP รุ่นเก่า
- `Prompts/` ซึ่งเป็น Prompt และแผนงานสำหรับงานอื่น
- ชุด prototype และ handoff ของ minigames แยกใน `Handoff/Pre_Milestone_C_UIUX_2Minigames/`
- เอกสารถอดบทเรียนและ Realtime ที่เป็นของโครงการอื่น
- ArtDirection concept-board bundle ที่ไม่ใช่ runtime asset
- Roadmap ระยะยาวและ handoff รุ่นเก่าที่ซ้ำหรือไม่ตรงกับสถานะปัจจุบัน
- QA archive และรายงานซ้ำ/เก่าที่ชี้ไปยังไฟล์ซึ่งไม่อยู่ในชุดส่งมอบ

## รายการที่ไม่แก้เพื่อหลีกเลี่ยงการทำให้เกมเสีย

- ไม่เปลี่ยนกติกา คะแนน การเคลื่อนที่ การชน ระบบ bot, PartyDirector หรือ network gameplay
- ไม่ลบ assets ที่ยังมีการอ้างถึงโดย source/renderer/asset loader
- ไม่เปลี่ยนเลขเวอร์ชัน Android หรือ media manifest โดยคาดเดา; รายการไม่ตรงกันถูกส่งเป็นงานค้าง
- ไม่ประกาศ Browser E2E หรือ APK device acceptance ว่าผ่าน เมื่อยังไม่ได้ทดสอบบนอุปกรณ์จริง

## การแก้ข้อมูลให้ถูกต้อง

- จำนวนมาสคอตใน manifest: 52 จริง (6 ตัวป่วน, 12 สัตว์วิเศษ, 12 อนิเมะ, 22 ผู้กล้า)
- จำนวนเป้าหมายเดิม: 116 แยกเป็น target ไม่ปะปนกับจำนวน asset ที่มีจริง
- Dash stage catalog: 8 ด่าน ตาม `src/core/constants.js`
- คู่มือ README, game guide และ UI/UX note ปรับให้กล่าวถึงเฉพาะสถานะปัจจุบัน

## Build

คำสั่ง `python3 build.py` สร้าง `index.html` ได้ SHA-256 ที่บันทึกไว้ใน `docs/BUILD_INFO.txt` การจัดการครั้งนี้ไม่ได้แก้ gameplay code

## ข้อจำกัดที่ยังคงอยู่โดยตั้งใจ

- มีโค้ดโหมดเก่าภายในโปรเจกต์ 2 โมดูลที่ถูกซ่อนจากเมนูและไม่อยู่ในคู่มือโหมดปัจจุบัน แต่ยังคง state/controller/network compatibility branches ใน source/bundle เพื่อหลีกเลี่ยงการทำให้ session หรือ reconnect เดิมเสีย การลบให้หมดระดับ source ต้องทำ refactor แยกตาม `REMAINING_WORK_TH.md`.
