# KNOWN ISSUES & PENDING VERIFICATION — v2.2.0 Hotfix (2026-12-12)

1. **Real-Device Runtime & Visual Acceptance (`NOT VERIFIED`):** ต้องทดสอบบน Android Chrome และ iOS Safari ผ่าน HTTPS รวมถึงตรวจ safe-area, การหมุนจอ และการ reconnect บนเครื่องจริง
2. **Android APK Compile & Upgrade Install (`NOT VERIFIED`):** โครงการมี Android Gradle wrapper project แต่สภาพแวดล้อมตรวจนี้ไม่มี Android SDK/Gradle สำหรับคอมไพล์ APK; ต้องตรวจผล GitHub Actions `Build Android APK` และติดตั้ง APK ที่สร้างได้จริง
3. **Live Multiplayer / P2P (`NOT VERIFIED`):** การทดสอบ Chromium ในสภาพแวดล้อมนี้บล็อกคำขอ CDN ภายนอก จึงยังยืนยัน PeerJS/STUN และการเล่นข้ามอุปกรณ์จริงไม่ได้
4. **Static Hosting Trust Boundary:** GitHub Pages เป็น static site สาธารณะ หน้า `PrivacyGate` เป็นเพียง Host UI Gate ไม่ใช่การยืนยันตัวตนฝั่งเซิร์ฟเวอร์
5. **STUN-Only Default:** เครือข่ายที่บล็อก UDP/P2P เข้มงวดอาจต้องใช้โหมด 2 จอหรือเครือข่ายอื่น; ยังไม่มี TURN relay กำหนดไว้ในชุดนี้
6. **Temporarily Retired Modes:** Relic Rush และ Fair Judgment ถูกซ่อนจากเมนู/playlist ใน v2.2.0 ไม่ควรนับเป็นโหมดที่พร้อมเล่นในรุ่นนี้

## กฎระบบและบันทึกการอัปเดต v2.2.4 (2026-12-12)
- **กฎเคลียร์ผู้เล่นออฟไลน์เกิน 10 นาที (Offline Auto-Purge 10 min):** ผู้เล่นที่หลุดการเชื่อมต่อหรือออฟไลน์ต่อเนื่องเกิน **10 นาที** (`HOST_PLAYER_OFFLINE_EXPIRE_MS = 600,000 ms`) จะถูกเคลียร์ออกจากห้องและล้างเซสชันอัตโนมัติทั้งฝั่งพิธีกรและฝั่งมือถือ และต้องเข้าห้องใหม่ทั้งหมด
- **ซิงก์ตัวละครพิธีกรจากหน้าแรก (Host Entry Avatar Sync):** เมื่อเลือกตัวละครที่หน้าจอก่อนเข้าฝั่งพิธีกร ตัวละครที่เลือกจะถูกนำไปใช้เป็นตัวละครของพิธีกรทันทีโดยไม่รีเซ็ตกลับเป็นมังกรค่าเริ่มต้น
- **จัดระเบียบหน้าจอด่านเต้น:** ซ่อนแถบแชทลอยระหว่างด่านเต้นและด่านทายคำถามไม่ให้ทับลูกศรโจทย์ และย้ายแถบตัวเลขลำดับ 1–4 ลงมุมซ้ายล่างไม่บังตัวละคร
