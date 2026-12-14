# รายงาน QA: User Join / Living Lounge / Mobile Header / Host Page Code

วันที่ตรวจ: 14 ธันวาคม 2026  
รุ่นแพ็กเกจ: User Join Lounge UI Fix

## สิ่งที่แก้ไข

1. **QR เข้าห้องโดยตรง** — `getJoinUrl()` เติม `?room=<ROOM_CODE>` เสมอ รวมถึงห้องหลัก `PTD1` ทำให้ `resolveInitialRoute()` เลือกหน้า Player แทน Launcher
2. **สถานะลานอิสระแยกจากออนไลน์** — เพิ่มสถานะ `lounge` และป้องกัน callback / retry เก่าจาก PeerJS เขียนทับสถานะของลานอิสระ
3. **เข้าเดินเล่นโดยไม่รอ Host** — เพิ่มปุ่ม `เข้าเดินเล่นทันที (ไม่ต้องรอ Host)` บนหน้า Join ผู้เล่นเดิน/แชตกับบอท 8 ตัวผ่าน local simulation ได้จากอุปกรณ์นั้น
4. **Mobile header** — เพิ่ม CSS สำหรับความกว้างไม่เกิน 420px จำกัดความกว้างชื่อ สถานะเชื่อมต่อ ปุ่มเสียง และเมนูเพิ่มเติม เพื่อไม่ให้แถบด้านขวาล้นขอบจอ
5. **Host page code** — เปลี่ยน SHA-256 ของรหัสหน้า Host เป็น `005162` ในทั้ง `site-config.json` และค่าเริ่มต้น `PrivacyGate`; การตรวจ Host gate ทำเฉพาะ route `host` ไม่ได้ครอบหน้า User (`?room=`)
6. คงข้อความแจ้งความเป็นส่วนตัวของชื่อเล่น และเพิ่มคำอธิบายว่าลานอิสระทำงานบนอุปกรณ์นี้

## ผลตรวจอัตโนมัติ

- 49 ไฟล์ชุดทดสอบ
- 326 assertions ผ่าน
- 0 assertions ไม่ผ่าน
- Build สำเร็จ
- `node --check` ของ inline JavaScript ใน `index.html` ผ่าน
- ตรวจค่า SHA-256 ของ Host page code ตรงกับ `005162`
- ตรวจ QR routing: URL ที่สร้างจะมีรูปแบบ `...?room=PTD1`

Build SHA-256: `eafda3b205050a0cb2213807ad9fd0324777e2248c9804cd404194eb31532893`

## ข้อจำกัดที่ต้องแยกให้เข้าใจ

### ลานอิสระในแพ็กเกจนี้

เป็นโลกจำลอง local ต่ออุปกรณ์: ผู้เล่นเข้าได้ทันที เดินเล่น ส่งแชต และคุยกับบอท 8 ตัวได้ โดยไม่ต้องรอ Host แต่ผู้เล่นคนละเครื่องจะไม่เห็นตำแหน่ง/ข้อความของกันและกันในโหมดนี้

### หากต้องการ Multiplayer แบบไม่มี Host

ต้องมีบริการกลางออนไลน์คอยประสาน state, ตำแหน่ง, และ chat ของห้อง แม้หน้า Host ปิดอยู่ เช่น Cloudflare Durable Objects ที่รองรับ WebSocket connections สำหรับห้องแชต/เกมหลายไคลเอนต์ โครงการ GitHub static client ปัจจุบันไม่มี Worker/ Durable Object source หรือ binding สำหรับบริการนี้ จึงยังไม่สามารถอ้างว่าได้เพิ่ม multiplayer แบบ shared hostless แล้ว

### เครือข่าย Host–User

ยังต้องทดสอบ P2P ระหว่างโทรศัพท์และเครื่อง Host จริง โดยเฉพาะต่างเครือข่าย/NAT; การตรวจซอร์สและ automated tests ไม่สามารถยืนยันคุณภาพการเชื่อมต่อจริงได้

### Browser / Device

การจัดวาง header ใช้ responsive CSS และตรวจ source/regression แล้ว แต่ยังไม่ได้ยืนยัน screenshot จาก Chrome Android จริงในรอบนี้

## ข้อกำหนดการนำขึ้นใช้งาน

ต้อง deploy ทั้ง `index.html`, `site-config.json`, โฟลเดอร์ `assets/` และไฟล์โปรเจกต์ที่เกี่ยวข้องจากแพ็กเกจเดียวกัน หากอัปเดตเฉพาะ `index.html` แต่ไม่อัปเดต `site-config.json` รหัส Host บนเว็บที่เผยแพร่อาจยังอิงค่าเดิม

รหัส `005162` เป็น client-side UI gate สำหรับหน้า Host ตามที่ร้องขอ ไม่ใช่การยืนยันตัวตนฝั่งเซิร์ฟเวอร์สำหรับ API/backend
