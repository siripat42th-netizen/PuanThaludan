# สถานะข้อจำกัดและงานตรวจที่ยังไม่ยืนยัน — ป่วนทะลุด่าน

อัปเดต 17 ธันวาคม 2026

1. **Live Browser E2E — NOT VERIFIED:** Headless Chromium ผ่าน production renderer/pixel-acceptance harness แล้ว แต่ยังไม่ได้เปิดแอปที่ Deploy จริงเพื่อทดสอบ UI interaction, live PeerJS/P2P และ lifecycle บนอุปกรณ์
2. **Multiplayer/P2P — NOT VERIFIED:** ต้องทดสอบ PeerJS/STUN ระหว่างอุปกรณ์จริงและเครือข่ายต่างชนิด เครือข่ายที่บล็อก UDP/P2P อาจเชื่อมต่อไม่ได้ เนื่องจากชุดนี้ไม่ได้ตั้งค่า TURN relay
3. **Android APK / Device — NOT VERIFIED:** ต้องรัน GitHub Actions Build APK และติดตั้งทดสอบบนอุปกรณ์ Android จริง รวมทั้งตรวจ upgrade install, audio และการหมุนจอ
4. **Static-host security boundary:** GitHub Pages เป็น static hosting; Host UI Gate เป็นการกั้นหน้า UI ไม่ใช่การยืนยันตัวตนฝั่งเซิร์ฟเวอร์
5. **Character roster:** มีไฟล์ตัวละครจริง 52 ตัว; การขยาย roster เพิ่มยังเป็นงานที่ยังไม่เสร็จ (เป้าหมายย้อนหลัง 116 ตัว)
6. **Version metadata:** อัปเดต Android Gradle เป็น versionName 2.5.9 / versionCode 37 ให้ตรงกับรุ่นที่ส่งมอบแล้ว
7. **Dash art / VFX runtime:** Source/asset acceptance ของ 8 ด่านผ่านแล้ว แต่ crop, safe-area, DPR, frame time และ thermal behavior ต้องยืนยันบน Browser/มือถือจริง
8. **AEIOU boss placement:** บอสทั้ง 8 ตัวถูกจัดให้อยู่หลังเส้นชัย; ตรวจ alpha pixels ของ Sprite จริงรวมปลายหางด้วย production renderer 320 scenarios (8 bosses × 8 viewport profiles × 5 animation samples), 0 fail; ระยะ Alpha Sprite จากเส้นชัยต่ำสุด 21.44 px และจากขอบขวาต่ำสุด 18.16 px; ใน viewport 1838×1024 บอสเสือมีขนาดวาด 342.73 px และใช้ renderer ร่วมกันทั้ง Host Web, Android WebView และ User Join

## กฎการจัดการผู้เล่นออฟไลน์

ผู้เล่นที่ออฟไลน์ต่อเนื่องเกิน **10 นาที** จะถูกเคลียร์ออกจากห้องและต้องเข้าร่วมใหม่ (`HOST_PLAYER_OFFLINE_EXPIRE_MS = 600000`).

## เพิ่มเติมจาก QA User Join — 14 ธันวาคม 2026

9. **Direct QR Join — SOURCE FIXED:** QR ของ Host สร้าง URL พร้อม `?room=<roomCode>` รวมถึง PTD1; ต้อง deploy `index.html` รุ่นใหม่เพื่อให้ QR ที่สร้างใหม่เปลี่ยนตาม
10. **Living Lounge — LOCAL ONLY:** User เปิดลานอิสระ เดิน/แชตกับบอท 8 ตัวได้โดยไม่รอ Host และ callback network เก่าจะไม่เขียนทับสถานะ แต่แต่ละอุปกรณ์เป็นโลกแยกกัน ไม่ใช่ shared multiplayer
11. **Hostless shared multiplayer — NOT IMPLEMENTED:** ต้องเพิ่ม Cloudflare Worker + Durable Object/WebSocket room coordinator และตั้ง binding/route ฝั่ง Cloudflare ก่อน
12. **Host page code:** ค่า client-side Host page gate เปลี่ยนเป็น 005162; ต้อง deploy `site-config.json` พร้อม `index.html`; ไม่ใช่ server-side API authentication
13. **Narrow mobile header — SOURCE FIXED:** เพิ่ม CSS breakpoint ที่ 420px; ยังต้องยืนยันภาพบน Chrome Android จริง
