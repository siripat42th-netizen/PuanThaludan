# Handoff — แก้บอสล้ำเส้นชัย v2.5.5

## ต้นเหตุที่แก้
รุ่น 2.5.4 คำนวณจุดกึ่งกลางจาก `0.30 × bossSize` แต่ภาพบอสขยายได้สูงสุด `1.1236×` ทำให้ขอบขวาของ sprite ยังล้ำเส้นชัยประมาณ `0.262 × bossSize` ในช่วงโจมตี/คลั่ง ชุดทดสอบเดิมอนุญาต overlap นี้ จึงผ่านทั้งที่ภาพผิดจากเป้าหมาย

## วิธีแก้
- คำนวณ anchor โดยใช้ครึ่งความกว้าง sprite หลังขยายสูงสุดจริง
- เผื่อระยะจากเส้นชัย `max(16 px, 1.8% ของความกว้างสนาม)` และเผื่อ warning shake อีก 6 px
- วาดเส้นชัยหลังตัวบอสและ VFX เพื่อให้ marker ไม่ถูกเอฟเฟกต์บัง
- ใช้ renderer และ geometry ชุดเดียวกันใน Host Web/GitHub Pages, Android WebView และ User Join
- คงขนาด responsive 28% ของความกว้าง / 56% ของความสูง / สูงสุด 360 px
- ไม่แก้กติกา การเคลื่อนที่ finish threshold คะแนน หรือเงื่อนไขผู้ชนะ

## หลักฐานทดสอบ
- Geometry regression: 8 checks ผ่าน, 12 viewport combinations; clearance 17.0–37.5 px รวมช่วง peak lunge/enrage และ warning shake
- User Join integration: 20 checks ผ่าน
- Version/build metadata: 6 checks ผ่าน
- รวม targeted checks 34 ผ่าน / 0 fail
- Chromium visual harness: ใช้ Renderer และภาพ boss/background จริง 3 layout; ช่องว่างที่เห็นใน preview 24–29 px
- Full 49-suite batch: รอบล่าสุดทำเสร็จ 39 suites โดยไม่มี failure ก่อนหมดเวลาใน suite ที่ 40; ไม่อ้างว่าตรวจครบทั้ง 49 suites

## ยังไม่ได้ยืนยัน
- ยังไม่ได้ Deploy GitHub Pages จริง
- ยังไม่ได้ Compile/ติดตั้ง APK บนอุปกรณ์ Android จริง (Gradle/Android SDK ไม่พร้อมในสภาพแวดล้อมนี้)
- ยังไม่ได้ทดสอบ PeerJS/P2P ข้ามเครือข่ายบนอุปกรณ์จริง
