# รายงานตรวจสอบระบบเกม ป่วนทะลุด่าน (MAD DASH)

**แพ็กเกจที่ตรวจ:** `PuanThaluDan_v1.1.0_MilestoneD_PagesCI.zip`  
**วันที่ตรวจ:** 11 ธันวาคม 2026  
**ขอบเขต:** ตรวจโครงสร้างไฟล์, build, automated regression suites, กติกา/ระบบคะแนนจาก source, asset integrity, GitHub Actions และความพร้อมของเอกสาร  
**ข้อกำหนดหลัก:** ห้ามเปลี่ยนเกมเดิม/ตัดโหมด/ลบตัวละคร

## 1. สรุปผล

- Build จาก `python3 build.py` สำเร็จ ขนาด `index.html` 560,062 bytes
- SHA-256 ของ `index.html`: `88710daf2daba716a531a482e99c848ed0ee4db38721caf5b2ce42b195e69cd6`
- Source baseline `Source/index.html` ถูกตรวจโดย regression suite ว่ายังคง hash เดิม
- Automated regression suites 11 ชุด: **98 PASS / 0 FAIL**
- ไม่พบไฟล์ภาพที่เสียจากการตรวจอ่าน/verify ไฟล์ภาพที่ใช้งานหลัก
- ไม่แก้ไฟล์ gameplay modules, game rules, character assets, scene assets หรือ source baseline

## 2. รายละเอียดชุดทดสอบ

| ชุดทดสอบ | PASS | FAIL | ขอบเขตหลัก |
|---|---:|---:|---|
| `run_m03_suite.py` | 23 | 0 | build ซ้ำได้, DOM/API เดิม, host input, party state machine, scoring |
| `run_m04_suite.py` | 10 | 0 | reconnect, message schema/rate limit, late join, mobile layout hooks |
| `run_mb_security_suite.py` | 10 | 0 | session token, identity binding, private unicast, roundId, replay/rate limits |
| `run_mc_reconnect_suite.py` | 10 | 0 | heartbeat, silent-drop, reconnect backoff, host recovery, STUN |
| `run_md_ci_deploy_suite.py` | 8 | 0 | CI, Pages, dependency/CDN fallback, URL validation, root structure |
| `run_v04_suite.py` | 6 | 0 | ตัวละคร 110 ตัว, บอท, BGM, live stage |
| `run_v06_guide_suite.py` | 6 | 0 | คู่มือ, character metadata, boss details, scoring guide |
| `run_v07_roster_bot_bgm_suite.py` | 6 | 0 | roster, bot personas, BGM, milestone scope |
| `run_v08_astral_ui_suite.py` | 5 | 0 | design tokens, host/mobile UI hooks, security preservation |
| `run_v09_relic_rush_suite.py` | 7 | 0 | Relic Rush integration, controls, security, gameplay rules |
| `run_v10_fair_judgment_suite.py` | 7 | 0 | Fair Judgment scenarios, private clues, voting, scoring |
| **รวม** | **98** | **0** | |

นอกจากนี้ได้รัน `node --check` กับ JavaScript bundle ที่ build แล้ว และตรวจการมีอยู่/ความสมบูรณ์ของไฟล์ภาพหลัก

## 3. ตรวจโหมดเกมและเนื้อหา

ยังคงครบ 6 โหมดหลัก ได้แก่ เวทีอิสระ, เต้นตามจังหวะ, เออีไอโอยู, วิ่งฝ่าด่าน, ชิงผลึกข้ามมิติ และตัดสินอย่างเป็นธรรม โดยโหมดปาร์ตี้อัตโนมัติใช้ 5 มินิเกม (ไม่รวมเวทีอิสระซึ่งเป็น lobby/free-play) ตาม playlist ใน `PartyDirector`

ตรวจพบ assets หลักดังนี้:

- ตัวละครเต็มตัว 110/110 ไฟล์ (`200×224`, RGBA)
- ภาพ portrait 110/110 ไฟล์ (`128×128`, RGBA)
- ภาพบอส 4/4 ไฟล์
- ฉากหลัง 7/7 ไฟล์
- ภาพสิ่งกีดขวาง 8/8 ไฟล์

ไม่เปลี่ยน asset กลุ่มใดในการตรวจรอบนี้

## 4. จุดที่แก้ไขได้โดยไม่เปลี่ยนเกม

### 4.1 GitHub Pages workflow — แก้แล้ว

เดิม `ci-build-test.yml` trigger เมื่อ push ไป `main` หรือ `master` แต่ `deploy-pages.yml` trigger เฉพาะ `main` จึงมีกรณีที่ CI ทำงานแต่ Pages deploy ไม่เริ่มเมื่อผู้ใช้ใช้ branch `master`

แก้ `deploy-pages.yml` ให้ trigger ทั้ง `main` และ `master` และปรับ README/คู่มือให้เลือก branch ที่ใช้งานจริง การแก้ไขนี้ไม่แตะโค้ดเกม

### 4.2 Android APK — ยังไม่มี workflow ในแพ็กเกจนี้

