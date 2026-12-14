# ไลบรารีภายนอกและลิขสิทธิ์ — ป่วนทะลุด่าน

เกมพัฒนาด้วย HTML, CSS, Vanilla JavaScript, Canvas 2D และ Web Audio โดยไม่ใช้ Game Engine หรือ UI Framework เพิ่มเติม

| ไลบรารี | เวอร์ชัน | ลิขสิทธิ์ | การใช้งาน |
|---|---|---|---|
| PeerJS | 1.5.4 | MIT | การเชื่อมต่อผู้เล่นผ่านเครือข่าย Peer-to-Peer โดยใช้ CDN หลักและ fallback |
| QRCode.js | 1.0.0 | MIT | สร้าง QR Code สำหรับเข้าร่วมห้อง พร้อม fallback เป็นรหัสห้อง/ลิงก์ |
| Google Fonts: Kanit, Sarabun, Noto Sans Thai | CSS2 Webfont | SIL OFL 1.1 | ฟอนต์ UI พร้อม system font fallback |

CDN fallback ที่ pin เวอร์ชันไว้ในซอร์ส:

- PeerJS 1.5.4: `https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js`
- QRCode.js 1.0.0: `https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js`

ตัวโหลดจะใช้ URL สำรองจาก jsDelivr เมื่อ CDN หลักไม่พร้อมใช้งาน; หากโหลดไม่สำเร็จ ระบบยังแสดงรหัสห้อง/ลิงก์ให้ผู้เล่นเข้าร่วมได้โดยไม่พึ่ง QR Code

GitHub Pages เป็น static hosting ไม่ใช่ game server ส่วน Android APK ใช้ Android WebView wrapper และสร้างผ่าน `.github/workflows/build-apk.yml` โดยปัจจุบัน Gradle ระบุ `versionName 2.5.1` / `versionCode 29`
