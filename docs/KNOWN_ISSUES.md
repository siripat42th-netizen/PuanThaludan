# สถานะข้อจำกัดและงานตรวจที่ยังไม่ยืนยัน — ป่วนทะลุด่าน

อัปเดต 14 ธันวาคม 2026

1. **Live Browser E2E — NOT VERIFIED:** Headless Chromium ผ่าน production renderer/pixel-acceptance harness แล้ว แต่ยังไม่ได้เปิดแอปที่ Deploy จริงเพื่อทดสอบ UI interaction, live PeerJS/P2P และ lifecycle บนอุปกรณ์
2. **Multiplayer/P2P — NOT VERIFIED:** ต้องทดสอบ PeerJS/STUN ระหว่างอุปกรณ์จริงและเครือข่ายต่างชนิด เครือข่ายที่บล็อก UDP/P2P อาจเชื่อมต่อไม่ได้ เนื่องจากชุดนี้ไม่ได้ตั้งค่า TURN relay
3. **Android APK / Device — NOT VERIFIED:** ต้องรัน GitHub Actions Build APK และติดตั้งทดสอบบนอุปกรณ์ Android จริง รวมทั้งตรวจ upgrade install, audio และการหมุนจอ
4. **Static-host security boundary:** GitHub Pages เป็น static hosting; Host UI Gate เป็นการกั้นหน้า UI ไม่ใช่การยืนยันตัวตนฝั่งเซิร์ฟเวอร์
5. **Character roster:** มีไฟล์ตัวละครจริง 52 ตัว; การขยาย roster เพิ่มยังเป็นงานที่ยังไม่เสร็จ (เป้าหมายย้อนหลัง 116 ตัว)
6. **Version metadata:** อัปเดต Android Gradle เป็น versionName 2.5.9 / versionCode 37 ให้ตรงกับรุ่นที่ส่งมอบแล้ว
7. **Dash art / VFX runtime:** Source/asset acceptance ของ 8 ด่านผ่านแล้ว แต่ crop, safe-area, DPR, frame time และ thermal behavior ต้องยืนยันบน Browser/มือถือจริง
8. **AEIOU boss placement:** บอสทั้ง 8 ตัวถูกจัดให้อยู่หลังเส้นชัย; ตรวจ alpha pixels ของ sprite รวมปลายหางและ visual envelope ด้วย production renderer 280 scenarios (8 bosses × 7 viewport profiles × 3 phases พร้อม animation samples), 0 fail; ระยะปลายหางต่ำสุด 25.44 px และใช้ renderer ร่วมกันทั้ง Host Web, Android WebView และ User Join

## กฎการจัดการผู้เล่นออฟไลน์

ผู้เล่นที่ออฟไลน์ต่อเนื่องเกิน **10 นาที** จะถูกเคลียร์ออกจากห้องและต้องเข้าร่วมใหม่ (`HOST_PLAYER_OFFLINE_EXPIRE_MS = 600000`).
