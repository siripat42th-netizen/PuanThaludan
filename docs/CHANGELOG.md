## 2.5.9 — Sprite Alpha-Bounds Boss Placement (17 Dec 2026)
- จัดตำแหน่งบอสโดยวัดขอบพิกเซล Alpha ของภาพบอสจริงแยกทั้ง 8 ตัว (รวมปลายหาง/ส่วนยื่น) แทนกรอบ 1024×1024 ที่มีพื้นที่โปร่งใส
- คำนวณตำแหน่งบอสหลังเส้นชัยจากขอบเขต Sprite จริง คงเพดานขนาดบอส 350 px; viewport อ้างอิง 1838×1024 วาดบอสเสือที่ 342.73 px; คงเส้นชัย/กติกาการชนะเดิม
- Safe clamp ใช้ alpha bounds เฉพาะบอสแต่ละตัว
- Android versionName 2.5.9 / versionCode 37

## 2.5.8 — Full-Size AEIOU Boss Post-Finish Placement (14 Dec 2026)
- แก้ปัญหารุ่น 2.5.7 ที่บอสเล็กลงเพราะสูตร sizing กันพื้นที่ให้ออร่า/เอฟเฟกต์มากเกินไป
- กลับมาคงขนาดบอสให้ใหญ่ โดยคำนวณพื้นที่จากกรอบ Sprite เต็มภาพและ peak lunge scale; ไม่ให้รัศมี aura เป็นตัวบีบขนาด
- คงเส้นชัยและ finish threshold `x=0.76`; บอสทั้ง 8 ตัวอยู่ด้านขวาและวัดจาก alpha pixel จริงรวมปลายหาง
- Safe clamp กัน Sprite หลุดขอบสนามด้านขวา; movement, timing, collision, scoring และ winner rules ไม่เปลี่ยน
- Chromium headless ตรวจ production renderer 320 scenarios (8 bosses × 8 viewport profiles × 5 sampled animation positions), 320 PASS / 0 FAIL
- ระยะปลายหางจากเส้นชัยต่ำสุด 19.44 px; ระยะจากขอบขวาของสนามต่ำสุด 19.16 px
- ใน viewport ตัวอย่าง 1838×1024 ขนาด draw ของบอสเสือ 306.14 px
- Android `versionName 2.5.8` / `versionCode 36`

## 2.5.7 — AEIOU Boss Post-Finish Placement (14 Dec 2026)
- แก้ตำแหน่งบอสทั้ง 8 ตัวให้ยืนอยู่หลังเส้นชัยทางด้านขวา โดยตรวจขอบพิกเซลซ้ายสุดของภาพ sprite จริง (รวมปลายหาง) ไม่ใช่ใช้เพียงตำแหน่งกึ่งกลาง
- คำนวณขนาดจากพื้นที่ว่างด้านหลังเส้นชัย พร้อมเผื่อความหนาเส้น, warning shake, camera shake, lunge และขอบด้านขวาของสนาม
- ลดวง aura/enrage/warning ให้สัมพันธ์กับพื้นที่หลังเส้นชัย และปรับขนาดป้ายชื่อให้พอดีกับบอสในจอแคบ
- วาด finish marker ทับชั้น boss/VFX เพื่อให้อ่านเส้นชัยชัด; directional attack beams ยังยิงย้อนเข้าหาฝั่งผู้เล่นตาม gameplay เดิม
- Host Web, Android WebView และ User Join ใช้ shared production renderer/layout; ไม่เปลี่ยน finish threshold `x=0.76`, movement, scoring, timing หรือ winner rules
- Chromium headless ตรวจ production renderer 280 scenarios (8 บอส × 7 viewport profiles × 3 phases × sample animation times); 280 PASS / 0 FAIL
- ระยะปลายหางจากขอบเส้นชัยต่ำสุด 25.44 px; ระยะ visual envelope ต่ำสุด 11.44 px; ระยะจากขอบสนามขวาต่ำสุด 12.16 px
- Android `versionName 2.5.7` / `versionCode 35`

