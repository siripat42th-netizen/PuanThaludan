# Handoff: งานที่เหลือของป่วนทะลุด่าน

**ขอบเขต:** โปรเจกต์เดียวคือ ป่วนทะลุด่าน (PuanThaluDan / MAD DASH) เท่านั้น โดยคงโหมดที่เปิดใช้งาน 5 โหมดและระบบ Host/Player เดิม

## งานที่ทำแล้วในแพ็กเกจนี้

- ยกระดับเอฟเฟกต์โจมตีและสถานะ Enrage ของบอส AEIOU ทั้ง 8 ตัวให้มีวัสดุ/สี/รูปทรงเอฟเฟกต์เฉพาะตัว
- ยกระดับ atmospheric VFX ของ Dash ครบ 8 ด่าน และเพิ่ม pressure ring/เศษสะเก็ดตกแต่งเมื่อระเบิดในด่าน 4
- เพิ่ม regression suite สำหรับ VFX ใหม่ 12 checks (ตัวเลขนี้เป็น snapshot ก่อนตรวจรอบเต็มล่าสุด; ผลรวมปัจจุบัน 49 suites / 339 assertions ผ่าน, 0 fail)
- Build `index.html` รอบตรวจล่าสุดซ้ำได้ SHA-256 เดียวกัน: `a2acdfad6fbcf6623c8b30768aec770a15f7cf06ff8ffb3fa6258bb27b9ea852`
- ไม่แก้ `src/games/dash.js`, กติกา AEIOU, scoring, movement, collision, bot หรือ network gameplay

- ตัดชุด Prototype/Handoff/Prompt และไฟล์สำรองที่เป็นงานอื่นหรือซ้ำกับโปรเจกต์หลัก
- เก็บซอร์สเกม, assets, Android wrapper, GitHub workflows และ regression tests ของโปรเจกต์ไว้
- แก้ README/คู่มือ/manifest ให้ตรงกับจำนวนตัวละครจริง 52 ตัวและ Dash 8 ด่าน
- สร้าง `index.html` ใหม่จาก `build.py` และปรับเฉพาะการจัดวางฉากใน Renderer โดยไม่เปลี่ยน gameplay rules หรือ `src/games/dash.js`

## จุดที่แก้เพิ่มจากการตรวจรอบ 14 ธันวาคม 2026

- แก้ geometry บอส AEIOU ให้ Host Web, Android APK และ User Join ใช้ขนาดและ visual envelope เดียวกัน โดยให้ตัวบอสและปลายหางอยู่หลังเส้นชัยพร้อมช่องว่าง; เผื่อ peak lunge/enrage, warning shake และ camera shake โดยไม่เปลี่ยน gameplay threshold หรือ scoring
- เพิ่ม `tests/run_v260_aeiou_boss_finish_line_layout_suite.py` และ pixel-level Chromium harness; regression ล่าสุดรวม 49 suites / 339 assertions ผ่าน, 0 fail; วัดขอบพิกเซลจริงผ่าน 280 scenarios
- ผลตรวจรายละเอียด: `QA/QA_REPORT_FULL_SYSTEM_VISUAL_REGRESSION_2026-12-14.md`

## งานที่ยังต้องทำ

### 1. Artwork ของโหมดวิ่งฝ่าด่าน (Dash) ทั้ง 8 ด่าน — ทำแล้วในระดับ Asset/Source Acceptance

- ตรวจภาพฉากหลัง runtime ทั้ง 8 ภาพ: 1600×900 JPEG, RGB, ไม่มี EXIF และเป็นไฟล์ไม่ซ้ำ
- ตรวจด้วย Contact Sheet ว่าเป็นภาพฉากหลัง ไม่มีตัวละคร/HUD/ข้อความ/สิ่งกีดขวางเกมที่ควรถูกสร้างโดย runtime
- ยืนยันการเชื่อม `DASH_STAGES` → `AssetLoader` → `asset-manifest.json` → `renderer.js` ครบทั้ง 8 ด่าน
- ปรับ Renderer ให้แสดงภาพซ้ำภายใน `computePlayfieldViewport()` สำหรับจอ portrait/superwide เพื่อลดการ crop ฉากเหลือแถบแคบ โดยคง full-screen ambience ไว้ด้านหลัง
- คง gameplay module `src/games/dash.js` ไม่เปลี่ยน: lane bounds, movement, collision, timing, scoring, bot behavior และ stage queue
- เพิ่ม `tests/run_dash_artwork_acceptance_suite.py` และ `docs/DASH_ARTWORK_ACCEPTANCE_TH.md` ผลล่าสุด 8 PASS, 0 FAIL

