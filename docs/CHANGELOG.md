# บันทึกการส่งมอบ — ป่วนทะลุด่าน

## 2.5.3 — AEIOU Boss Finish Anchor & Cross-platform Renderer Fix (14 Dec 2026)

- แก้ตำแหน่งบอส AEIOU ที่เคยถูกวางทั้งตัวก่อนเส้นชัย ให้จุดกึ่งกลางบอสยึดแนวเส้นชัย `x=0.76` แทน จึงเห็นบอสคร่อมจุดเส้นชัย ไม่ใช่กองอยู่ก่อนเส้นชัยทั้งหมด
- รวมสูตรคำนวณขนาดบอส Host Web, Android APK WebView และ User Join ให้ใช้สัดส่วนเดียวกัน ไม่จำกัดขนาด User Join ไว้ที่ 256 px อีกต่อไป
- เผื่อขอบภาพสูงสุดสำหรับจังหวะโจมตีและ Enrage (1.1236×) พร้อมระยะปลอดภัยจากขอบสนาม
- คง finish threshold `x=0.76`, movement, timing, collision, scoring, bots และ network protocol เดิม
- อัปเดต Android เป็น `versionName 2.5.3` / `versionCode 31` และ asset manifests ให้ตรงกัน
- เพิ่ม regression ตรวจเส้นทาง Host/User/APK และ geometry 10 viewport combinations

## 2.5.2 — Host-required User Join (14 Dec 2026)

- ปิด Hostless Living Lounge และ launcher shortcut; User ต้องรอ Host เปิดห้องออนไลน์จริงก่อนเข้าห้อง
- QR ส่งไป `?room=<roomCode>` โดยตรง; ตรวจห้องและ route ตอนเปิด
- เพิ่ม automatic retry แบบ backoff ต่อเนื่องฝั่ง User/Host, Peer/data-channel/join-ACK timeouts และ invalidation ของ stale callbacks
- ตรวจ `join_ack` ว่าตรง roomCode, playerId, sessionToken และ transport ปัจจุบัน
- ปรับ header มือถือแคบไม่ให้แถบควบคุมล้นจอ
- 49 regression suites / 334 assertions PASS / 0 FAIL; P2P ข้ามอุปกรณ์และ TURN ยังต้องทดสอบบนเครือข่ายจริง


## Full System QA + AEIOU Boss Finish-Line Layout Fix — 14 ธันวาคม 2026

> หมายเหตุ: รายละเอียดในหัวข้อนี้เป็น snapshot ก่อน hotfix รุ่น 2.5.3; แนวทางจัดวางบอสแบบขอบภาพอยู่ก่อนเส้นชัยถูกแทนที่แล้วด้วยการยึดจุดกึ่งกลางบอสที่แนวเส้นชัย ดูหัวข้อ 2.5.3 ด้านบน

- แก้ภาพบอส AEIOU ที่เดิมอยู่หลังเส้นชัย (`boss x=0.88`, finish line `x=0.76`) ให้ขอบ sprite อยู่ก่อนเส้นชัยพร้อม responsive clearance บนมือถือ/แท็บเล็ต/เดสก์ท็อป
- ใช้ helper คำนวณขนาดบอสตัวเดียวกันทั้งตอนจัดตำแหน่งและตอนวาดจริง ป้องกันขนาดคำนวณไม่ตรงกัน
- ไม่เปลี่ยน finish threshold, movement, timing, collision, scoring, Bot หรือ network gameplay
- เพิ่ม regression `run_v260_aeiou_boss_finish_line_layout_suite.py`; ตรวจ geometry 8 viewport combinations
- ตรวจรวมล่าสุด 47 suites / 308 assertions PASS, 0 FAIL; source JS, bundle syntax, asset manifest และ deterministic build ผ่าน
- Browser E2E/Android physical device/P2P ยัง NOT VERIFIED ตามข้อจำกัด environment; ดู `QA/QA_REPORT_FULL_SYSTEM_VISUAL_REGRESSION_2026-12-14.md`

## Boss Artwork Scale-Up — 14 ธันวาคม 2026

