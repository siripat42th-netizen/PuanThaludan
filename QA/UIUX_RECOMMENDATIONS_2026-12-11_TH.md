# UI/UX Audit & Direction — ป่วนทะลุด่าน v1.2.0

## เป้าหมายภาพรวม

ยกระดับจาก “แฟนตาซีอาร์เคดที่มีปุ่มโดดเด่นจำนวนมาก” เป็น **Premium Play Interface** ที่ดูสะอาด เป็นระบบ และมีจุดโฟกัสชัดเจน โดยยังคงบรรยากาศ Astral Carnival (น้ำเงินรัตติกาล / ทอง / ฟ้า / งาช้าง) และใช้ artwork เกมเดิม

หลักคิด: **Premium = ลำดับชั้น + ความสม่ำเสมอ + ความรู้สึกตอบสนองที่ดี ไม่ใช่เงาและเอฟเฟกต์จำนวนมาก**

## 1. สิ่งที่ควรเก็บ

- แบรนด์ ป่วนทะลุด่าน / MAD DASH และโทน Astral Carnival
- ฉากเกมและตัวละคร 110 ตัว รวมถึง 6 โหมดเกม
- ปุ่ม action ที่มีขนาดแตะง่ายบนมือถือ
- แถบสถานะการเชื่อมต่อและคะแนนที่แสดงข้อมูลตามจริง
- Host mode / Player mode แยกหน้าที่กัน
- Mobile launcher ที่ให้ผู้เล่นกรอกรหัสห้อง และเปิด Host บนอุปกรณ์เดียวกันได้

## 2. สิ่งที่ควรลด

- ลด bevel, inset shadow, outer glow และ gradient ซ้อนบนปุ่มทั่วไป
- ลดจำนวนปุ่มที่แสดงพร้อมกัน โดยเฉพาะ Host control dock และ mobile header
- ลดกรอบการ์ดซ้อนการ์ด; ใช้พื้นหลัง/เส้นแบ่งแทนกล่องทุกส่วน
- ไม่ใช้สีทอง/ฟ้า/เขียว/แดงเป็นสีเน้นพร้อมกันในทุกปุ่ม
- ลด emoji ที่ไม่ช่วยให้เข้าใจคำสั่ง; เก็บ emoji เป็น visual cue เฉพาะ mode/action

## 3. ระบบออกแบบที่แนะนำ

### สี

- Base: `--night-950`, `--night-900`, `--night-800`
- Primary accent: gold สำหรับปุ่มเริ่ม/ยืนยัน/selected สำคัญ
- Secondary accent: cyan สำหรับสถานะ/ลิงก์/การเชื่อมต่อ
- Success / warning / danger ใช้เฉพาะสถานะตามความหมาย
- หลีกเลี่ยง glow รอบทุก card และ button

### Typography

- Kanit: heading, title, score, labels สั้น
- Sarabun: body copy, helper text, form labels, instructions ที่ยาว
- ใช้ตัวเลข tabular สำหรับ room code, timer และ score
- ข้อความไทยไม่ควรถูกตัดกลางคำหรือบีบจนอ่านยาก

### Spacing / Shape

- ใช้ spacing scale 4 / 8 / 12 / 16 / 24 / 32 px
- ใช้ radius หลัก 10 / 14 / 18 px ให้คงเส้นคงวา
- Card ใช้ border บาง 1px; เงาใช้ชั้นเดียวและเฉพาะพื้นผิวที่ลอยจริง
- ให้พื้นที่ว่างช่วยแยกส่วน แทนการใส่กรอบทุกกลุ่ม

### Button hierarchy

1. **Primary:** หนึ่งปุ่มหลักที่เด่นที่สุดต่อหน้าหรือขั้นตอน เช่น เริ่มปาร์ตี้ / เข้าห้อง / action สำคัญของ mode
2. **Secondary:** พื้นผิวเรียบ สีพื้นฐานและเส้นขอบบาง
3. **Tertiary / Utility:** ปุ่มไอคอนหรือ text button สำหรับเครื่องมือรอง พร้อม aria-label / tooltip
4. **Danger:** ใช้สีแดงอย่างประหยัดและมี confirmation เมื่อเป็นการออก/จบ/ล้าง

เกณฑ์: desktop ปุ่มใช้งานทั่วไปสูงอย่างน้อย 40–44px; mobile touch target อย่างน้อย 48×48px (หรือมี hit-area เทียบเท่า) โดยไม่ทำให้ปุ่มใหญ่จนเบียดสนาม

## 4. รายหน้าจอ

### A. Host — Desktop / GitHub Pages

ลำดับจากบนลงล่าง:
1. Brand + Room status + Host profile + Primary CTA “เริ่มปาร์ตี้”
2. แถบเลือก 6 โหมดที่กะทัดรัดและอ่านง่าย
3. เวทีเกม (พื้นที่หลัก)
4. Control dock แสดงเฉพาะค่าที่จำเป็นของโหมดปัจจุบัน
5. Roster rail ด้านขวา พับได้

เครื่องมือ QR, คะแนน, รายชื่อ, ตั้งค่า, คู่มือ, 2 จอ, เพลง, เสียง และ diagnostics ต้องมีตำแหน่งชัด แต่ไม่จำเป็นต้องเปิดพร้อมกันทั้งหมด

### B. Host — Tablet / Mobile / APK