## 2.5.6 — AEIOU Boss Visual-Envelope Finish Clearance (14 Dec 2026)
- แก้การจัดวางบอสโดยใช้ขอบเขตภาพรวมของ sprite + aura/runes ไม่อิงครึ่งความกว้าง PNG เพียงอย่างเดียว
- ลดขนาด responsive เป็น 25% width / 48% height / 320 px cap
- กัน visual envelope ที่ 0.90 × bossSize (ครอบคลุมออร่าที่ 0.86 × bossSize), เว้นระยะเส้นชัยอย่างน้อย 36 px หรือ 3% ของ viewport และเผื่อการสั่นของบอส/กล้อง
- ส่งค่า layout/size ชุดเดียวจาก `getAeiouBossLayout()` เข้า Renderer เพื่อป้องกันจุดคำนวณกับขนาดที่วาดจริงไม่ตรงกัน
- วาด checker marker หลัง boss/VFX; gameplay movement, timing, finish threshold, scoring และ winner rules ไม่เปลี่ยน
- Chromium headless ตรวจ production `renderWorldToCanvas()` 112 scenarios (8 bosses × 7 viewports × 2 phases), วัด rightmost non-zero alpha pixels จริงของ boss/VFX, 0 fail; sprite-quad clearance ต่ำสุด 74.91 px; actual alpha-pixel clearance ต่ำสุด 48.60 px
- Android `versionName 2.5.6` / `versionCode 34`

## 2.5.5 — AEIOU Boss Finish Clearance Fix (14 Dec 2026)
- แก้ต้นเหตุของรุ่น 2.5.4: สูตรเดิมใช้ `0.30 × bossSize` จึงทำให้ขอบขวาของ sprite ยังล้ำเส้นชัยในช่วงขยายตัวสูงสุด
- ย้าย anchor โดยหักครึ่งความกว้าง sprite ที่ peak lunge/enrage จริง พร้อมช่องว่าง 16 px หรือ 1.8% ของสนาม (ค่าใดมากกว่า) และระยะเผื่อ animation shake 6 px
- วาดเส้นชัยหลังบอส/VFX เพื่อไม่ให้เอฟเฟกต์กลบ marker
- ใช้ geometry ชุดเดียวกันสำหรับ Host Web, Android WebView และ User Join
- ไม่เปลี่ยน finish threshold, scoring, movement หรือ winner logic
- Android `versionName 2.5.5` / `versionCode 33`

# บันทึกการส่งมอบ — ป่วนทะลุด่าน

## 2.5.4 — AEIOU Boss Scale & Finish Overlap Adjustment (14 Dec 2026)

- แก้การแสดงผลบอสที่ใหญ่และกินพื้นที่เส้นชัยมากเกินไปตามภาพ Host Web, Android APK และ User Join
- ลดขนาดบอสจากสูตรเดิม `36% width / 76% height / 480px cap` เป็น `28% width / 56% height / 360px cap`
- เลื่อนจุดศูนย์กลางบอสไปทางซ้ายของเส้นชัย 28% ของขนาดภาพ ทำให้ส่วนหน้าข้ามแนวเส้นชัยเพียงเล็กน้อย แม้ขณะโจมตี/คลั่ง
- ใช้ geometry กลางชุดเดียวกันใน Host Web, APK WebView และ User Join; ลด Aura, Enrage ring และ ground aura ตามขนาด sprite โดยอัตโนมัติ
- คง finish threshold `x=0.76`, movement, timing, collision, scoring, bot logic และ network protocol เดิม
- อัปเดต Android เป็น `versionName 2.5.4` / `versionCode 32` เพื่อให้อัปเดตทับรุ่น 2.5.3 ได้
- เพิ่ม regression suite ตรวจขนาดและการเหลื่อมเส้นชัยใน 11 viewport combinations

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

> หมายเหตุ: รายละเอียดด้านล่างเป็นประวัติรุ่นก่อนหน้า แนวทางยึดจุดกึ่งกลางบอสตรงเส้นชัยจากรุ่น 2.5.3 ถูกปรับขนาดและย้าย anchor อีกครั้งในรุ่น 2.5.4 ตามหัวข้อแรก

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
- เพิ่ม `tests/run_v259_epic_boss_dash_vfx_suite.py` (12 checks); รวม regression 45 suites / 288 assertions ผ่าน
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
