# 03 — Product & Functional Requirements

## P0: ต้องมีใน release
1. หน้าเปิดเกมชื่อ “ป่วนทะลุด่าน” พร้อมปุ่มเริ่ม/ตั้งค่า/วิธีเล่น
2. Lobby แสดง QR, room code, จำนวนผู้เล่น, รายชื่อ, มาสคอต, network status, host local player status
3. เลือกมาสคอต 5 ตัวจาก artwork ที่ผู้ใช้ส่งให้
4. ผู้เล่นเข้าผ่านมือถือได้ และมี host local player บนเครื่องจอใหญ่
5. Party playlist มีอย่างน้อยรายการเกมที่กำหนดล่วงหน้าและเล่นต่อเนื่องอัตโนมัติ
6. Countdown ก่อนแต่ละเกม, intermission, results และ overall final podium
7. มินิเกม 3 ประเภทเดิมครบ + Dash 4 stages เดิมครบ
8. scoring normalization ระหว่างเกม; tie-break rule ชัดเจนและ deterministic
9. Pause/Resume/Skip Current Round/End Party/Restart Party โดยพิธีกร
10. reconnect/error state และข้อความแก้ปัญหาเบื้องต้น
11. responsive host view และ mobile controller; touch controls ไม่ยิง input ซ้ำ
12. QA report ที่รันจริงและ release package

## P1: ควรมีใน 5 เดือนหากไม่กระทบ P0
- optional gamepad support
- keyboard remapping / sensitivity settings
- spectator mode หรือ late join ที่เข้ารอบถัดไป
- sound settings แยก music/effects, master volume
- accessibility: reduced motion, high contrast, captions/visual cues
- export result image/CSV (ไม่ใช่ข้อมูลส่วนบุคคลเกินจำเป็น)

## P2: หลัง release
- online persistent leaderboard, user accounts, cosmetic shop, matchmaking public, voice chat

## ผู้เล่นและการเลือกมาสคอต
- มาสคอตมี 5 ตัวเท่านั้นใน character roster เริ่มต้น
- ผู้เล่นแต่ละคนเลือกได้หนึ่งตัว
- ให้ผู้เล่นหลายคนเลือกมาสคอตซ้ำได้เพื่อไม่จำกัดจำนวนผู้เล่นที่ 5; หากเจ้าของต้องการ unique lock ให้เป็น setting ไม่ใช่ hard-coded
- Host local player เลือกมาสคอตจากชุดเดียวกับผู้เล่นมือถือ
- เมื่อมาสคอตยังไม่มี animation บาง state ให้ fallback ไป idle pose อย่างปลอดภัย

## Party flow: default playlist
แนะนำค่าเริ่มต้น: Lobby → Ready check → 3-2-1 → Dance → Results → intermission → Aeiou → Results → intermission → Dash (Stage 1–4 ต่อเนื่อง) → Final scoreboard → Rematch / New party. ต้องแก้ไขลำดับและเปิด/ปิดมินิเกมได้จาก Host Settings โดยไม่ต้องแก้ code

## Scoring principles
- เก็บคะแนนรายมินิเกมแยกจากคะแนนรวม
- กำหนด base points และ bonus/penalty ที่อธิบายได้
- normalize คะแนนต่อรอบให้มินิเกมแต่ละประเภทมีน้ำหนักใกล้เคียงกัน
- bot/simulation ไม่เข้าร่วม production scoreboard เว้นแต่เปิด debug mode อย่างชัดเจน
- tie-break: จำนวนอันดับชนะ/finish placements แล้วจึง best performance metric ตามลำดับที่เขียนไว้
- คะแนนต้องไม่เพิ่มจากการส่ง message ซ้ำหรือ replay event
