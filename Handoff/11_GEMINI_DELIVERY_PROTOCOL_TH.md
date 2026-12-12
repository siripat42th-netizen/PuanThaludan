# 11 — Gemini Delivery Protocol

ทุก iteration ต้องทำตามลำดับนี้:
1. อ่าน handoff และตรวจ source ก่อนแก้
2. เขียน implementation plan แบบสั้นพร้อมไฟล์ที่จะเปลี่ยน
3. แก้ไขเฉพาะ scope ของ milestone; ไม่ rewrite ทั้งเกมโดยพลการ
4. รัน syntax/lint/build/test ที่เหมาะสม
5. รัน browser manual test ตาม test matrix (ระบุเมื่อทำไม่ได้)
6. เปรียบเทียบก่อน/หลังและตรวจ regression ใน features ที่มีอยู่
7. ส่ง `CHANGELOG.md`, `TEST_REPORT.md`, `KNOWN_ISSUES.md`, `BUILD_INFO.txt` และ source/build ZIP
8. ทำภาพ/วิดีโอ evidence จริง โดยไม่สร้าง screenshot จำลอง

## Format ของผลทดสอบ
`TEST-ID | Environment | Steps | Expected | Actual | PASS/FAIL/BLOCKED/NOT RUN | Evidence | Bug ID | Retest`

## กติกาการแก้ defect
- อย่าแก้เฉพาะอาการด้วยการซ่อนปุ่ม/ปิดฟีเจอร์
- ระบุ root cause, regression surface, fix, test covering root cause
- เมื่อแก้ bug ต้องเพิ่ม regression test ที่ทำให้ bug เดิมกลับมาแล้วจับได้
- ห้ามเปลี่ยน default gameplay balance โดยไม่มี changelog
- ห้ามลบ content หรือ asset ที่มีอยู่เพียงเพราะยังไม่รู้วิธี integrate; ให้ทำ inventory ก่อน
