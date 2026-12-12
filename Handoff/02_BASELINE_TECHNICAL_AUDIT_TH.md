# 02 — Baseline Technical Audit

## ไฟล์ต้นฉบับ
- `Source/index.html` เป็นไฟล์เดียวที่บรรจุ HTML, CSS, JavaScript และ mobile controller
- ZIP ต้นฉบับมี `index.html` และ `วิธีอัปโหลดขึ้น_GitHub.txt`
- ไฟล์ `index.html` ใน ZIP ต้นฉบับตรงกับสำเนา `party_game_index.html` ที่ส่งแยก
- Canvas หลัก: `#stageCanvas`

## สิ่งที่มีอยู่แล้ว (ตรวจจาก source)
| ส่วน | สถานะฐานงาน |
|---|---|
| เวทีหลัก | Canvas rendering และชื่อ/คะแนนผู้เล่น |
| Mobile controller | join screen, name, avatar picker, joystick/buttons |
| Lobby connection | PeerJS + BroadcastChannel fallback สำหรับบริบทที่รองรับ |
| QR | QRCode.js จาก CDN |
| Mini-game 1 | Dance sequence, 5–8 rounds |
| Mini-game 2 | เออีไอโอยู + monster 4 variants |
| Mini-game 3 | Dash race + 4 stage queue |
| Scoreboard | คะแนนรวมและ podium top 3 |
| Sound | Web Audio synthesis; toggle sound |
| Debug/simulation | Bots, embedded two-screen simulation |

## ประเด็นที่ตรวจพบและต้องจัดการ
### A. ข้อเท็จจริงที่ยืนยันได้จากไฟล์
- `AVATARS` มี emoji 12 แบบ; ยังไม่มี asset catalog สำหรับมาสคอตจริง 5 ตัว
- Host screen มีปุ่มเริ่มเกม/เลือกโหมดและ controls แต่ไม่มี keyboard/gamepad input mapping ที่ทำให้ host เป็น player slot อย่างเป็นทางการ
- `toggleSplitSim()` mount mobile controller ในหน้า host; เป็นเครื่องมือจำลอง ไม่เท่ากับ local host player ที่รองรับ input mapping และการคิดคะแนนเต็มรูปแบบ
- `HOST.mode` มี stage, dance, aeiou, dash; ไม่มี party-flow state machine ที่จัด playlist หลายโหมดให้เดินอัตโนมัติครบชุด
- `DASH_STAGES` กำหนด 4 ด่านและ `startDashGame()` เลือก all หรือรายด่าน; การเปลี่ยนด่านภายใน Dash มีอยู่แล้ว
- external dependencies: Google Fonts Kanit, PeerJS 1.5.4, QRCode.js 1.0.0 จาก CDN
- ข้อความคู่มือเดิมอ้างรองรับ 20–50 เครื่อง แต่ในไฟล์ไม่พบผล load/stress test ประกอบ

### B. ความเสี่ยง/สมมติฐานที่ต้องตรวจใน browser QA
- การเชื่อมต่อและ reconnect: PeerJS connection close/error, Peer unavailable, stale room, late join, same-origin BroadcastChannel, network interruption
- QR Code fallback เมื่อ CDN โหลดไม่สำเร็จ ปัจจุบันแสดง room code แต่ต้องทดสอบ flow จริงและข้อความแนะนำผู้ใช้
- `navigator.clipboard.writeText()` อาจไม่สำเร็จเมื่อไม่อยู่ใน secure context/ไม่มี permission; ต้องมี fallback และ feedback ตามผลจริง
- player count มีการเพิ่มผู้เล่นจำลองได้ แต่ไม่มีหลักฐานว่าการ render/PeerJS รับ 20–50 คนพร้อมกันได้อย่างราบรื่น
- การจัดการผู้เล่นออก/กลับเข้าห้อง, identity collision, duplicate join และการจัดการข้อมูลผู้เล่นค้างต้องทดสอบ
- Canvas scaling, `ctx.roundRect`, font fallback, touch/pointer behavior, audio autoplay policy และ resize บนมือถือหลายขนาดต้องทดสอบ

## ตรวจที่ทำแล้วในงาน handoff นี้
- JavaScript inline ถูกแยกและผ่าน `node --check` (ตรวจ syntax เท่านั้น)
- ยังไม่ได้ run in-browser, end-to-end test, actual mobile test, network chaos test หรือ load test
- ไม่มีการแก้ source runtime ใน handoff นี้; ต้นฉบับเก็บไว้เป็น baseline

## แนวทางปรับโครงสร้าง
ค่อย ๆ แยกไฟล์โดยไม่เปลี่ยนพฤติกรรมรวดเดียว: `core/room`, `core/party-flow`, `core/scoring`, `core/input`, `network/peer-adapter`, `ui/host`, `ui/controller`, `games/dance`, `games/aeiou`, `games/dash`, `render/scene`, `assets/asset-manifest`. หากคง single-file distribution ให้มี build step รวมไฟล์แบบ reproducible และเก็บ source modules ไว้ครบ
