# รายการไลบรารีภายนอก ลิขสิทธิ์ และระบบสำรอง (v1.2.10)

เกม **ป่วนทะลุด่าน (MAD DASH)** พัฒนาด้วย HTML/CSS/Vanilla JavaScript/Canvas 2D และ Web Audio มาตรฐานเบราว์เซอร์โดยไม่ใช้ Game Engine หรือ UI Framework ภายนอก

| ไลบรารี | เวอร์ชันที่ล็อก | ลิขสิทธิ์ | ช่องทางหลัก (`crossorigin="anonymous"`) | ช่องทางสำรอง (Fallback) | พฤติกรรมเมื่อออฟไลน์/โหลดไม่ได้ |
|---|---|---|---|---|---|
| **PeerJS** | `1.5.4` | MIT | `https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js` | `https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js` | แจ้งสถานะออนไลน์ไม่พร้อมตามจริง คงการแสดงรหัสห้อง และใช้งานโหมด 2 จอบนเครื่องเดียวกันได้ |
| **QRCode.js** | `1.0.0` | MIT | `https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js` | `https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js` | แสดงการ์ดรหัสห้องขนาดใหญ่และลิงก์เชิญพร้อมปุ่มคัดลอกแทนภาพคิวอาร์ |
| **Google Fonts (Kanit + Sarabun + Noto Sans Thai)** | CSS2 Webfont | SIL OFL 1.1 | `https://fonts.googleapis.com/...` | ฟอนต์ไทยมาตรฐานในเครื่อง (`system-ui, -apple-system, sans-serif`) | ใช้ฟอนต์ระบบของเครื่องอัตโนมัติ อ่านภาษาไทยได้ครบถ้วน |

- **GitHub Pages** เป็นพื้นที่ฝากไฟล์เว็บแบบ Static (HTTPS) ไม่ใช่เซิร์ฟเวอร์เกมสด
- **Android APK** ใน `.github/workflows/build-apk.yml` สร้าง **Debug APK** (`PuanThaluDan_v1.2.10_QA-debug.apk` สำหรับทดสอบภายใน) และรองรับ **Release-signed APK** (`PuanThaluDan_v1.2.10_Release-signed.apk`) เมื่อตั้งค่า Keystore Secrets บน GitHub