ตรวจไม่พบ Android project, Gradle wrapper หรือ `.github/workflows/build-apk.yml` ใน ZIP นี้ ไฟล์ workflow ที่มีอยู่ทำหน้าที่ build/test เว็บและ deploy GitHub Pages เท่านั้น หากต้องการ APK ต้องเพิ่ม Android wrapper และ pipeline แยกต่างหาก ไม่ใช่การกดรัน workflow ที่มีอยู่

## 5. UI/UX: จุดสังเกตและข้อเสนอ

**จุดที่ควรปรับ:** แถบหัวหน้าจอ Host รวมแบรนด์/รหัสห้อง, ปุ่มเลือก 6 โหมด และเครื่องมือหลายรายการไว้ใน flex-wrap เดียวกัน (`src/templates/body.html`, `src/styles/main.css`) จึงมีโอกาสแตกหลายแถวบนจอขนาดกลางและลดพื้นที่เวทีเกม

**แนวทาง:** แยกเป็น 3 ระดับโดยคงคำสั่งเดิมครบ ได้แก่ (1) แถบแบรนด์/ห้อง/เริ่มปาร์ตี้ (2) แถบเลือก 6 โหมด (3) แถบเครื่องมือรอง เช่น QR, คะแนน, รายชื่อ, ตั้งค่า, คู่มือ, เพลง, เสียง และสถานะ โดยอาจซ่อนเครื่องมือรองไว้ในเมนูเมื่อ viewport แคบ

ภาพแนวคิดอยู่ที่ `QA/References/host_dashboard_uiux_concept_2026-12-11.png` เป็น **ภาพอ้างอิงแนวจัดวางเท่านั้น** ไม่ใช่ screenshot จากเกมจริง QR ในภาพเป็นภาพจำลอง ตัวละคร/ฉากหลังไม่ใช่ assets จริงของแพ็กเกจ ห้ามนำ QR หรือภาพตัวละครใน mockup ไปแทนของจริง ต้องใช้ roster 110 ตัวและ backgrounds เดิม

**ไม่แนะนำให้รื้อ:** ตัวละคร 110 ตัว ฉากหลัก 4 ด่าน ฉากเออีไอโอยู ฉากเวทีเต้น และ palette Astral Carnival มีทิศทางภาพสอดคล้องกัน ควรเก็บไว้

## 6. ข้อเสนอแนะด้านกติกา (ยังไม่เปลี่ยนค่าใด)

- **Fair Judgment:** timer 60 วินาทีอาจสั้นสำหรับกลุ่มที่ต้องอ่านข้อความลับหลายคน เสนอให้ในอนาคตมีตัวเลือก 60/75/90 วินาที โดยเริ่มจากค่าเดิม 60 วินาทีและตัดสินจาก playtest จริงก่อนเปลี่ยน default
- **Fair Judgment:** ควรอธิบายบนหน้าจอผลลัพธ์ให้ชัดว่าคะแนนมีทั้งส่วนทีมและส่วนการเลือก/เหตุผลรายบุคคล (สูตรปัจจุบัน 70/30) เพื่อไม่ให้ผู้เล่นเข้าใจว่าต้องเลือกตามเสียงข้างมากเท่านั้น
- **Relic Rush:** คงกติกาเดิม max carry 3, ผลึกปกติ/ทอง 100/250, ฝากแท่นเพื่อรับแต้ม และ dash-bump เพื่อแย่งผลึก แนะนำให้คู่มือสรุป cooldown dash และการเคลื่อนที่ช้าลงเมื่อถือผลึกทองให้เห็นชัดขึ้น

เป็นข้อเสนอเพื่อ playtest ไม่ใช่การเปลี่ยนกติกาในแพ็กเกจนี้

## 7. ข้อจำกัดของการตรวจรอบนี้

- Browser-based end-to-end playthrough ไม่ได้รันสำเร็จใน environment นี้ เนื่องจาก browser navigation ถูกปฏิเสธโดย environment policy; จึงไม่รายงานว่า runtime browser test ผ่าน
- ยังไม่ได้เชื่อมต่อโทรศัพท์จริง, ทดสอบเครือข่ายข้าม Wi-Fi/mobile data, หมุนจอ, stress test หรือ soak test
- 98 PASS เป็นผล automated regression ตามชุดทดสอบที่แนบมา ไม่ใช่หลักฐานรองรับผู้เล่น 20–50 เครื่อง

## 8. สรุปการเปลี่ยนแปลงในแพ็กเกจที่ผ่านการตรวจ

1. เปลี่ยน trigger ของ GitHub Pages deployment ให้รองรับ `main` และ `master`
2. ปรับ README และคู่มือ deploy ให้สอดคล้องกับ branch trigger
3. เพิ่มรายงาน QA และภาพแนวคิด UI/UX
4. ระบุชัดว่า ZIP ปัจจุบันยังไม่มี APK build pipeline
5. **ไม่มีการแก้ gameplay, game rules, scoring code, artwork ตัวละคร หรือ artwork ฉากเกม**

**สถานะ:** ผ่าน automated regression; พร้อมทดสอบบน GitHub Pages ต่อ แต่ยังไม่ใช่ release acceptance ขั้นสุดท้ายจนกว่าจะทดสอบอุปกรณ์จริง
