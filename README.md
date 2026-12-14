# ป่วนทะลุด่าน (PuanThaluDan / MAD DASH) — v2.5.2

เกมปาร์ตี้แบบเล่นร่วมกัน: พิธีกรใช้คอมพิวเตอร์หรือจอใหญ่ควบคุมเกม ส่วนผู้เล่นเข้าร่วมห้องผ่าน QR Code หรือรหัสห้องบนมือถือ รองรับเว็บ GitHub Pages และแอป Android APK โดยมี 5 โหมดเกมหลักที่เปิดใช้งาน

**ขอบเขตชุดนี้:** มีเฉพาะโปรเจกต์ป่วนทะลุด่านและไฟล์ที่จำเป็นต่อการพัฒนา ทดสอบ และเผยแพร่ ไม่มีเอกสารหรือ Prototype จากโครงการอื่นปะปน

## โหมดที่เปิดให้เล่น

1. **เวทีอิสระ** — พื้นที่รวมตัวและทดลองการควบคุมก่อนเริ่มกิจกรรม
2. **เต้นตามจังหวะ** — กดทิศทางให้ตรงกับลำดับบนจอ
3. **เออีไอโอยู** — เคลื่อนที่ตามสัญญาณและหยุดเมื่อสัตว์ประหลาดหันมา มีบอส 8 แบบ
4. **รู้มั้ย?** — Trivia Elimination 6 หมวด คำถามละ 15 วินาที รวม 10 ข้อ (ง่าย 3 / กลาง 3 / ยาก 4)
5. **วิ่งฝ่าด่าน** — แข่งขันวิ่งหลบสิ่งกีดขวาง มี 8 ด่านต่อเนื่อง

### วิ่งฝ่าด่าน: 8 ด่าน

1. สะพานไม้ผุ
2. พายุลมแรง
3. ลานน้ำแข็งลื่น
4. ดงหินกลิ้งและระเบิด
5. โรงงานสายพานเลื่อน
6. ทะเลทรายทรายดูด
7. ปราสาทเลเซอร์
8. สะพานอวกาศไร้แรงโน้มถ่วง

## ข้อมูลตัวละครและศิลป์

- มีไฟล์ตัวละครและภาพโปรไฟล์จริง **52 ตัว** (6 ตัวป่วน, 12 สัตว์วิเศษ, 12 อนิเมะ, 22 ผู้กล้า)
- มีภาพบอส AEIOU 8 ตัว พร้อมเอฟเฟกต์โจมตีเฉพาะตัว และฉาก/อุปสรรค/บรรยากาศ VFX สำหรับ Dash ทั้ง 8 ด่าน

## การเปิดใช้งานและพัฒนา

- เว็บ: https://siripat42th-netizen.github.io/PuanThaludan/
- Repository: https://github.com/siripat42th-netizen/PuanThaludan
- APK release: https://github.com/siripat42th-netizen/PuanThaludan/releases/latest
- Android Gradle: `versionName 2.5.2`, `versionCode 30`
- สร้างเว็บจากซอร์ส: `python3 build.py`

### อัปโหลดจาก Windows

1. ติดตั้ง Git และ Python 3
2. เปิดโฟลเดอร์โปรเจกต์นี้
3. ดับเบิลคลิก `FORCE_UP_GITHUB.bat` และทำตามคำแนะนำ
4. ตรวจ GitHub Actions ให้ขั้น Verify ผ่านก่อน Deploy Pages หรือ Build APK

คู่มือเพิ่มเติม: `UPLOAD_AND_APK_GUIDE_TH.txt` และ `docs/DEPLOY_GITHUB_PAGES_TH.md`

## โครงสร้างหลัก

- `src/` — ซอร์สระบบเกม, กติกา, UI, rendering และเครือข่าย
- `assets/` — ตัวละคร, ฉาก, เสียง, อุปสรรค และเอฟเฟกต์
- `android/` — Android wrapper / Gradle project
- `.github/workflows/` — CI, GitHub Pages และ Android APK workflows
- `tests/` — regression suites
- `docs/` — คู่มือและเอกสารระบบ
- `Handoff/` — รายงานการทำความสะอาดและงานที่ยังต้องทำ

## สถานะการตรวจ

- Build จาก `build.py`: ผ่านและสร้างซ้ำได้ hash เดิม
- JavaScript syntax: ผ่าน (`node --check` ทุกไฟล์ใน `src/`)
- Regression: 49 suites / 335 assertions ผ่าน, 0 fail (รวมการตรวจตำแหน่งบอสและ Host-required User Join)
- Browser E2E / P2P ข้ามอุปกรณ์: ยังไม่ยืนยันจาก sandbox นี้ (Chromium ถูกบล็อกการเปิด localhost/file URL)
- Android APK build และติดตั้งบนอุปกรณ์จริง: ยังไม่ยืนยันจาก sandbox นี้
- สถานะงานค้างและข้อจำกัด: ดู `Handoff/REMAINING_WORK_TH.md`
- รายงานตรวจระบบและตำแหน่งบอสก่อนเส้นชัย: `QA/QA_REPORT_FULL_SYSTEM_VISUAL_REGRESSION_2026-12-14.md`

## QA hotfix — Host-required User Join (14 Dec 2026)

- Host QR directs users to `?room=<roomCode>` and opens the selected room directly.
- User must wait for the Host's PeerJS room to become online; standalone/local lounge join and launcher shortcuts are disabled.
- User retries Host discovery automatically with capped backoff; Host retries PeerJS signalling/library startup automatically.
- Join requires a private `join_ack` on the live data channel with matching room code, player ID and session token.
- Connection attempts have open/ack timeouts and stale Peer/Connection callbacks are invalidated before retry.
- Compact header styles remain enabled on screens up to 420px wide.
- Host page UI access code: `005162` (deploy `site-config.json` with `index.html`).
- Embedded two-screen test mode is retained; it is not the standalone User live-room path.
- Cross-device PeerJS/TURN connectivity and physical Android behavior still require testing on actual networks/devices.

See `QA/QA_USER_JOIN_HOST_REQUIRED_2026-12-14.md` for test scope and known network limitations.
