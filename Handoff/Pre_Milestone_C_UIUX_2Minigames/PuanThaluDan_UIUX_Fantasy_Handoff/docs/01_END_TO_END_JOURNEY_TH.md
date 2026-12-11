# 01 — End-to-End Journey: ตั้งแต่เปิดเกมจนจบปาร์ตี้

## ภาพรวมเส้นทาง

`BOOT → TITLE → CREATE/OPEN ROOM → LOBBY → PLAYER JOIN → READY CHECK → COUNTDOWN → GAME INTRO → PLAYING → ROUND RESULTS → INTERMISSION → NEXT GAME → FINAL PODIUM → REMATCH หรือ NEW PARTY`

สถานะ Overlay ที่เกิดได้ทุกช่วง: `PAUSED`, `RECONNECTING`, `RECOVERING`, `ERROR`, `ROOM CLOSED`.

## Journey A — Host

1. เปิดเกมบนคอมพิวเตอร์/จอใหญ่ เห็น splash และ asset loading ที่มี progress จริง
2. เข้า Title เลือก “สร้างห้องใหม่ / เริ่มงานเลี้ยง” หรือเปิดห้องที่มีอยู่ตามความสามารถระบบ
3. เข้าหน้า Lobby ได้ Room Code และ QR ที่อ่านง่าย พร้อมปุ่ม Copy Link / Fullscreen QR
4. ตั้งค่า Host: จะลงแข่งเองหรือเป็นพิธีกรอย่างเดียว, ชื่อ, ตัวละคร, รายการเกม, ระยะ Ready Check, เสียง, Reduced Motion
5. เห็นผู้เล่นเข้าเป็น Player Cards พร้อมสถานะ Connected / Ready / Reconnecting และจำนวนรวม
6. Start Party → Ready Check แสดงคนพร้อม/ยังไม่พร้อม และเวลานับถอยหลัง; Host เลือก Start Now หรือ Cancel ได้
7. Countdown 3–2–1 → Game Intro มีชื่อเกม กติกาสั้น ปุ่มควบคุม และระยะเวลารอบ
8. ระหว่างเล่น: Stage เต็มพื้นที่, HUD แสดงเกม/ด่าน/เวลา/ผู้เล่น, Control Strip คงอยู่แต่ไม่แย่งสายตา; Host มี Pause, Resume, Skip, Restart, End พร้อม Confirm ตามความเสี่ยง
9. จบรอบ: input ถูกล็อก, คะแนนสรุป, แสดงผู้ชนะ/อันดับ/ไฮไลต์ แล้วเข้าสู่ intermission อัตโนมัติ
10. Playlist เล่นต่อเนื่องโดยไม่ต้องกด Start ซ้ำทุกเกม
11. Final Podium: ผู้ชนะ 1–3, ตารางคะแนนเต็ม, สถิติเด่นที่คำนวณได้, ปุ่ม Rematch / Return to Lobby / New Party
12. หากเกิดปัญหา: Host เห็นเหตุผลและตัวเลือก Retry / Continue / Skip / Abort พร้อมข้อความว่าอะไรจะเกิดกับคะแนน

## Journey B — ผู้เล่นมือถือ

1. สแกน QR หรือเปิด invite link; หาก deep link ใช้ไม่ได้ให้กรอกรหัสห้องเองได้
2. หน้า Join แสดงชื่อเกม, ชื่อห้อง/รหัสห้อง, สถานะกำลังเชื่อมต่อ และช่องชื่อเล่น
3. เลือกตัวละครจาก Registry ที่ระบบส่งให้; ตัวเลือกต้องไม่ถูก hard-code เป็นจำนวน 50
4. แตะ “เข้าห้อง” → แสดงสถานะกำลังเข้าห้อง; ห้ามเปลี่ยนเป็น Connected ก่อน Host ยืนยัน
5. เมื่อ join สำเร็จ เข้า Waiting Lobby เห็นตัวเอง, เพื่อน, จำนวนผู้เล่น, ปุ่ม Ready และคำแนะนำควบคุม
6. ระหว่าง Ready Check ยืนยันพร้อม/ยกเลิกพร้อมได้ตามนโยบาย; Countdown แสดงเต็มจอพร้อมเสียง/สั่น (สั่นเลือกปิดได้)
7. Game Intro สั้น ๆ → เข้าหน้า Controller ตามประเภทเกม
8. ระหว่างเล่น มือถือส่งเฉพาะ input intent และแสดง Live View/สถานะเกม; คะแนนส่วนบุคคลแสดงเมื่อไม่แย่งพื้นที่ปุ่ม
9. จบรอบเห็นคะแนนของตัวเอง/อันดับ/ข้อความเชียร์ จากนั้นอยู่หน้า Intermission และรอเกมถัดไป
10. จบ Party เห็นอันดับรวมและสรุปส่วนตัว มีปุ่มกลับ Lobby หรือออกจากห้อง

## Journey C — Late Join / Spectator

- ผู้เล่นเข้าระหว่างรอบ: แสดง “รอบนี้เริ่มไปแล้ว” และเลือกดู Live View เป็น Spectator
- บอกให้ชัดว่าจะได้ลงสนามในรอบถัดไปเมื่อใด
- อย่าให้ UI แสดงปุ่มควบคุมที่กดแล้วไม่มีผล
- เมื่อรอบใหม่เริ่ม เปลี่ยนจาก Spectator เป็น Player พร้อม transition และข้อความบอกก่อน

## จุดสัมผัสสำคัญ

| จุด | ผู้ใช้ต้องรู้ | สิ่งที่ UI ต้องทำ |
|---|---|---|
| เปิดเกม | โหลดอยู่หรือพร้อมแล้ว | progress จริง / retry asset fail |
| Join | เข้าห้องใด | ชื่อห้อง + Room Code + Network state |
| Ready | ระบบรับการกดแล้วหรือยัง | เปลี่ยนสถานะทันทีและยืนยันจาก Host |
| Game Intro | ต้องทำอะไร | กติกาสั้น 1–2 บรรทัด + ปุ่มที่ใช้ |
| Gameplay | ตอนนี้ควบคุมอะไร | ปุ่มเฉพาะโหมด + Live/phase/time |
| Results | คะแนนคิดอย่างไร | คะแนนรอบ, อันดับ, คะแนนรวมแยกกัน |
| Disconnect | ยังเล่นต่อได้ไหม | Reconnect progress + fallback/exit ที่จริงใจ |
