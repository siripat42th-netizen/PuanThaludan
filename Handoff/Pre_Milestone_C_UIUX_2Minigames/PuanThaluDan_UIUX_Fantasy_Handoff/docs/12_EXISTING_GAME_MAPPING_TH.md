# 12 — Existing Game Mapping: What to Preserve

เอกสารนี้สรุปจากไฟล์โปรเจกต์ `PuanThaluDan_v06_FullGuide_Complete.zip` ที่ตรวจในรอบนี้ และแยกข้อมูลเดิมออกจากข้อเสนอ UI ใหม่

## ฟังก์ชันที่มีอยู่จริงตามเอกสาร/โค้ดที่ตรวจ

- Host UI ใช้ `hostApp`, `stageCanvas`, `partyStrip`, `host-controls`, `simPane`
- Host สามารถเล่นเป็น local player หรือคุมจออย่างเดียวได้
- มีปุ่ม/ฟังก์ชัน QR, copy join URL, host profile, party settings, playlist config
- Mobile standalone controller มี Join screen, nickname, avatar picker, Join button
- Mobile live view ใช้ Canvas และแยก control area ตาม mode
- Free Stage: joystick + jump + cheer
- Dance: 4-direction pad
- Aeiou: hold-to-move
- Dash: run tap + dodge up/down
- มี reconnect attempts และ network banner
- มี spectator / late join message
- มี party state machine: LOBBY → READY_CHECK → COUNTDOWN → GAME_INTRO → PLAYING → ROUND_RESULTS → INTERMISSION → FINAL_RESULTS
- มี PAUSED / RECOVERING overlay behavior
- Host controls มี pause/resume, skip, restart round, end party confirmation
- Playlist default: Dance → Aeiou → Dash (4 stages) และมี Free Stage
- Round result, leaderboard, normalized score และ tie-break rules มีนิยามไว้
- Dash มี Stage 1 สะพานไม้ผุ, Stage 2 พายุลมแรง, Stage 3 ลานน้ำแข็งลื่น, Stage 4 หินกลิ้งและระเบิด

## สิ่งที่ UI ใหม่ควรรักษา

| ระบบเดิม | ข้อกำหนด redesign |
|---|---|
| `PartyDirector` | UI เรียก action ผ่าน director เท่านั้น ไม่สร้าง state machine ซ้ำใน DOM |
| `RoomService` | roster/ready/room code มาจาก service จริง |
| `NetworkAdapter` / PeerJS | สถานะ UI อิง connection event จริง ไม่คาดเดาจาก animation |
| `ScoringService` | แสดงคะแนนตาม field จริงและ finalize round เดิม |
| `GameAdapter` | UI HUD เปลี่ยนตาม mode โดยไม่แก้กฎ gameplay |
| `MascotRegistry` | Character picker data-driven; ไม่ hard-code 18/50 |
| `Diagnostics` | ย้ายรายละเอียดลง drawer/modal แต่เก็บ metrics ไว้ |
| `AssetLoader` | loading/error states เชื่อมกับผลการโหลดจริง |

## สิ่งที่เป็นข้อเสนอใหม่ ไม่ใช่ฟังก์ชันที่ยืนยันว่ามีอยู่

- Title screen แบบ portal reveal เต็มระบบ
- Lobby แบบ fantasy hall พร้อม roster cards ที่จัดองค์ประกอบใหม่
- Host control rail / control dock ที่ responsive
- Mobile waiting lobby แบบเต็มรูปแบบพร้อม player presence cards
- contextual intro cards/animation ระหว่างทุกเกม
- detailed round summary card + champion reveal
- sound/haptic micro-feedback ที่กำหนดตาม event
- fullscreen QR mode และ join landing experience แบบ polished
- design tokens และ shared component library ตามเอกสาร

ให้พัฒนาสิ่งเหล่านี้เป็น presentation layer โดยไม่อ้างว่าทำแล้วจนกว่าจะมี code/test result

## Important Baseline Notes

- คู่มือ v0.6.0 ระบุตัวละคร runtime 18 ตัว (ญี่ปุ่น 8 + อเมริกา 10) ใน roster เดิม
- Charter เดิมอ้าง Mascot art 5 ตัวที่ผู้ใช้จะส่งให้ในช่อง Mascot slots; แยกจาก roster simulation 18 ตัว
- งาน Character Redesign 50 ตัวเป็น deliverable แยกต่างหาก; ZIP UI/UX นี้ไม่รวมภาพชุดนั้น และการทำ UI picker ให้ dynamic ไม่ได้แปลว่า Registry/Runtime นำเข้า 50 ตัวแล้ว
- Real-device network trial ใน `docs/KNOWN_ISSUES.md` ถูกระบุ Pending/Blocked ใน baseline ที่ตรวจ ต้องคงสถานะจนกว่าจะทดสอบอุปกรณ์จริง

## Non-regression Rule

ห้ามลบปุ่มเดิมหรือเปลี่ยน ID/function binding โดยไม่ทำ mapping และ regression test ทุกครั้ง ถ้าจะเปลี่ยน DOM ID ให้ใช้ adapter layer หรือแก้ทุก reference อย่างครบถ้วน
