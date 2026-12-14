# สถานะข้อจำกัดและงานตรวจที่ยังไม่ยืนยัน — ป่วนทะลุด่าน

อัปเดต 14 ธันวาคม 2026

1. **Browser E2E — NOT VERIFIED:** สภาพแวดล้อมตรวจนี้ไม่สามารถเปิด Chromium ไปยัง local HTTP/file URL ได้ จึงยังไม่มีผลทดสอบ flow ผู้เล่นจริงใน browser
2. **Multiplayer/P2P — NOT VERIFIED:** ต้องทดสอบ PeerJS/STUN ระหว่างอุปกรณ์จริงและเครือข่ายต่างชนิด เครือข่ายที่บล็อก UDP/P2P อาจเชื่อมต่อไม่ได้ เนื่องจากชุดนี้ไม่ได้ตั้งค่า TURN relay
3. **Android APK / Device — NOT VERIFIED:** ต้องรัน GitHub Actions Build APK และติดตั้งทดสอบบนอุปกรณ์ Android จริง รวมทั้งตรวจ upgrade install และการหมุนจอ
4. **Static-host security boundary:** GitHub Pages เป็น static hosting; Host UI Gate เป็นการกั้นหน้า UI ไม่ใช่การยืนยันตัวตนฝั่งเซิร์ฟเวอร์
5. **Character roster:** มีไฟล์ตัวละครจริง 52 ตัว; การขยาย roster เพิ่มยังเป็นงานที่ยังไม่เสร็จ
6. **Version metadata:** Android Gradle ระบุ 2.5.1 / code 29 แต่ manifest สื่อและมาสคอตระบุ 2.5.2 ต้องกำหนดเลขเวอร์ชันกลางก่อนปล่อยรุ่นถัดไป
7. **Dash art / VFX runtime:** Asset/Source Acceptance ของฉาก 8 ด่านและ regression สำหรับ VFX บอส/บรรยากาศ Dash ผ่านแล้ว (45 suites / 288 assertions) และ Renderer รองรับ viewport สำหรับ portrait/superwide แต่ภาพที่แสดงจริง, safe-area, DPR และ performance ยัง NOT VERIFIED บน Browser/มือถือจริง

## กฎการจัดการผู้เล่นออฟไลน์

ผู้เล่นที่ออฟไลน์ต่อเนื่องเกิน **10 นาที**จะถูกเคลียร์ออกจากห้องและต้องเข้าร่วมใหม่ (`HOST_PLAYER_OFFLINE_EXPIRE_MS = 600000`).
