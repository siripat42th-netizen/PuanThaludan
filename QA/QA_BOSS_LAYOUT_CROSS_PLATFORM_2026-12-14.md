# QA Report — AEIOU Boss Layout Cross-platform Fix

**วันที่ตรวจ:** 14 ธันวาคม 2026  
**Release:** `2.5.3` (`versionCode 31`)  
**Build SHA-256:** `a2acdfad6fbcf6623c8b30768aec770a15f7cf06ff8ffb3fa6258bb27b9ea852`

## ปัญหาที่แก้

- ก่อนแก้ Host Web/APK ใช้ขนาดบอสแบบ desktop ขณะที่ User Join ใช้ตัวคูณและเพดาน 256 px ทำให้ขนาดภาพบอสไม่สัมพันธ์กันเมื่อเทียบกันบน canvas ที่มี viewport ใกล้เคียงกัน
- สูตรเดิมหักครึ่งขนาด sprite และ clearance ออกจากตำแหน่ง x=0.76 จึงบังคับให้ตัวบอสทั้งตัวอยู่ก่อนเส้นชัย
- safe bound เดิมสำรองเพียง 1.10× ขณะที่จังหวะโจมตีพร้อม Enrage สามารถขยายเป็น 1.1236×

## การแก้ไข

1. รวมขนาดบอสเป็นสูตรเดียว `min(36% ของความกว้างสนาม, 76% ของความสูงสนาม, 480 px)` ไม่ขึ้นกับ Host/User Join หรือ mobile-detail flag
2. ยึดจุดกึ่งกลางบอสกับแนวเส้นชัย `x=0.76` ให้บอสคร่อมแนวเส้นชัย แทนการวางทั้งตัวอยู่ก่อนเส้น
3. เผื่อขอบตามสเกลสูงสุด 1.1236× พร้อมระยะปลอดภัยจากขอบขวา และใช้ขนาด helper เดียวกันทั้งตอนคำนวณ/วาดจริง
4. ไม่แตะ `src/games/aeiou.js` หรือ `src/games/dash.js`; finish threshold, movement, timing, collision, scoring, bots และ network protocol คงเดิม

## ตรวจทั้งสามช่องทาง

| ช่องทาง | เส้นทางแสดงผล | การแก้ที่ได้รับ |
|---|---|---|
| GitHub Pages Host | `resizeStage()` → `renderWorldToCanvas()` | Shared renderer + shared geometry |
| Android APK Host | Android WebView โหลด generated `index.html` จาก asset bundle ที่ workflow สร้างจาก `build.py` | Shared renderer + shared geometry; version 2.5.3/code31 |
| User Join | live frame → `decodeLiveFrame()` → `renderWorldToCanvas(liveCtx,...)` | Shared renderer + ไม่มี mobile boss size override |

## ผลตรวจ

- **Regression:** 49 suites / 336 assertions PASS / 0 FAIL
- **Boss layout suite:** 9 checks PASS / 0 FAIL
- **Geometry:** 10 viewport combinations PASS; Host/User size และ anchor เท่ากันเมื่อ viewport เท่ากัน
- **Runtime harness:** โหลด application inline script ใน Chromium และเรียก Renderer จริงด้วย Canvas context สำหรับ phone portrait, phone landscape, tablet portrait, desktop และ superwide; render call ผ่านและ helper คืนค่าที่ตรงกัน
- **Build:** `build.py` ผ่าน; hash ข้างต้นเป็น generated `index.html`

## ข้อจำกัด

- Chromium navigation ไป localhost/file ถูก environment block; ใช้ inline runtime harness แทนการเปิดเว็บจริง จึงยังไม่ถือว่า deployed GitHub Pages E2E ผ่าน
- ไม่มี Android SDK/ADB จึงยังไม่ได้ compile/install APK หรือทดสอบ Android WebView บนอุปกรณ์จริง
- ยังไม่ได้ทดสอบการหมุนจอจริง, safe-area, frame rate, PeerJS join และ P2P ข้ามเครือข่ายจริง
