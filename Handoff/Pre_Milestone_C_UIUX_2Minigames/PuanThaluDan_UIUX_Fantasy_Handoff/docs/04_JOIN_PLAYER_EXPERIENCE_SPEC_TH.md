# 04 — Join Player / Mobile Experience Specification

## หลักการ

มือถือคือ **Personal Game Controller** ไม่ใช่หน้าจอ Host ย่อส่วน ต้องเปิดมาแล้วเข้าใจภายในไม่กี่วินาทีว่าห้องไหน เชื่อมต่อหรือยัง และต้องกดอะไร

## M00 — Invite Landing

- โลโก้เกมและชื่อห้อง/รหัสห้องที่กำลังจะเข้า
- Network state: กำลังค้นหาห้อง / ติดต่อ Host / เชื่อมต่อสำเร็จ / ไม่พบห้อง
- Manual Room Code fallback
- หาก browser/device ไม่รองรับ แจ้งสาเหตุและทางเลือก ไม่แสดงหน้า Join ที่ใช้ไม่ได้

## M01 — Join Profile

- Nickname (จำกัดความยาวตามระบบเดิม), validation แบบทันที
- Character grid จาก MascotRegistry ปัจจุบัน; ไม่ hard-code จำนวน 18 หรือ 50
- Portrait selection มี selected ring และ preview card ขนาดใหญ่
- ปุ่ม Join เต็มความกว้าง; disabled เมื่อชื่อไม่ถูกต้อง/ยังไม่เลือกตัวละคร/ห้องเชื่อมไม่ได้
- ข้อความ Privacy: ใช้ชื่อเล่นเพื่อแสดงในห้อง ไม่ขอข้อมูลส่วนตัวอื่น

## M02 — Waiting Lobby

- Header: room code, connection badge, player count
- Self Card ใหญ่กว่าการ์ดเพื่อนเล็กน้อย พร้อม nickname/portrait
- Player strip/grid แสดงเพื่อนและ Ready state
- Primary CTA “พร้อมแล้ว” / “ยกเลิกพร้อม”
- Rule summary / controller test / sound toggle
- ห้ามซ่อน ready state ในเมนู

## M03/M04 — Ready Check & Countdown

- ปุ่ม Ready เปลี่ยน state ทันทีและให้ Host authoritative ack
- Countdown ตัวเลขใหญ่กลางจอ ใช้เสียง/สั่นตาม preference
- เมื่อ Host ยกเลิก Countdown แสดง “เริ่มช้าลงนิดหนึ่ง — รอเพื่อนอีกคน” ไม่ค้างเลขเก่า

## M05 — Game Intro

- ชื่อเกม, ภาพ/ฉากที่สื่อเกม, กติกา 1–2 ประโยค
- แสดงภาพปุ่มที่ใช้จริง เช่น แตะลูกศร, กดค้าง, กดรัว
- มี “เข้าใจแล้ว” หรือ Auto-transition สั้น ๆ ที่ผู้เล่นไม่ต้องกดซ้ำทุกครั้ง
- Game Intro ที่เกิดทุกเกมไม่ควรยาวเกินจำเป็น

## M06 — Live Controller Layout

**Portrait default:**
- Header 48–56 px: nickname/score/connection dot/help
- Live View 28–36% ของพื้นที่ที่เหลือ: Canvas crop/scale ที่ไม่ตัดสิ่งสำคัญ; ปุ่ม Expand
- Status/Objective strip: ระยะเวลา, phase, stage title, finished/spectator
- Control Area 45–55%: ปุ่มเฉพาะโหมด ขนาดใหญ่และมี feedback
- Safe bottom area รองรับ gesture bar/notch

**Landscape option:**
- Live View 55–65% ทางซ้าย
- Control Pad 35–45% ทางขวา
- ห้ามบังคับหมุนอุปกรณ์โดยไม่มีคำอธิบาย

## Controller ตามโหมด

### Free Stage

