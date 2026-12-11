# 10 — Implementation Roadmap

## กติกาการพัฒนา

- ทำเป็น incremental redesign; ห้าม rewrite ระบบเกม/เครือข่าย/คะแนนทั้งหมดในงาน UI
- แยก UI component ออกจาก `PartyDirector`, `RoomService`, `ScoringService`, `NetworkAdapter` และ GameAdapter
- ก่อนแก้ ให้ทำ baseline screenshot + test report ของหน้าปัจจุบัน
- สร้าง design tokens และ reusable components ก่อนทำทุกหน้า
- พัฒนา Host และ Mobile เป็นคู่กันในแต่ละ lifecycle milestone
- ทุก milestone ต้องมี functional test, responsive screenshot และ regression check

## Phase 0 — UX Audit & Baseline (สัปดาห์ 1)

**งาน**
- จับภาพหน้าจอเดิมทุก state ที่มีจริง
- ตรวจ DOM IDs, modal, controller state และ callbacks
- ทำ screen inventory จากเอกสารนี้เทียบกับ implementation
- สร้าง UI state map และ component map

**Exit Criteria**
- ไม่มี control เดิมที่ยังไม่รู้ว่าเรียก function ไหน
- ระบุจุดที่ UI เป็น mock/placeholder ได้ครบ
- Baseline run/test/screenshot เก็บไว้เทียบได้

## Phase 1 — Foundation & Design System (สัปดาห์ 2–3)

**งาน**
- CSS variables/tokens, typography, spacing, radius, elevation
- Button/Card/Status/Modal/Toast/Network Banner/Player Card
- responsive shell แยก Host และ Mobile
- focus management, reduced motion, safe-area handling

**Exit Criteria**
- tokens ใช้ได้ทั้ง Host/Mobile
- keyboard focus และ touch targets ผ่านเกณฑ์พื้นฐาน
- ไม่มีการเปลี่ยน game state จากการแต่ง CSS/DOM

## Phase 2 — Host Title, Lobby & Setup (สัปดาห์ 4–5)

**งาน**
- Title/Boot/Loading
- Lobby พร้อม QR, Room Code, Copy Link, Roster, Host Player Card
- Host/Party Setup แยก Profile, Playlist, Rules, Experience
- Empty/connecting/error states

**Exit Criteria**
- QR/Room Code และ join link ใช้งานจริง
- ผู้เล่นเข้า/ออก/reconnect แล้ว roster ถูกต้อง
- Host toggle participate ไม่สร้าง Player ซ้ำ

## Phase 3 — Mobile Join & Waiting Lobby (สัปดาห์ 6–7)

**งาน**
- Invite landing, Join Profile, Waiting Lobby
- Character picker data-driven จาก registry
- Ready state และ connection feedback
- portrait/landscape controller shell

**Exit Criteria**
- QR join ใช้งานจริงจากอย่างน้อย 2 OS/หลาย browser
- ไม่มี false Connected state
- ชื่อ/portrait/ready state sync จาก Host อย่างถูกต้อง

## Phase 4 — Party Lifecycle UI (สัปดาห์ 8–9)

**งาน**
- Ready Check, Countdown, Game Intro
- Pause/Resume/Skip/Restart/End confirmation
- Round Results, Intermission, Final Podium, Full Results
- Playlist progress และ auto-transition indicators

**Exit Criteria**
- Playlist เล่นครบแบบไม่ต้องกด Start ซ้ำ
- Pause หยุดทั้ง game update และ transition timer
- duplicate click ไม่สร้าง timer/transition ซ้อน
- คะแนนรอบและคะแนนรวมแสดง field ถูกต้อง

## Phase 5 — Game HUD & Mobile Controls (สัปดาห์ 10–12)

**งาน**
- Dance HUD + 4-button pad
- Aeiou signal HUD + hold control
- Dash Stage 1–4 telegraphs + run/dodge pad
- Free Stage joystick/jump/cheer
- help drawer contextual ต่อโหมด

**Exit Criteria**
- input ไม่ค้างเมื่อ pointercancel/blur/orientation change
- ไม่ยิง input ซ้ำเกิน rate limit
- status/game phase ตรงกับ Host authoritative state

## Phase 6 — Visual Polish & Sound (สัปดาห์ 13–14)

**งาน**
- transitions, ambient depth, particle budget
- game mode crests, podium and reward effects
- sound layers and volume controls
- reduced motion and audio unlock handling

**Exit Criteria**
- ไม่มี animation บดบังเกมเพลย์หรือคำเตือน
- FPS/interaction latency อยู่ใน budget ที่วัดบน target devices
- Skip Animation/Reduced Motion ใช้งานได้

## Phase 7 — Device QA & Release Candidate (สัปดาห์ 15–16)

**งาน**
- multi-device trial ผ่าน HTTPS/GitHub Pages
- 1/2/5/10 phone sessions ตามแผน QA ที่รองรับ
- browser refresh/reconnect/host close/room expiry
- 30–60 minute soak + 10 repeated party restarts ตามแผนเดิม
- accessibility, responsive, security and regression audit

**Exit Criteria**
- ทุก P0 acceptance ผ่านและแนบ report จริง
- ไม่มี P0/P1 bug ที่ทำให้เริ่ม/เล่น/จบรอบไม่ได้
- Test real-device results ไม่ใช้คำว่า BLOCKED หากยังไม่ได้ทดสอบ

## Priority

- **P0:** Title, Lobby/Join, Host setup, Ready, Countdown, gameplay HUD/control, results, reconnect, pause and party lifecycle
- **P1:** advanced customization, controller remapping, export results, expanded analytics, additional animation polish
- **P2:** persistent accounts, online leaderboard, cosmetics, public matchmaking, voice chat — ไม่ใช่เป้าหมาย UI redesign ระยะแรก
