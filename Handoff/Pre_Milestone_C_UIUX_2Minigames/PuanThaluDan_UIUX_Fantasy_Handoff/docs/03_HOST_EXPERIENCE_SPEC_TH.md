# 03 — Host Experience Specification

## หลักการจัดวาง

**Stage First, Control Second, Diagnostics On Demand.** จอ Host มี 3 พื้นที่:

1. **Stage / Arena (70–76%)** — Canvas/ฉากเกมใหญ่เต็มสายตา
2. **Control Rail (24–30%)** — รายชื่อผู้เล่น สถานะ และข้อมูลรอบ เปิด/พับได้
3. **Party Dock (แถบล่างหรือบน)** — Start, Pause/Resume, Skip, Restart, End ตามบริบท

แถบบนมีแบรนด์, Room Code, network state และปุ่มเสียง/Guide/Settings แบบไม่แย่งพื้นที่เกม

## H02 — Lobby

### Hero Area

- ชื่อโลก/ธีมของงานเลี้ยง และ room title ที่ Host ตั้งเองได้
- QR ขนาดใหญ่คมชัดบนแผ่นป้ายพื้นสว่าง มี quiet zone รอบโค้ด
- Room Code แสดงเป็นตัวใหญ่แบบอ่านจากไกลได้ พร้อม Copy และ Fullscreen QR
- แสดง URL สั้นเป็นข้อความรองและปุ่ม Copy Invite Link
- Badge network status แสดงสถานะจริงและ tooltip สั้น ๆ

### Player Roster

- Grid/Card ที่ขนาดปรับตามจำนวนผู้เล่น ไม่ย่อชื่อจนอ่านไม่ได้
- แต่ละใบ: portrait, nickname, Ready/Not Ready/Connecting, Host marker, Bot marker (ถ้าเป็น bot)
- ผู้เล่น reconnecting ยังคงอยู่ตำแหน่งเดิม ไม่สร้าง duplicate card
- แสดง `ผู้เล่น X คน` และเพดานจำนวนเฉพาะเมื่อมี limit จริง
- Late join จะติดป้าย “รอรอบถัดไป” หากรอบเริ่มแล้ว

### Host Local Player Card

- ชื่อ Host และ portrait
- Toggle “ลงแข่งด้วย” / “เป็นพิธีกรอย่างเดียว”
- หากเข้าร่วม ให้แสดง Ready state และรวมใน roster/scoreboard ด้วย playerId ที่ไม่ซ้ำ
- Keyboard guide สั้น: ลูกศร/WASD, Space, E/Shift, Esc ตามโหมดที่รองรับ

### Primary CTA

- ปุ่มหลัก “เริ่มปาร์ตี้” disabled เมื่อเงื่อนไขสำคัญยังไม่พร้อม พร้อมบอกสาเหตุ
- Secondary: Party Setup, Rules, Audio, Network details
- Empty state: ไม่มีผู้เล่น — แสดงคำเชิญเพื่อน ไม่ใช่หน้าโล่ง

## H03 — Host & Party Setup

แบ่งเป็น Tabs หรือ Stepper 4 ส่วน ไม่ยัดทุกอย่างใน modal ยาว:

1. **Host Profile:** host name, participate toggle, character selection
2. **Party Playlist:** enable/disable เกม, reorder, แสดงไอคอน/คำอธิบาย/เวลาโดยประมาณ
3. **Rules:** Ready duration, auto-start policy, bot settings, exclude bots from party ranking
4. **Experience:** Music/SFX volume, reduced motion, high contrast, fullscreen guidance

การ Save แสดง toast “บันทึกแล้ว” และแสดง unsaved indicator เมื่อมีการเปลี่ยนค่าแต่ยังไม่บันทึก

## H04 — Ready Check

- Summary: ผู้เล่นพร้อม X/Y
- Roster เปลี่ยนสถานะเป็นพร้อม/กำลังเชื่อมต่อ
- Timer เป็นวงแหวน/แถบเวลา แต่แสดงตัวเลขด้วย
- ปุ่ม Start Now / Cancel (Host เท่านั้น)
- หากมีคนยังไม่พร้อมหมดเวลา ให้ทำตาม policy ที่ Host ตั้งไว้และสื่อสารก่อนเริ่ม

## H07 — Gameplay

- ไม่วางการ์ดผู้เล่นขนาดใหญ่ทับพื้นที่เล่น
- HUD บนซ้าย: ชื่อโหมด/ด่าน/รอบ
- HUD บนกลาง: countdown/time left/phase
- HUD บนขวา: player count/finished count
- Control Rail: leaderboard ขนาดย่อและ network icons; เปิดรายละเอียดได้
- Party Dock: Pause, Skip, Restart, End — Skip/Restart/End ต้อง confirm
- หาก Host เล่นเอง ให้มี keyboard hint ที่มุมล่างและ input state ที่ไม่แย่ง focus จาก input/modal

## H08 — Pause

- Overlay กึ่งโปร่งใส หยุดทั้ง gameplay update และ transition timer
- Resume เป็นปุ่มหลัก
- Restart Round, Skip Round, End Party เป็น destructive actions แยกส่วนและยืนยันก่อน
- แสดงเหตุผลการพัก เช่น Host กดพัก/Connection recovery

## H09/H10 — Round Result & Intermission

- แสดงอันดับรอบนี้และคะแนนที่ได้ในรอบ
- แยก Raw Points, Normalized Game Points, Party Total ไม่ใช้ตัวเลขเดียวปะปน
- Top moment เช่น best combo, fastest finish, longest survival ใช้เฉพาะค่าที่มีจริง
- Intermission เป็นช่วงพัก ไม่ใช่หน้า results ซ้ำ; แสดงเกมถัดไปและเวลา auto-start
- Host สามารถ pause playlist timer ได้เมื่อจำเป็น

## H11/H12 — Final Podium & Full Results

- Reveal อันดับ 3 → 2 → 1 เป็นจังหวะ แต่มี Skip Animation
- ผู้ชนะมีแสงสปอตไลต์/ตรา/แท่นรางวัล และการ์ดผู้เล่นเด่น
- Full Results เป็นตารางอ่านง่าย: Rank, Player, Party Score, Wins, Best Game
- ปุ่ม Rematch, Return to Lobby, New Party; อธิบายแต่ละปุ่มชัดเจน
- หาก Export/Share ยังไม่ implement ต้องไม่แสดงปุ่มหลอก

## Host Keyboard & Focus

- Keyboard gameplay mapping ต้องสอดคล้องกับ Game Adapter
- เมื่อ focus อยู่ใน text input/select/modal ให้ gameplay ไม่รับ keyboard event
- Esc เปิด pause/ปิด drawer ตามบริบท ไม่เปลี่ยน state แบบเงียบ
- ปุ่ม destructive ใช้ confirmation และป้องกัน double action

## กฎความหนาแน่น

- ปุ่มหลักต่อหน้าจอมีหนึ่งปุ่มเด่นที่สุด
- ปุ่มควบคุมฉุกเฉินเป็นสี/ตำแหน่งคงที่ตลอด Party
- รายละเอียด Diagnostics อยู่ใน Drawer/Modal แยก ไม่แสดง log ดิบตลอดเวลา
