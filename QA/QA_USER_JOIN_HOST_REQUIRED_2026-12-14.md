> Historical baseline report for release 2.5.3. Host-required User Join behavior remains retained; current package metadata and boss visual acceptance are documented in `docs/BUILD_INFO.txt` and `QA/QA_BOSS_LAYOUT_CROSS_PLATFORM_2026-12-14.md.

# QA Report — Host-required User Join

**ตรวจวันที่:** 14 ธันวาคม 2026  
**Release in this package:** `2.5.3` (`versionCode 31`; Host-required User Join changes from 2.5.2 are retained)  
**Build:** `index.html`  
**Build SHA-256:** `a2acdfad6fbcf6623c8b30768aec770a15f7cf06ff8ffb3fa6258bb27b9ea852`

## สรุป

เปลี่ยนระบบ User Join ให้ใช้ห้องสดของ Host เท่านั้น ไม่มีทางเข้าลานอิสระหรือการ fallback ไปเล่นกับบอทบนเครื่อง User เมื่อค้นหา Host ไม่พบ หน้า User จะรอและค้นหา Host ซ้ำอัตโนมัติจนกว่าจะเชื่อมต่อได้หรือผู้ใช้ออกจากหน้า

**Automated regression:** 49 suites / 336 assertions PASS / 0 FAIL  
**Join-specific suite:** 20 checks PASS / 0 FAIL  
**Reconnect suite:** 10 checks PASS / 0 FAIL  
**JavaScript syntax:** 25 source files + 1 inline script block PASS  
**Build:** deterministic; repeated build produced the same SHA-256 above.

## ปัญหาที่พบและการแก้ไข

1. **มีทางเข้า Hostless อยู่ในหน้า User:** ปุ่ม `mJoinLoungeBtn` และ launcher shortcut เคยเรียก local lounge ทำให้ผู้เล่นไม่ได้เชื่อมกับ Host จริง ปิดปุ่ม/ทางลัดทั้งหมด และเปลี่ยน `startLocalLivingLounge()` เป็น fail-closed no-op โดยไม่มี caller เหลืออยู่
2. **การลองเชื่อมต่อหยุดหลังครบจำนวนครั้ง:** เดิม retry เกิน 8 ครั้งจะเปลี่ยนเป็น failed และรอให้ผู้ใช้กดเอง ปรับเป็น retry ต่อเนื่องแบบ exponential backoff โดยหน่วงสูงสุด 10 วินาที พร้อมแสดงข้อความว่ากำลังรอ Host
3. **callback จาก connection รอบก่อนทับสถานะใหม่:** เพิ่ม attempt generation, ทำลาย Peer/Connection เก่าก่อน retry และละเว้น callback ที่ไม่ใช่ attempt ปัจจุบัน
4. **PeerJS / DataConnection เปิดไม่สำเร็จแล้วค้าง:** เพิ่ม timeout 15 วินาทีสำหรับ Peer open และ DataConnection open; เมื่อหมดเวลาจะเริ่มรอบค้นหา Host ใหม่
5. **ส่ง join แล้วไม่มีการยืนยัน:** เพิ่ม join-ACK timeout 9 วินาที คืนปุ่ม Join และแสดงข้อความว่า Host ยังไม่ยืนยัน
6. **ยืนยันเข้าห้องโดยข้อมูลไม่ครบ/ผิดห้อง:** User รับ `join_ack` เมื่อ room code ตรงกัน มี player ID และ session token และมาจาก transport ปัจจุบันเท่านั้น ฝั่ง Host ส่ง ACK แบบ private unicast กลับ connection ที่ขอ join
7. **Host ปิดแล้วเปิดห้องเดิมใหม่ไม่ได้:** เดิม `room_closed` ทำให้ Client เข้าสถานะ terminal และซ่อนปุ่มเชื่อมใหม่ ปรับให้ User กลับหน้า Join และค้นหา Host ต่อโดยอัตโนมัติ เมื่อ Host กลับมาออนไลน์ ผู้ใช้กด Join อีกครั้งเพื่อยืนยันเข้าห้อง
8. **Host เองเปิดช่องออนไลน์ไม่สำเร็จ:** เพิ่มการลองโหลด PeerJS CDN และเปิด Peer ใหม่อัตโนมัติ รวมถึง retry หลัง signaling หลุด; Host จะแสดงสถานะออนไลน์พร้อมรับผู้เล่นเมื่อ Peer เปิดสำเร็จเท่านั้น
9. **QR / room routing:** QR มี `?room=<roomCode>` และหน้าเริ่มต้น route ไป Player ของห้องที่ระบุโดยตรง; หน้า Host แสดงคำเตือนให้รอจนสถานะออนไลน์ก่อนแชร์ QR
10. **มือถือ:** คงกฎ responsive ของ header จอแคบไม่เกิน 420px และคงรหัส Host `005162` (ตรวจ hash ที่ `site-config.json` และ `privacy-gate.js`)

## วิธีทำงานหลังแก้ไข

- **Host ยังไม่ออนไลน์:** User ค้างที่หน้า Join พร้อมสถานะกำลังรอ Host; ระบบค้นหาใหม่ต่อเนื่อง ไม่สร้างห้องจำลองและไม่เข้าลานอิสระ
- **Host เปิดห้อง:** เมื่อ PeerJS ของ Host ออนไลน์และ DataConnection เปิด ผู้ใช้ที่กด Join ค้างไว้จะส่งคำขอ join และรอ private `join_ack`
- **Host ปิดห้อง:** User กลับหน้า Join และรอค้นหา Host ห้องเดิม; เมื่อ Host เปิดใหม่ ผู้ใช้กด Join เพื่อยืนยันอีกครั้ง
- **สัญญาณขาดหลังเข้าเกม:** ระบบสร้าง connection รอบใหม่และส่งข้อมูล session เดิมกลับไปเพื่อ reconnect หาก Host ยังมี session นั้นอยู่
- **Embedded 2-screen:** โหมดทดสอบ Host/Player บนเครื่องเดียวคงไว้และแยกจากเส้นทาง User Join จริง

## ข้อจำกัดที่ยังต้องทดสอบกับอุปกรณ์จริง

การตรวจในชุดนี้เป็น source-level regression และ build validation ไม่ใช่การทดสอบ PeerJS ระหว่างมือถือกับคอมพิวเตอร์ผ่านเครือข่ายจริง Chromium ในสภาพแวดล้อมตรวจงานถูกบล็อกการเปิด local browser (`ERR_BLOCKED_BY_ADMINISTRATOR`) และไม่มี Android device/ADB สำหรับติดตั้งทดสอบ

โค้ดปัจจุบันกำหนด ICE server เป็น **STUN สาธารณะเท่านั้น และยังไม่มี TURN relay** เครือข่ายบางประเภท เช่น symmetric NAT, CGNAT หรือ firewall ขององค์กร อาจไม่ยอมให้ WebRTC เชื่อมตรงได้ แม้ Host และ User จะแสดงว่าพร้อมแล้ว หากทดสอบข้ามเครือข่ายแล้วยังเชื่อมไม่ได้ ขั้นต่อไปคือเพิ่ม TURN service พร้อมการออก credential ฝั่ง server อย่างปลอดภัย ไม่ควรฝัง secret ไว้ใน `index.html`

ก่อนใช้จริง ให้ Deploy `index.html`, `site-config.json`, `assets/` และ workflow/ไฟล์โครงการรุ่นนี้ จากนั้นเปิด Host จนเห็น “ออนไลน์พร้อมรับมือถือ” แล้วจึงสร้าง/แชร์ QR ใหม่ ทดสอบจาก Android Chrome ทั้ง Wi-Fi เดียวกันและเครือข่ายมือถือแยกกัน

## ไฟล์หลักที่แก้

- `src/ui/mobile-controller.js`
- `src/network/peer-adapter.js`
- `src/ui/host-ui.js`
- `src/templates/body.html`
- `src/styles/main.css`
- `src/core/constants.js`
- `android/app/build.gradle`
- `.github/workflows/build-apk.yml`
- `index.html` (generated build)

ผลทดสอบราย suite อยู่ใน `QA/final_regression_logs/`; สรุปเครื่องอ่านได้ใน `QA/final_regression_summary.json`.