- Virtual joystick พร้อมตำแหน่ง knob ที่มี visual response
- Jump และ Cheer เป็นปุ่มคู่; Cheer แสดงแต้มเพิ่มเมื่อ Host ยืนยัน
- ป้องกันการลาก joystick ค้างหลังนิ้วหลุด/เปลี่ยนแอป

### Dance

- แผงปุ่ม 4 ทิศที่มีตำแหน่งคงที่ ไม่เปลี่ยนสีจนสับสน
- Sequence progress แสดงถูก/ผิดตามแต่ละ input
- Highlight คำสั่งถัดไป แต่ไม่เปิดเผย sequence เร็วเกินกติกา
- Combo feedback แบบสั้น; haptic เฉพาะ hit/miss หากเปิดไว้

### เออีไอโอยู

- ปุ่ม Hold ขนาดใหญ่กลางจอ พร้อมข้อความ “กดค้างเพื่อเดิน / ปล่อยเพื่อหยุด”
- Status Green/Yellow/Red ต้องใช้ทั้งสี + ข้อความ + รูปสัญลักษณ์
- เมื่อ Red: animation สื่อ “ปล่อยทันที” แต่ห้ามใช้ motion ที่ทำให้ข้อความอ่านยาก
- Pointer up, cancel, lost focus ต้องส่ง release เพื่อไม่ให้ตัวละครเดินค้าง

### Dash

- ปุ่ม Run ขนาดใหญ่ (rapid tap) อยู่ล่างขวาหรือกลาง
- ปุ่มหลบขึ้น/ลงแยกซ้าย/ขวาอย่างชัดเจน
- Stage label: 1/4–4/4 และชื่ออุปสรรค
- feedback เมื่อโดนชน/ลื่น/ติดลม ใช้ข้อความสั้น + สี/เสียง ไม่พึ่งสีอย่างเดียว

## M07/M08 — Round Result & Intermission

- Card ของฉัน: คะแนนดิบ/คะแนนรอบ/อันดับ/เหตุการณ์สำคัญ
- Party Total เป็นข้อมูลรองและไม่ทำให้เข้าใจว่าเป็นคะแนนเฉพาะรอบ
- Next Game card + countdown
- ระหว่าง intermission ให้เปิดคู่มือ/ตั้งเสียงได้ แต่ปุ่ม gameplay ไม่แสดง

## M09 — Final Result

- อันดับของฉันเด่นก่อน จากนั้นผู้ชนะและอันดับเต็ม
- ปุ่มกลับ Lobby / Rematch Vote (เฉพาะถ้ามีระบบโหวตจริง) / Leave Room
- หาก Host ยังไม่เริ่ม Rematch ให้บอกสถานะรอ Host

## M10/M11 — Spectator, Reconnect, Error

- Spectator: Live view + คำอธิบายว่ารอบนี้ลงแข่งไม่ได้และเวลาหรือเงื่อนไขรอบถัดไป
- Reconnecting: แสดงความพยายาม/สถานะและปุ่ม Retry เมื่อกดได้
- Disconnected: ไม่ใช้คำว่า Connected จน Host ยืนยัน
- หาก Session หมดอายุ ให้กลับหน้า Join โดยแจ้งว่าอาจต้องใส่ชื่อ/ตัวละครอีกครั้ง
- ปุ่ม Leave Room อยู่ในเมนู ไม่อยู่ติดกับ Run/Jump เพื่อป้องกันเผลอกด

## Thumb Reach & Touch

- Primary action อยู่ครึ่งล่างของจอในระยะนิ้วโป้ง
- Touch target ขั้นต่ำ 48×48 CSS px; ปุ่มหลัก 72 px ขึ้นไปตามโหมด
- ระยะห่างปุ่มหลักอย่างน้อย 8–12 px
- ใช้ Pointer Events และ handle pointerdown/up/cancel/blur/pagehide ให้ครบ
- ห้ามพึ่ง hover state
