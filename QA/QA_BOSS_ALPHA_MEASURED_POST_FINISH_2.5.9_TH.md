# รายงาน QA: วัดขอบภาพบอสจริงและจัดตำแหน่งหลังเส้นชัย — v2.5.9

วันที่ตรวจ: 17 ธันวาคม 2026  
Release: 2.5.9 / Android versionCode 37

## สิ่งที่แก้

รุ่นก่อนคำนวณจากกรอบสี่เหลี่ยมของ Sprite ขนาด 1024×1024 ทำให้พื้นที่โปร่งใสถูกนับเป็นส่วนหนึ่งของบอส รอบนี้วัดกรอบ Alpha ที่มีพิกเซลจริงจากไฟล์ PNG แยกเป็นรายบอสทั้ง 8 ตัว และใช้ระยะจากจุดกึ่งกลางภาพไปยังขอบ Alpha ที่ไกลที่สุดเพื่อวางภาพอย่างปลอดภัย ทั้งสองด้านคำนึงถึงการกลับภาพแนวนอนในช่วง Idle

- ใช้ Alpha bounds ที่วัดจาก `assets/monsters/monster_*.png` โดยตรง ไม่รวมพื้นที่โปร่งใส
- นับรวมปลายหาง ปีก หนวด และส่วนยื่นทุกส่วนที่มี Alpha
- ขนาดวาดสูงสุด 350 px; ขนาดจริงถูกจำกัดตามพื้นที่หลังเส้นชัยของ viewport แต่ละแบบ ไม่ได้ลดเพราะ Aura
- คง peak lunge 1.1236× และระยะเผื่อ warning/camera motion
- คง finish line ที่ `x=0.76` และกติกาชนะเดิม

## ผลตรวจภาพจาก Production Renderer

Chromium headless ใช้ฟังก์ชัน `renderWorldToCanvas()` และ `drawGiantMonsterTo()` จริง แล้วสแกน Alpha pixels จากภาพที่วาดจริง ไม่ได้ตรวจจากการคำนวณตัวเลขอย่างเดียว

- 8 บอส × 8 viewport profiles × 5 animation samples = **320 scenarios**
- **320 PASS / 0 FAIL**
- ระยะ Alpha pixel ซ้ายสุดของ Sprite จากขอบเส้นชัย ต่ำสุด **21.44 px**
- ระยะ Alpha pixel ขวาสุดของ Sprite จากขอบสนาม ต่ำสุด **18.16 px**
- ในภาพอ้างอิง 1838×1024: บอส cat/เสือมีขนาดวาด **342.73 px**, ขอบ Alpha ที่วาดจริงอยู่ x=1464–1789; ขอบเส้นชัยด้านขวา x=1404.88; ระยะด้านหลังเส้น 59.12 px และระยะจากขอบจอ 49 px ในเฟรมปกติ

### ขนาดตาม viewport

| Viewport | ขนาดวาดต่ำสุด–สูงสุด |
|---|---:|
| Host Web landscape 1440×640 | 210.94–283.16 px |
| Android APK landscape 1280×720 | 226.92–304.61 px |
| User Join wide mobile 1536×648 | 223.83–300.46 px |
| Tablet landscape 844×390 | 118.55–159.14 px |
| Desktop 1920×1080 | 350 px |
| ภาพอ้างอิง 1838×1024 | 342.73–350 px |
| Superwide desktop 2560×900 | 312.43–350 px |
| Portrait 390×844 | 42.62–57.21 px |

หมายเหตุ: viewport แนวตั้งมีพื้นที่ด้านขวาหลังเส้นชัยจำกัดมาก จึงต้องย่อแบบ responsive เพื่อไม่ให้บอสล้ำขอบจอ; ในการเล่นจริง Android wrapper ตั้งค่าแนวนอนเป็นเป้าหมายหลัก

## Regression และขอบเขตที่ยังไม่ยืนยัน

- Automated regression: 49 suites / 341 assertions (ผลล่าสุดอยู่ที่ `QA/current_v259_regression_summary.txt`)
- ยังไม่ได้ Deploy GitHub Pages จริง
- ยังไม่ได้ Compile/Install APK บนอุปกรณ์ Android จริง
- ยังไม่ได้ทดสอบ live PeerJS/P2P ข้ามอุปกรณ์หรือเครือข่ายจริง

## หลักฐาน

- `QA/run_boss_visual_envelope_acceptance.py`
- `QA/boss_after_finish_actual_renderer_summary_v2.5.9.json`
- `QA/boss_after_finish_actual_renderer_log_v2.5.9.txt`
- `QA/boss_after_finish_tiger_preview_v2.5.9.png`
- `QA/boss_after_finish_all_8_preview_v2.5.9.png`
