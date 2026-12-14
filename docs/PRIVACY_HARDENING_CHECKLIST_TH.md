# แนวทางความปลอดภัย — ป่วนทะลุด่าน

## Static hosting boundary

- GitHub Pages เป็น static site สาธารณะ
- `PrivacyGate` และการซ่อนหน้า Host เป็น UI gate เท่านั้น ไม่ใช่การยืนยันตัวตนฝั่งเซิร์ฟเวอร์
- ห้ามใช้การล็อกหน้าเว็บนี้เพื่อเก็บความลับหรือปกป้องสิทธิ์ที่ต้องบังคับใช้จากฝั่ง server

## Token และ Android

- ห้ามฝัง GitHub PAT หรือ secret ลงใน source, `index.html`, assets หรือ APK
- กุญแจควบคุมที่ผู้ใช้กรอกต้องไม่ถูก hardcode ในแพ็กเกจ และต้องมีวิธีล้างตาม UI
- Android manifest กำหนด `android:allowBackup="false"`

## เครือข่าย

- การเชื่อมต่อ PeerJS/STUN มีข้อจำกัดตาม firewall และนโยบายเครือข่าย
- เครือข่ายที่ปิด UDP/P2P อาจต้องใช้วิธีเชื่อมต่อหรือเครือข่ายอื่น; แพ็กเกจนี้ยังไม่ได้กำหนด TURN relay
- ทดสอบ network reconnect และการจัดการห้องบนอุปกรณ์จริงก่อนใช้กับกิจกรรมสำคัญ
