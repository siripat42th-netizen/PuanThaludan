# รายงาน Acceptance ภาพฉากโหมดวิ่งฝ่าด่าน (Dash)

อัปเดต 14 ธันวาคม 2026

## ผลการตรวจ

รับรองไฟล์ภาพฉากหลังสำหรับ Dash ทั้ง 8 ด่านในระดับ Asset/Source Integration แล้ว โดยใช้ภาพที่มีอยู่ในโปรเจกต์เป็น runtime assets (ไม่ใช้ภาพคอนเซ็ปต์/โปสเตอร์ที่มีองค์ประกอบ gameplay ฝังอยู่)

| ด่าน | ชื่อด่าน | Runtime asset | ขนาด/รูปแบบ |
|---:|---|---|---|
| 1 | สะพานไม้ผุ | `assets/backgrounds/dash_stage_1_bridge.jpg` | 1600×900 JPEG |
| 2 | พายุลมแรง | `assets/backgrounds/dash_stage_2_storm.jpg` | 1600×900 JPEG |
| 3 | ลานน้ำแข็งลื่น | `assets/backgrounds/dash_stage_3_ice.jpg` | 1600×900 JPEG |
| 4 | ดงหินกลิ้งและระเบิด | `assets/backgrounds/dash_stage_4_volcano.jpg` | 1600×900 JPEG |
| 5 | โรงงานสายพานเลื่อน | `assets/backgrounds/dash_stage_5_factory.jpg` | 1600×900 JPEG |
| 6 | ทะเลทรายทรายดูด | `assets/backgrounds/dash_stage_6_desert.jpg` | 1600×900 JPEG |
| 7 | ปราสาทเลเซอร์ | `assets/backgrounds/dash_stage_7_laser.jpg` | 1600×900 JPEG |
| 8 | สะพานอวกาศไร้แรงโน้มถ่วง | `assets/backgrounds/dash_stage_8_space.jpg` | 1600×900 JPEG |

ตรวจด้วยการเปิดดู Contact Sheet และตรวจ metadata ของไฟล์ครบทั้ง 8 ภาพ: JPEG ถูกต้อง, ขนาด 16:9 ตรงตามมาตรฐาน runtime, RGB, ไม่มี EXIF, ไฟล์ไม่ซ้ำกัน และไม่มีข้อความ/HUD/ตัวละคร/สิ่งกีดขวางเกมแบบฝังในภาพฉากหลัง สิ่งกีดขวางที่มีผลกับการเล่นยังถูกสร้างและวาดโดยระบบเกมแยกต่างหาก

ไฟล์ภาพรวมสำหรับตรวจดู: `QA/dash_stage_artwork_acceptance_contact_sheet.jpg`

## การเชื่อมเข้าระบบ

- `src/core/constants.js`: `DASH_STAGES` กำหนด `bgKey` แยกตามด่าน 1–8
- `src/assets/asset-loader.js`: preload `bg_dash_1` ถึง `bg_dash_8`
- `assets/asset-manifest.json`: map `dash_1` ถึง `dash_8` ไปยังภาพตรงกับแต่ละด่าน
- `src/render/renderer.js`: เลือกภาพตาม `stageId` ผ่าน `DASH_STAGES` และวาดภาพในฉาก Dash

## การปรับปรุง viewport ในรอบนี้

เดิมภาพ 16:9 ถูกวาดเต็มหน้าจอทั้งหมด ซึ่งทำให้หน้าจอมือถือแนวตั้งแสดงภาพแบบ crop แคบตามอัตราส่วนจอ แก้ `drawFullBleedBackdropTo()` ให้คำนวณ `computePlayfieldViewport()` แล้ววาดภาพฉากเดียวกันซ้ำในกรอบสนามจริง พร้อมคงภาพบรรยากาศเต็มหน้าจอไว้ด้านหลัง ภาพบนจอแนวนอนที่ viewport เต็มหน้าจอยังคงพฤติกรรมเดิม

Parallax ambience ถูกผูกกับขนาดและตำแหน่ง viewport ที่คำนวณไว้ เพื่อไม่ให้ drift หลุดไปอยู่เหนือ/ใต้สนามบนจอ portrait หรือ superwide

ตัวอย่างผลคำนวณ viewport สำหรับ Dash: มือถือ 390×844 → สนาม 390×275 ที่ y=205; tablet/landscape 844×390 → สนาม 733×390 ที่ x=56; 1920×1080 → ใช้เต็มจอ; superwide 2560×900 → สนาม 1692×900 ที่ x=434

## การรักษากติกาเกม

รอบนี้เปลี่ยนเฉพาะการจัดวางภาพฉากและการตรวจ asset ไม่เปลี่ยน `src/games/dash.js`:

- Track bounds: `0.295` ถึง `0.865`
- Movement, collision, timing, scoring, bots, stage queue และ finish logic คงเดิม
- Tiles, shelters/wind, ice blocks, boulders/bombs, conveyors/gears, quicksand, lasers และ meteors ยังคงสร้าง/วาด/ชนจาก runtime code ไม่ได้ฝังลงในภาพพื้นหลัง

## ผลทดสอบอัตโนมัติ

`python3 tests/run_dash_artwork_acceptance_suite.py`

ผลล่าสุด: **8 PASS, 0 FAIL** ครอบคลุมมิติ/รูปแบบภาพ, ไฟล์ไม่ซ้ำ, manifest, stage catalog, asset preload, viewport-aware renderer และการคงแยก hazard/collision ออกจากพื้นหลัง

## ขอบเขตที่ยังไม่รับรอง

ผลนี้เป็น Asset/Source Acceptance จากไฟล์และโค้ด ไม่ใช่ Browser E2E acceptance ยังต้องทดสอบ Host/Player บน browser จริง โดยเฉพาะมือถือแนวตั้ง, tablet, superwide, การ crop ที่จอจริง, DPR/performance และการเชื่อมต่อข้ามเครือข่าย นอกจากนี้ยังต้อง build/install APK และทดสอบบน Android จริงตาม `Handoff/REMAINING_WORK_TH.md`