ต้องออกแบบ responsive layout จริง ไม่ใช่เพียงย่อ desktop:
- คงเวทีเกมให้เห็นก่อน
- Header เหลือชื่อเกม/สถานะห้อง/ปุ่มหลักเท่าที่จำเป็น
- แถบ mode เป็น horizontal scroll พร้อม active state ชัด
- ย้าย bot setup, game-specific controls และ utility ลง “ตั้งค่าการเล่น” panel / bottom sheet
- แสดงเฉพาะ control ของ mode ที่เลือก
- Roster เป็น drawer/overlay ที่เปิดเมื่อผู้ใช้กดดู
- ปุ่มเริ่ม/พัก/จบ ต้องแตะได้ง่ายและมีการยืนยันใน action ที่ทำลาย state

**ห้าม** เอา control ทุก mode, bot count, difficulty และ log มาวางในแถวเดียวบนจอมือถือ

### C. Mobile Launcher — Android APK / small browser

- Join room เป็น primary path
- Input และปุ่มเข้าห้องต้องอยู่ในกลุ่มเดียวกันและอ่านชัด
- Host mode เป็น secondary action แยกชัด ไม่แย่งความเด่นจาก Join
- คู่มือเป็น tertiary action
- รองรับ safe area, keyboard เปิดแล้วไม่บังปุ่ม, scroll ได้ในแนวตั้ง
- ต้องระบุอย่างตรงไปตรงมาว่า APK host ไม่มี public URL สำหรับ QR โดยอัตโนมัติ; หากต้องการให้ผู้ใช้อื่นสแกน ให้ตั้งค่า GitHub Pages base URL หรือให้กรอกรหัสในแอป

### D. Mobile Player — Join / Character Select

- ขั้นตอนสั้น: ตรวจห้อง → ตั้งชื่อ → เลือกตัวละคร → เข้าห้อง
- แสดง connection status ตามจริง และไม่แสดง success ก่อน host acknowledge
- ค้นหาและ filter ตัวละคร 110 ตัวต้องยังใช้ได้
- ลดความสูงของ character picker โดยให้ grid มี scroll ภายในและ selected preview เห็นชัด
- ปุ่ม Join อยู่ในตำแหน่งที่หาเจอโดยไม่ต้องเลื่อนกลับไปด้านบน

### E. Mobile Player — Gameplay

- Header แสดง score + connection state เป็นหลัก
- Guide / music / haptic / leave อยู่ใน utility menu หรือพื้นที่รอง
- ในแต่ละ mode แสดงเฉพาะ control ที่เกี่ยวข้อง
- ปุ่มหลักเด่น 1 จุด; ปุ่มทิศทาง/เสริมใช้สีรองที่คงเส้นคงวา
- portrait: live preview ไม่กินพื้นที่จนเบียด controls
- landscape: live preview ซ้าย / controls ขวา โดยไม่มีปุ่มถูกตัด
- Fair Judgment ต้อง scroll อ่าน clue และ choices ได้โดยไม่ซ่อนสถานะการเลือก

## 5. Responsive verification matrix

| Platform / Screen | Viewport / Test |
|---|---|
| Host desktop | 1440×900, 1366×768, 1280×720 |
| Host compact desktop | 1024×768, 960×600 |
| Host phone | 390×844 และ 430×932 พร้อม `?host=1` |
| Mobile launcher | 360×800, 390×844, 430×932 |
| Player portrait | 390×844, 360×800 |
| Player landscape | 844×390, 932×430 |
| Android APK | โทรศัพท์ portrait/landscape และ tablet |
| GitHub Pages | iOS Safari + Android Chrome ผ่าน HTTPS |

## 6. Accessibility / usability

- อย่าปิด pinch zoom ด้วย viewport meta หากไม่มีเหตุผลจำเป็น
- keyboard focus ต้องเห็นชัดและ tab order ไม่กระโดด
- สีไม่ใช่สัญญาณเพียงอย่างเดียวสำหรับสถานะ
- ข้อความอธิบายสำคัญต้องอ่านได้บนฉากที่มีรายละเอียด
- reduced motion ต้องลด animation จริง
- ปุ่มแตะไม่ชิดกันเกินไป และ touch gesture ไม่แย่งการ scroll ปกติ
- ข้อความ loading / empty / offline / reconnect / error / disabled ต้องมีครบ

## 7. Definition of Done

- ทั้ง 6 modes ทำงานเหมือนเดิม
- ไม่มี horizontal overflow ยกเว้นแถบ mode ที่ตั้งใจให้เลื่อน
- ไม่มี text clipping, overlapping controls หรือปุ่มถูกบังด้วย safe area/keyboard
- ผู้ใช้ใหม่เข้าใจ flow Join / Host ได้โดยไม่ต้องเดาคำสั่ง
- ปุ่ม primary/secondary/utility แยกชั้นชัดเจน
- ไม่มี library/engine/build dependency ใหม่
- 106 regression checks เดิมยังผ่านทั้งหมด; เพิ่ม tests สำหรับ APK bootstrap และ Force UP safety
- ส่ง screenshot จากทุก viewport ใน matrix พร้อมระบุ browser/device
- ส่งไฟล์ diff และรายการไฟล์ที่เปลี่ยน; ห้ามกล่าวว่า real-device ผ่านหากไม่มีหลักฐานจริง