- ยกระดับภาพบอส AEIOU ครบ 8 ตัวเป็น PNG 1024×1024 RGBA พร้อมรักษาเส้นทางไฟล์และรหัสบอสเดิม
- ปรับภาพให้ตัวละครกินพื้นที่ canvas มากขึ้น เพิ่มความคมชัด/คอนทราสต์ และแสงขอบธาตุแบบนุ่มโดยคงพื้นหลังโปร่งใส
- แมวยักษ์ได้รับภาพวาดแนวใหม่ที่ใหญ่และดุดันขึ้น; บอสอีก 7 ตัวคงซิลูเอต/เอกลักษณ์ต้นฉบับ พร้อมอัปสเกลและปรับแสงสีเพื่อรักษาความต่อเนื่องของคาแรกเตอร์
- ขยายขนาดบอสในสนามเป็น 42% ของความกว้างมือถือ / 40% ของความกว้างเดสก์ท็อป พร้อมเพดาน 256/480 px และ safe bounds ระหว่างท่าโจมตี
- เพิ่ม ground aura / วงพลังใต้ตัวบอส และเพิ่มความชัดของป้ายชื่อ รองรับ Reduced Motion / Low FX เช่นเดิม
- ตรวจภาพทั้ง 8 ไฟล์: 1024×1024, RGBA, มุมโปร่งใส, ไม่มี EXIF และซิลูเอตอยู่ครบใน canvas
- เพิ่ม `tests/run_boss_artwork_acceptance_suite.py` (12 checks); regression รวม 46 suites / 300 assertions ผ่านหลังรัน
- Browser E2E และ Android device acceptance ยัง NOT VERIFIED ใน sandbox นี้

## Epic Boss + Dash Atmosphere VFX — 14 ธันวาคม 2026

- ยกระดับ VFX การโจมตีบอส AEIOU ครบ 8 ตัวด้วยลักษณะเฉพาะ: ลมหายใจเพลิง, เลเซอร์ตา, ลำแสงค้นหา, วงคลื่นวิญญาณ, ตราน้ำแข็ง, เรติเคิลสแกน, กระแสน้ำ/หนวดพลัง และคลื่นกระแทกยักษ์
- ปรับสี Aura และ Enrage ให้สื่อธาตุ/บุคลิกของบอสแต่ละตัว
- เพิ่มบรรยากาศ Dash ครบ 8 ด่าน: ใบไม้/ละอองสะพาน, ฝนและฟ้าแลบ, หมอกน้ำค้างแข็ง, เถ้าถ่าน/คลื่นความร้อน, ไอน้ำ/ประกายโรงงาน, ลมทราย/ภาพลวงความร้อน, รูนพลังงาน และเนบิวลา/แรงโน้มถ่วง
- เพิ่มวงแรงกระแทกและเศษสะเก็ดตกแต่งสำหรับระเบิดในด่านภูเขาไฟ
- ทุกเอฟเฟกต์ยังเป็น visual-only; คงระบบ movement, collision, timing, scoring, bots และ networking เดิม พร้อมรองรับ Reduced Motion / Low FX
- เพิ่ม `tests/run_v258_epic_boss_dash_vfx_suite.py` (12 checks); รวม regression 45 suites / 288 assertions ผ่าน
- Build deterministic ผ่าน; Browser E2E และ Android device acceptance ยัง NOT VERIFIED ใน sandbox นี้

## Dash Art / Viewport Update — 14 ธันวาคม 2026

- ตรวจรับฉาก Dash ครบ 8 ด่าน (1600×900 JPEG, RGB, no EXIF) และยืนยันการเชื่อม manifest, AssetLoader และ Renderer
- ปรับการวาดฉากให้ใช้ `computePlayfieldViewport()` เพื่อวาดภาพฉากในพื้นที่เล่นจริงบนมือถือ portrait และหน้าจอ superwide ลดการ crop เหลือแถบแคบ
- Parallax ambience ใช้ขอบเขต viewport เดียวกับสนามเล่น
- เพิ่ม `tests/run_dash_artwork_acceptance_suite.py` (8 checks) และ `docs/DASH_ARTWORK_ACCEPTANCE_TH.md`
- คงกติกา movement, collision, lane bounds, timer และ scoring ของ Dash
- Build และ JavaScript syntax ผ่าน; regression 44 suites / 276 assertions ผ่าน
- Browser E2E / Android device acceptance ยังไม่ยืนยัน

## สถานะชุดส่งมอบ 14 ธันวาคม 2026

- คงระบบหลักสำหรับ GitHub Pages และ Android APK
- โหมดที่เปิดใช้งาน: เวทีอิสระ, เต้นตามจังหวะ, เออีไอโอยู, รู้มั้ย?, วิ่งฝ่าด่าน
- Dash มี 8 ด่าน; roster ที่มีจริง 52 ตัว
- ปรับเอกสารและ manifest ให้รายงานจำนวนตัวละครที่มีอยู่จริงอย่างถูกต้อง
- ลบชุด Handoff/Prototype/Prompt ที่เป็นเอกสารของงานอื่นและไฟล์สำรองซ้ำออกจากแพ็กเกจ
- ไม่เปลี่ยนกติกา คะแนน ระบบควบคุม หรือ network gameplay ในงานจัดระเบียบเอกสารนี้

รายละเอียดเวอร์ชันและ hash อยู่ใน `docs/BUILD_INFO.txt`