**ยังต้องทดสอบต่อ:** Browser จริงบน Host/Player และอุปกรณ์มือถือ/tablet เพื่อยืนยัน crop, safe-area, DPR และ performance ด้วยภาพที่แสดงจริง ไม่ถือว่า Browser E2E ผ่านจาก static source test

### 2. ตรวจระบบบน Browser จริง

ทดสอบ Host และ Player แยกกัน, QR/room code, join/late join, disconnect/reconnect, pause/resume, scoring, audio permission, viewport, rotation, safe-area และการเล่นผ่านเครือข่ายต่างชนิด

### 3. ตรวจ Android APK

รัน GitHub Actions เพื่อสร้าง APK, ติดตั้งบน Android จริง, ตรวจการเปิดแอป, orientation, audio, background/foreground, reconnect และ upgrade installation

### 4. จัดการ Version metadata

อัปเดต Android Gradle เป็น `2.5.7` / code `35` และใช้ metadata รุ่นนี้ใน workflow แล้ว

### 5. ทำ roster ให้ถึงเป้าหมาย (ถ้ายังต้องการ)

ชุดนี้มีภาพและข้อมูลจริง 52 ตัว (6 + 12 + 12 + 22) เท่านั้น หากต้องการ 116 ตัว ต้องสร้าง/ตรวจ asset เพิ่มอีก 64 ตัว พร้อมปรับ manifest, picker, lazy loading และทดสอบบน Host/Player ก่อนเปลี่ยนข้อความประชาสัมพันธ์

## คำสั่งตรวจซ้ำ

```bash
python3 build.py
find src -type f -name '*.js' -print0 | xargs -0 -n1 node --check
for f in tests/run_*.py; do python3 "$f" || exit 1; done
```

Full browser E2E และ Android acceptance ต้องทำในเครื่อง/CI ที่รองรับจริง ไม่ควรประกาศผ่านจาก static source inspection อย่างเดียว

### 6. ลบโค้ดโหมดเก่าที่ซ่อนอยู่ (เฉพาะกรณีต้องการ source ให้เหลือเฉพาะ active modes จริง ๆ)

เมนูและคู่มือปัจจุบันเปิดใช้งาน 5 โหมดเท่านั้น แต่ซอร์สเดิมยังมีโมดูลโหมดเก่า 2 รายการและ state/controller/network compatibility branches ที่เกี่ยวข้องซึ่งถูกซ่อนจากผู้เล่นอยู่ การลบระดับ source ทั้งหมดต้อง refactor state, mobile controller, reconnect payload, host UI และ regression tests พร้อมกัน จึงยังคงไว้ในรอบ cleanup นี้เพื่อไม่ให้กระทบการเชื่อมต่อหรือ session เก่า หากต้องการตัดออกจนไม่เหลือโค้ด dormant ต้องทำเป็นงาน refactor แยกและทดสอบ Host/Player ใหม่


## Host-required User Join — รอบตรวจ 14 ธันวาคม 2026

- ปิดทางเข้าลานอิสระ/Hostless Join ทั้งหน้า Launcher และหน้า User; ผู้เล่นต้องรอ Host ออนไลน์จริง
- QR มี `?room=<roomCode>` และ User เปิด Player route โดยตรง
- User/Host retry PeerJS แบบอัตโนมัติ โดย backoff มีเพดานแต่ไม่หยุดรอหลังครบจำนวนครั้ง; มี timeout ของ Peer, DataConnection และ join acknowledgement
- `join_ack` ต้องเป็นข้อมูลห้อง/ผู้เล่น/session ที่ถูกต้องบน data channel ปัจจุบัน
- สิ่งที่ยังต้องยืนยัน: ทดสอบจริงบน Android/Chrome และข้ามเครือข่าย; ICE config ปัจจุบันมี STUN สาธารณะเท่านั้น ไม่มี TURN relay
