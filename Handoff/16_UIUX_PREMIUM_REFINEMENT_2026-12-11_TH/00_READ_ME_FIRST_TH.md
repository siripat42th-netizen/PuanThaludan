# Handoff — Premium UI/UX Refinement (v1.2.0)

## เป้าหมาย

ปรับส่วนติดต่อของ **ป่วนทะลุด่าน (MAD DASH)** ให้ดูพรีเมียม สะอาด ใช้ง่าย ทั้ง GitHub Pages, Android APK, Host, Mobile Launcher และ Player โดยทำงานบนเทคโนโลยีเดิมเท่านั้น

## เปิดอ่านตามลำดับ

1. `QA/QA_AUDIT_2026-12-11_TH.md` — ข้อเท็จจริงและประเด็น QA ของไฟล์ v1.2.0
2. `QA/UIUX_RECOMMENDATIONS_2026-12-11_TH.md` — ทิศทางภาพรวมและเกณฑ์ UI/UX
3. `01_SCOPE_AND_CONSTRAINTS_TH.md` — ขอบเขตและสิ่งที่ห้ามเปลี่ยน
4. `02_SCREEN_BY_SCREEN_SPEC_TH.md` — ข้อกำหนดรายหน้าจอ
5. `03_GEMINI_MASTER_PROMPT_TH.md` — Prompt หลักสำหรับสั่ง Gemini
6. `04_QA_ACCEPTANCE_MATRIX_TH.md` — ตาราง viewport / acceptance / regression
7. `05_DELIVERY_PROTOCOL_TH.md` — รูปแบบส่งงานและหลักฐานที่ต้องส่ง

## สถานะต้นทาง

- Version: `1.2.0-apk-premium-ui`
- Build: `python3 build.py` สำเร็จ
- Regression: **106 PASS / 0 FAIL (12 suites)**
- JavaScript syntax: PASS
- Browser screenshot / E2E: ไม่สามารถทำได้ใน sandbox
- APK build / install: ยังไม่ได้ยืนยัน
- Source baseline: `Source/index.html` ต้องไม่เปลี่ยน

## ลักษณะงานที่ต้องส่งกลับ

นี่คือ **UI/UX refinement handoff** ไม่ใช่คำสั่งให้เขียนเกมใหม่ ไม่ใช่คำสั่งเพิ่ม engine และไม่ใช่คำสั่งเปลี่ยนกติกา/ระบบคะแนน/ระบบเครือข่าย Gemini ต้องแก้จาก source เดิม, build ซ้ำ, รันทดสอบทั้งหมด และส่ง screenshot + diff + QA report กลับมา

> ห้ามใช้ `git push --force` เพื่อส่งงานกลับโดยอัตโนมัติ ให้ส่งเป็นไฟล์/patch หรือ commit ใน branch ใหม่ก่อน
