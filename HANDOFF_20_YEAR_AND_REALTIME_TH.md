# HANDOFF หลัก — ป่วนทะลุด่าน: แผนพัฒนา 20 ปี + บทเรียนระบบออนไลน์จากแก๊งสามช่า

**วันที่ตรวจไฟล์:** 11 ธันวาคม 2026  
**โครงการหลัก:** ป่วนทะลุด่าน (MAD DASH)  
**ฐานงาน:** v0.6.0-guide  
**ฐานอ้างอิงระบบออนไลน์:** แก๊งสามช่า ท้าเดา Android/GitHub v5.4.9 FIXED

> เอกสารชุดนี้เพิ่มแนวทางส่งต่องานและแผนระยะยาวเท่านั้น ไม่ได้แก้โค้ด runtime ของเกมต้นฉบับ เพื่อให้ AI รอบถัดไปตรวจสอบและทำงานต่อจากฐานที่มีอยู่ได้อย่างปลอดภัย

## 1. สรุปผู้บริหาร

เป้าหมายคือพัฒนา **ป่วนทะลุด่านให้เป็นเกมปาร์ตี้ส่วนตัวที่เล่นกับเพื่อนได้สนุก มีรายละเอียด เล่นซ้ำได้ และดูแลต่อเนื่องได้ยาวนาน** โดยให้ Gemini/GPT ช่วยสร้างและดูแลโค้ด ไม่ใช้ Unity, Unreal, Godot หรือ game engine ภายนอก

แนวทางเทคนิคที่แนะนำคือคงเกมเป็น Web Application ที่ใช้ HTML/CSS/JavaScript, Canvas 2D, Web Audio และ game loop/renderer/ระบบสถานะที่โครงการดูแลเอง ใช้ไลบรารีเครือข่ายอย่าง PeerJS ได้เมื่อจำเป็น เพราะเป็น transport/signalling library ไม่ใช่ game engine

**ข้อสรุปสำคัญจากไฟล์ทั้งสอง:** GitHub ไม่ได้เป็นเซิร์ฟเวอร์เรียลไทม์ของเกมแก๊งสามช่า GitHub Pages ทำหน้าที่เสิร์ฟไฟล์เว็บ Player ส่วนข้อมูลสดเดินทางผ่าน PeerJS/WebRTC ระหว่าง Host กับมือถือ ส่วน GitHub Actions ทำหน้าที่รันทดสอบและสร้าง APK เท่านั้น บทเรียนนี้ควรนำมาใช้กับป่วนทะลุด่านโดยแยก “ที่อยู่เว็บสำหรับเปิดเกม” ออกจาก “ช่องทางขนส่งข้อมูลสด” ให้ชัดเจน

## 2. สถานะจริงของป่วนทะลุด่านจาก ZIP แรก

- เวอร์ชันเอกสาร/เกม: `0.6.0-guide` ลงวันที่ `2026-12-11`
- สร้างซ้ำด้วย `python3 build.py` แล้วได้ SHA-256 ตรงกับ BUILD_INFO: `e6675faea5e0166a0d9271c255c384a71e1900df26b3aaabff6a3e1659a96591`
- ชุดทดสอบอัตโนมัติที่รันซ้ำจาก ZIP แรก: `run_m03_suite.py` 23 PASS, `run_v04_suite.py` 6 PASS, `run_m04_suite.py` 10 PASS, `run_v06_guide_suite.py` 6 PASS รวม **45 PASS / 0 FAIL**
- ชุดทดสอบที่รันซ้ำจาก ZIP ที่สอง: `test_spy_online.cjs` และ `test_party_url.cjs` ผ่านทั้งคู่; ตรวจพบไฟล์เว็บใน `docs/` และ `app/src/main/assets/www/` จำนวน 480 ไฟล์ตรงกันทุกไฟล์
- โค้ดหลักแยกโมดูลแล้ว มี `PartyDirector`, `GameAdapter`, `ScoringService`, `NetworkAdapter`, `Renderer`, `Diagnostics` และ mobile controller
- เกมที่ระบุในคู่มือ: เวทีอิสระ, Dance 5–8 รอบ, เออีไอโอยู 45 วินาที, Dash 4 ด่านต่อเนื่อง
- มีฮีโร่ 18 ตัว, สัตว์ประหลาด 4 ตัว, ฉากและสิ่งกีดขวางแยก asset แล้ว
- ระบบออนไลน์มี PeerJS 1.5.4, session token, reconnect backoff, schema allowlist, rate limit, roundId check, late-join spectator, room-closed state, diagnostics และ live frame ประมาณ 16 Hz
- **ยังไม่มีหลักฐานทดสอบ browser end-to-end หรือโทรศัพท์จริงหลายเครื่องใน ZIP** เอกสาร `KNOWN_ISSUES.md` และ `TEST_REPORT.md` ระบุสถานะ real-device trial เป็น BLOCKED

### ประเด็นที่ต้องตัดสินใจก่อนเพิ่มเนื้อหา

