# 04 — Host Screen, Local Play & Automation

## หลัก UX
พิธีกรต้องเป็น “ผู้เล่นและผู้ควบคุมงาน” พร้อมกัน หน้าจอพิธีกรจึงแบ่งเป็น 3 โซน: (A) Stage/Gameplay ใหญ่เต็มพื้นที่ (B) Party Control Strip ที่ลดการรบกวนสายตา (C) Participant/Network drawer ที่เปิดดูได้เมื่อจำเป็น

## Host local player
- แสดง host player card ใน lobby มีชื่อเล่นและเลือก 1 ใน 5 มาสคอต
- Input default: WASD/Arrow = movement/steering, Space = jump/action, Enter = confirm/ready, Esc = pause menu; mapping แตกต่างตาม game adapter ได้
- Host player ต้องใช้ `playerId` แบบ reserved/unique และเข้าระบบคะแนนเหมือน mobile player
- ไม่จำเป็นต้องกดผ่านมือถือเพื่อให้ host เล่นได้
- มี focus guard: เมื่อพิมพ์ใน input/select หรือ modal ห้าม keyboard gameplay แย่ง key
- Gamepad เป็น P1 enhancement; ถ้าทำต้องมี reconnect/disconnect handling และ mapping UI

## Party director state machine
สถานะขั้นต่ำ: `BOOT` → `TITLE` → `LOBBY` → `READY_CHECK` → `COUNTDOWN` → `GAME_INTRO` → `PLAYING` → `ROUND_RESULTS` → `INTERMISSION` → (next game) → `FINAL_RESULTS` → `REMATCH/LOBBY`. เพิ่ม `PAUSED`, `RECOVERING`, `ABORTED` เป็น overlay/control states

## กติกา automation
- เมื่อพิธีกรกด Start Party เพียงครั้งเดียว director เริ่ม ready check และ playlist ตาม configuration
- หากจำนวนผู้เล่นถึงขั้นต่ำหรือหมด lobby timer ให้เริ่มนับถอยหลังโดยอัตโนมัติ; host ปรับ auto-start policy ได้
- จบเกมตาม timer หรือ game-complete condition แล้วล็อก input, finalize score, broadcast result, แสดง result card
- หลัง intermission เริ่มเกมถัดไปเอง; ห้ามต้องให้พิธีกรเลือกแท็บ/กด start ซ้ำทุกเกม
- เมื่อจบ playlist แสดง podium รวม, best moment/สถิติเด่น (ถ้าคำนวณได้), rematch/new party
- ทุก transition ต้องมี duration, timeout, cancel token และ guard ป้องกันการเรียกซ้ำ
- Auto flow ต้องไม่กลืน error: ถ้ารอบเริ่มไม่สำเร็จ แสดง error พร้อม Retry/Skip/Abort และบันทึก log

## ปุ่มควบคุมสำคัญบน Host
- Start Party / Start Now
- Pause / Resume
- Skip current round (confirm ก่อน)
- Restart current minigame (confirm ก่อน)
- End Party (confirm และ final result policy)
- Toggle sound / volume
- Show QR / copy room code
- Disconnect/reconnect diagnostics

## UX state ที่ต้องออกแบบ
- No players yet, waiting for players, ready, countdown, live game, player disconnected, reconnecting, round complete, all rounds complete, host paused, connection lost, server unavailable, unsupported browser, asset loading failure

## ข้อห้าม
- ห้ามให้ auto flow เริ่มเกมทันทีโดยไม่แสดง countdown
- ห้ามใช้ modal ปิดกั้นจอระหว่าง gameplay เว้นแต่ pause/error
- ห้ามเปลี่ยนโหมดกลางรอบเพียงเพราะ host เปลี่ยน tab โดยไม่ถาม/จัดการ state
- ห้ามให้ repeated click สร้าง timer/loop ซ้อน
