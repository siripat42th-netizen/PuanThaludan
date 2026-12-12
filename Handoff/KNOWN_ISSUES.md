# KNOWN ISSUES & PENDING VERIFICATION — v1.2.10

1. **Real-Device Runtime & Visual Acceptance (`NOT VERIFIED` in sandbox):** ยังต้องทดสอบบนมือถือจริง Android Chrome + iOS Safari ผ่าน HTTPS และเก็บภาพหน้าจอจาก runtime จริงตาม `QA/DEVICE_TEST_MATRIX.md`
2. **Android APK Compile & Upgrade Install (`NOT VERIFIED` in sandbox):** ไม่มีไฟล์ `.apk` ที่คอมไพล์แล้วใน ZIP นี้ ต้องส่งขึ้น GitHub เพื่อให้ `.github/workflows/build-apk.yml` สร้างและทดสอบติดตั้งอัปเกรดทับเวอร์ชันเก่าบนเครื่อง Android จริง
3. **Static Hosting Trust Boundary (GitHub Pages):** หน้าเว็บนี้เป็น static site สาธารณะ หน้าล็อกพิธีกร (`PrivacyGate`) และ `robots.txt`/`noindex` เป็นเพียง **Host UI Gate / แนวกั้นเบื้องต้น** ไม่ใช่ระบบยืนยันตัวตนฝั่งเซิร์ฟเวอร์
4. **STUN-Only Default:** ใช้ Google STUN สาธารณะ (ไม่มี TURN secret ฝังในโค้ด) เครือข่ายที่บล็อก UDP/P2P เข้มงวดอาจต้องใช้โหมด 2 จอหรือเครือข่ายอื่น