เอกสาร Project Charter/mascot spec พูดถึงมาสคอตจริง 5 ตัวและช่อง `Assets/Mascots/Mascot_01..05` แต่ runtime ปัจจุบันมีฮีโร่ 18 ตัวและคู่มืออธิบายครบแล้ว ทั้ง 5 ช่องยังว่างอยู่ จึงเป็น requirement ที่ยังต้องให้เจ้าของเกมเลือกแนวทาง ไม่ควรให้ AI ลบ 18 ตัวหรือสร้างมาสคอตใหม่แทนเองโดยพลการ ดูรายละเอียดใน `Handoff/13_TWENTY_YEAR_ROADMAP_TH.md`

## 3. สิ่งที่ถอดได้จาก ZIP ที่สอง

โครงการแก๊งสามช่ามีแนวคิดที่นำมาปรับใช้ได้ดังนี้:

1. แยก GitHub Pages URL ออกจาก PeerJS transport: QR เปิดหน้า `player.html?room=...` จาก GitHub Pages ได้ แต่ข้อความและการโหวตยังวิ่งผ่าน PeerJS/WebRTC
2. มีการตรวจและ normalize URL ก่อนบันทึก ตั้งค่า public base URL ได้ และมี Android LAN fallback เมื่อไม่ได้ตั้ง GitHub Pages URL
3. มี host heartbeat, client heartbeat/watchdog, สถานะ waiting/reconnecting และการ reconnect ใหม่
4. ใช้ message allowlist และ `msgId` deduplication เพื่อลดคำสั่งซ้ำ
5. เกม Spyfall แสดงตัวอย่างการแยก public state ออกจากข้อมูลลับ และส่ง role card เฉพาะผู้รับ
6. มี regression tests สำหรับ flow ออนไลน์และการสร้าง URL แล้วผูกให้รันใน GitHub Actions ก่อน build APK
7. แยกเอกสารเว็บใน `docs/` จากไฟล์เว็บใน Android assets โดยตรวจให้เนื้อหาทั้งสองชุดตรงกัน

แต่ไม่ควรคัดลอกโค้ดเกมที่สองทั้งชุดมาแทนระบบเกมแรก เพราะเกมแรกมีโครงสร้าง PartyDirector, scoring, live rendering, reconnect token และ late join ที่ออกแบบตรงกับ gameplay ของตัวเองอยู่แล้ว อีกทั้งโค้ดเกมที่สองเองก็ยังมีข้อจำกัดและไม่ได้มีผลทดสอบการเชื่อมต่อจากมือถือจริงในรายงาน QA

## 4. ลำดับงานที่แนะนำ

**อันดับแรก — harden network ของเกมแรก:** ผูกตัวตนผู้เล่นกับ WebRTC connection จริง, ตรวจ token ให้ครบทุก input, บังคับ roundId/seq, ป้องกันการ broadcast token/ข้อมูลส่วนตัว, และเพิ่มกรณีทดสอบ security/replay

**อันดับสอง — ตรวจการใช้งานจริง:** deploy HTTPS ผ่าน GitHub Pages แล้วทดสอบ 1/2/5/10 เครื่อง ทั้ง Wi-Fi เดียวกันและต่างเครือข่าย บันทึกอุปกรณ์, browser, latency, FPS, packet drops และอาการ reconnect โดยไม่อ้างจำนวนรองรับเกินผลจริง

**อันดับสาม — พิสูจน์ความสนุก:** ทดลองกับกลุ่มเพื่อนหลายขนาด ปรับความยาวรอบ ความเข้าใจกติกา ความยุติธรรม และช่วงรอของคนที่ตกรอบ ก่อนขยายเกมใหม่

**อันดับสี่ — เริ่มใช้แผน 20 ปีแบบยืดหยุ่น:** ใช้ 20 ปีเป็นทิศทาง ไม่ใช่รายการฟีเจอร์ที่ต้องทำให้ครบในวันนี้ ให้ทบทวนทุกปีและวางแผนทำจริงครั้งละ 6–12 เดือน

## 5. ไฟล์ในชุดส่งต่อ

- `Handoff/13_TWENTY_YEAR_ROADMAP_TH.md` — วิสัยทัศน์และแผนพัฒนา 20 ปี
- `Handoff/14_REALTIME_GITHUB_LESSONS_FROM_GSC_TH.md` — ถอดบทเรียนการเชื่อมต่อออนไลน์จากแก๊งสามช่าและตรวจช่องโหว่/ความเสี่ยงในเกมแรก
- `Handoff/15_NEXT_90_DAYS_AND_TECHNICAL_BACKLOG_TH.md` — ลำดับงาน 90 วัน พร้อม acceptance criteria
- `Prompts/GEMINI_20_YEAR_HANDOFF_MASTER_TH.md` — prompt ส่งต่อให้ Gemini/GPT รับช่วงงานโดยไม่รื้อระบบและไม่ใช้ game engine อื่น

## 6. ข้อจำกัดของผลตรวจ

ผลตรวจนี้เป็นการอ่าน source, README, workflow, handoff docs, QA scripts และรันชุด regression ที่อยู่ใน ZIP ทั้งสองชุด ไม่ใช่การทดสอบบน GitHub ที่เผยแพร่จริง ไม่ใช่การทดสอบ browser บนมือถือ และไม่ใช่การทดสอบโหลดเครือข่ายจริง จึงยังสรุปไม่ได้ว่ารองรับผู้เล่นพร้อมกันได้กี่เครื่องในโลกจริง
