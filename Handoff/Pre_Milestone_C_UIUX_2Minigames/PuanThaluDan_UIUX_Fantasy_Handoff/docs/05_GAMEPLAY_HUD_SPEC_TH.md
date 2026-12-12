# 05 — Gameplay HUD Specification

## Universal HUD Contract

ในทุกเกมต้องตอบคำถาม 5 ข้อได้ทันที:
1. ฉันกำลังเล่นเกม/ด่านอะไร?
2. สถานะตอนนี้คืออะไร (เริ่ม/เล่น/หยุด/จบ)?
3. เหลือเวลาเท่าไร?
4. ต้องกดอะไร?
5. คะแนน/อันดับล่าสุดอยู่ตรงไหน?

ข้อมูลเหล่านี้ต้องอ่านได้ทั้งจอ Host และมือถือ โดยมือถืออาจแสดงข้อมูลย่อกว่า

## Free Stage / Social Stage

### Host
- Stage name และ hint บนจอ
- player count และ connection indicator
- optional mini leaderboard ที่ยุบได้
- host input hint

### Mobile
- Live viewport
- joystick, Jump, Cheer
- Cheer feedback แสดงหลัง Host รับ event/อัปเดตคะแนน เพื่อป้องกัน false feedback

## Game 1 — Rhythm Dance

### Host HUD
- รอบปัจจุบัน / จำนวนรอบ (เดิมเลือก 5–8 รอบ)
- Arrow Sequence ขนาดใหญ่ตรงบนกลาง
- Timer bar + ตัวเลขเวลาที่เหลือ
- combo/accuracy summary ในพื้นที่รอง
- รายชื่อผู้เล่นที่ทำสำเร็จ/กำลังเล่นแบบ compact

### Mobile
- 4 directional pads ที่ตำแหน่งไม่เปลี่ยน
- progress chips ของ sequence
- ข้อความรอเริ่ม / รอบกำลังเล่น / สำเร็จ / หมดเวลา
- ผล hit/miss ต้องมีสีและสัญลักษณ์/คำ

## Game 2 — เออีไอโอยู

### Host HUD
- State light ใหญ่มาก: Green / Yellow / Red
- ข้อความที่สั่งการชัด: เดิน / เตรียมหยุด / หยุดทันที
- Timer, monster cue, จำนวนผู้เล่นที่รอด/จบ
- Monster reveal ใช้ intro สั้น ไม่บังช่วงตัดสินใจ

### Mobile
- Hold-to-move button เป็น primary control
- status pill แสดงสี+ข้อความ+icon
- ระหว่าง Red ให้มี alert sound/haptic ตาม setting
- pointercancel, touchcancel, visibilitychange ต้อง release hold state

## Game 3 — Dash Course

### Shared HUD
- Stage `1/4` ถึง `4/4`, ชื่อฉาก, เวลา, จำนวนคน finish
- progress track/route indicator
- hazard cue สั้นและตรงเหตุการณ์

### Stage 1 — สะพานไม้ผุ
- Visual cue: ไม้สั่น/แตกร้าวก่อนพัง
- Hint: ดูสัญญาณไม้ก่อนเลือกทาง
- feedback: stumble/fall/recover

### Stage 2 — พายุลมแรง
- Directional wind cue ที่ขอบจอ
- Shelter indicator/cover zones
- Mobile hint: กดรัวต้านลมหรือหลบหลังกำบัง

### Stage 3 — ลานน้ำแข็งลื่น
- Surface sheen, skid trail, obstacle highlight
- Hint จังหวะเลี้ยวและการควบคุมการลื่น
- ไม่ใช้สีฟ้าอ่อนเป็นข้อความบนพื้นน้ำแข็งโดยตรง

### Stage 4 — หินกลิ้งและระเบิด
- Hazard telegraph: วงเตือน/เงาหิน/ทิศทาง
- Countdown ของ explosion มีทั้งวง/ตัวเลข/เสียง
- ทำให้พื้นที่ปลอดภัยแยกจากพื้นที่อันตรายชัดเจน

### Mobile Controller
- Run rapid-tap button
- Dodge Up / Dodge Down
- Stage label และ tip ปัจจุบัน
- feedback เมื่อชน/ตก/เข้าเส้นชัย

## Results Card: ทุกเกม

ข้อมูลที่ควรแสดง:
- Rank in round
- Raw score delta
- Normalized party game points (ถ้าอยู่ใน Party Mode)
- Total party score
- One achievement (คำนวณได้จริงเท่านั้น)
- Next game / intermission timer

**ห้ามผสมคะแนน:** ในเกมเดิมมีระบบปรับคะแนนรายเกม 0–1000 โดยแยก Performance Portion 60% และ Rank Portion 40% มี participation floor 100 เมื่อ delta เป็น 0; UI ต้องตั้งชื่อคะแนนแต่ละชนิดตรงตามข้อมูลจริง

## Final Results

- 1–3 podium with distinct heights, not only medals
- Full ranking table with scroll; keep names and scores aligned
- Tie-break explanation collapsed by default but accessible
- Bot score treatment follow current `excludeBotsInParty` setting; clearly label bots
