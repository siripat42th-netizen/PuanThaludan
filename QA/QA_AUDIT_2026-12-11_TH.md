> **[SUPERSEDED]** เอกสารนี้เป็นบันทึกของรุ่นก่อนหน้า (v1.2.0) — โปรดดูรายงานล่าสุดที่ `QA/QA_REPORT_v1.2.10_2026-12-11.md` และ `QA/TEST_RUN_LOG.txt`

# รายงาน QA — ป่วนทะลุด่าน (MAD DASH) v1.2.0

**ไฟล์ที่ตรวจ:** `PuanThaluDan_v1.2.0_Premium_APK_Pages.zip`  
**วันที่ตรวจ:** 11 ธันวาคม 2026  
**ขอบเขต:** ตรวจโครงสร้างโปรเจกต์, reproducible build, JavaScript syntax, automated regression suites, โครงสร้าง UI/UX จาก HTML/CSS/JS, Android WebView wrapper, GitHub Actions และความสอดคล้องของเอกสาร  
**วัตถุประสงค์:** เตรียม Handoff เพื่อให้ Gemini ปรับ UI/UX ให้พรีเมียมแบบเรียบง่าย โดยไม่ใช้ Game Engine อื่นและไม่กระทบ gameplay/network/security

## 1. Executive Summary

| หัวข้อ | ผลตรวจ |
|---|---|
| Reproducible build (`python3 build.py`) | PASS |
| JavaScript syntax (`node --check`) | PASS |
| Automated regression | **106 PASS / 0 FAIL จาก 12 suites** |
| Source baseline `Source/index.html` | Hash ตรงกับ `Source/SOURCE_HASH.txt`; ไม่ได้แก้ไข |
| โหมดเกม | พบการลงทะเบียนครบ 6 โหมดใน source และ suite v1.2 |
| ตัวละคร | มีตัวละครเต็มตัวและ portrait 110 รายการตามชุดทดสอบ |
| Android project / APK workflow | มีโครงสร้าง Gradle และ GitHub Actions สำหรับ `assembleDebug` + artifact |
| Browser visual / E2E | BLOCKED ใน sandbox: browser navigation ไป local app ถูกปฏิเสธ |
| Android APK build / device install | NOT VERIFIED: environment ไม่มี Gradle และไม่ได้ติดตั้งบนโทรศัพท์จริง |

**Build SHA-256:** `b5445e4fe67f10c134524261af61d768f4a9faaae3b7fa3325d872c06533777d`  
**Source baseline SHA-256:** `353d482e079849b4cd55158c48671622ebb4a63a55db6649517826e492787fc1`  
**ขนาด `index.html`:** 588,582 bytes

ข้อสรุป: โครงสร้าง build และ regression ผ่านตามขอบเขตของชุดทดสอบที่แนบมา แต่ยังไม่ควรประกาศว่า UI/UX ผ่านการตรวจบนอุปกรณ์จริงหรือ APK พร้อม release เพราะยังไม่ได้ทำ browser visual E2E, build APK ใน environment นี้, หรือทดสอบโทรศัพท์จริง

## 2. ผล Automated Test

| Test suite | PASS | FAIL | ขอบเขต |
|---|---:|---:|---|
| `run_m03_suite.py` | 23 | 0 | baseline, build, DOM/API, host input, party state machine, scoring |
| `run_m04_suite.py` | 10 | 0 | reconnect, message schema/rate limit, late join, mobile layout hooks |
| `run_mb_security_suite.py` | 10 | 0 | session token, identity binding, private unicast, roundId, replay/rate limits |
| `run_mc_reconnect_suite.py` | 10 | 0 | heartbeat, silent-drop, reconnect, host recovery, STUN |
| `run_md_ci_deploy_suite.py` | 8 | 0 | CI, Pages, dependency fallback, URL validation, root structure |
| `run_v04_suite.py` | 6 | 0 | roster, bot difficulty, BGM, live stage |
| `run_v06_guide_suite.py` | 6 | 0 | guide, character metadata, boss information, scoring explanation |
| `run_v07_roster_bot_bgm_suite.py` | 6 | 0 | roster, bot personas, BGM, milestone scope |
| `run_v08_astral_ui_suite.py` | 5 | 0 | design tokens, host/mobile UI hooks, security preservation |
| `run_v09_relic_rush_suite.py` | 7 | 0 | Relic Rush integration, controls, rules, security |
| `run_v10_fair_judgment_suite.py` | 7 | 0 | Fair Judgment, private clues, voting, scoring |
| `run_v12_premium_apk_suite.py` | 8 | 0 | v1.2 UI markers, mobile launcher, APK project/workflow, Force UP files |
| **รวม** | **106** | **0** | **12 suites** |

คำสั่งที่รันซ้ำในการตรวจครั้งนี้:

```bash
python3 build.py
python3 tests/run_m03_suite.py
# รัน tests/run_*.py ทุกไฟล์
node --check /tmp/pd.js
```

Build ให้ SHA-256 ตรงกับ `docs/BUILD_INFO.txt` และ `docs/TEST_REPORT.md` หลังสร้างใหม่

**ข้อจำกัดของหลักฐาน:** ชุดทดสอบจำนวนมากเป็น source/static assertions; PASS ไม่เท่ากับการยืนยันว่าทุกปุ่มทำงานจริงบน browser, Android WebView หรือเครือข่ายข้ามอุปกรณ์

## 3. Findings — ต้องจัดการก่อนประกาศคุณภาพระดับ Premium

### QA-01 — P1: Android WebView กำหนดโหมด APK หลังหน้าเว็บเริ่มทำงานแล้ว

**หลักฐานจาก source:** `MainActivity.java` เรียก `webView.evaluateJavascript("window.PTD_ANDROID_APK = true ...")` ใน `onPageFinished()` แต่ `src/main.js` คำนวณ `isMobileOrApkLauncher` ระหว่างการประมวลผล inline script ของหน้าเว็บก่อน `onPageFinished()`

**ผลกระทบที่มีโอกาสเกิด:** โทรศัพท์แนวตั้งที่ viewport กว้างไม่เกิน 680px จะเข้า Launcher ผ่านเงื่อนไขความกว้างตามปกติ แต่แท็บเล็ตหรือโทรศัพท์แนวนอนที่ viewport กว้างเกิน 680px อาจเริ่มหน้า Host แทน Mobile/APK Launcher เพราะตัวแปร APK ยังไม่ถูกกำหนดตอนคำนวณครั้งแรก

**ข้อเสนอแก้:** ให้ Android wrapper ส่งสัญญาณตั้งแต่ URL/ก่อน application bootstrap เช่น query flag `?apk=1` และให้ `main.js` อ่านผ่าน `URLSearchParams` ตั้งแต่เริ่มต้น หรือใช้วิธี pre-document ที่แน่นอน ห้ามแก้ด้วยการรอ `onPageFinished()` แล้วคาดหวังให้ routing เริ่มใหม่เอง

**เกณฑ์ยืนยัน:** เปิด APK ใน portrait และ landscape รวมถึง tablet viewport; ต้องเข้าหน้า Launcher ตามข้อกำหนด และปุ่มเปิด Host ต้องยังทำงานได้

### QA-02 — P1: Force UP ใช้ `git push --force`

**หลักฐานจาก source:** `FORCE_UP_GITHUB.bat` และ `force_up_github.sh` ใช้ `git push --force origin main`; คู่มือแนะนำให้สร้าง repository ว่างใหม่

**ผลกระทบ:** เมื่อผู้ใช้เลือก repository ที่มี commit หรือไฟล์เดิม การ push แบบ force อาจเขียนทับประวัติ branch `main` โดยไม่เตือน

**ข้อเสนอแก้:** ค่าเริ่มต้นใช้ `git push -u origin main` แบบไม่ force; ตรวจ remote ก่อน push; หากพบประวัติที่ขัดกันให้หยุดและแนะนำวิธี backup/merge โดยไม่เขียนทับอัตโนมัติ ห้ามใช้ force push เป็น fallback เงียบๆ

**เกณฑ์ยืนยัน:** ทดสอบกับ repository ว่างและ repository ที่มี commit อยู่แล้ว โดยกรณีหลังต้องไม่ถูกเขียนทับ

### QA-03 — P1/P2: Host บนมือถือยังมีความเสี่ยงจากโครงสร้างควบคุมแบบ Desktop

**หลักฐานจาก source:** `openHostFromLauncher()` เปิด `#hostApp` และเรียก `initHost()`; breakpoint ที่พบซ่อน roster rail เมื่อกว้างไม่เกิน 960px และทำ header wrap เมื่อไม่เกิน 1080px แต่ยังไม่มี Host-specific mobile layout ที่แยกเครื่องมือ/แผงตั้งค่าเป็น bottom sheet หรือ compact panel

**ผลกระทบที่คาดได้จากโครงสร้าง:** ปุ่มเลือกโหมด 6 ปุ่ม, primary actions, bot toolbar, control group ของแต่ละเกม และ status log อาจเบียดพื้นที่เวทีหรือทำให้ขั้นตอน Host บนโทรศัพท์ยาวและสับสน

**ข้อเสนอแก้:** สร้าง Host mobile layout โดยคงคำสั่งเดิมทั้งหมด แต่แยกเป็นเวทีหลัก, ปุ่มเริ่มปาร์ตี้, mode selector แบบ horizontal scroll และแผง “ตั้งค่าการเล่น” แบบพับ/เปิด ไม่แสดง bot controls และ controls ของทุกโหมดพร้อมกัน

**ข้อจำกัด:** เป็น risk finding จาก source ไม่ใช่ผลยืนยันด้วย screenshot เพราะ browser navigation ถูกบล็อกใน sandbox

### QA-04 — P2: ปุ่มผู้เล่นมีเอฟเฟกต์นูน/เงาซ้อนเป็นมาตรฐานเกือบทุกโหมด

**หลักฐานจาก source:** CSS ใน `src/styles/main.css` เพิ่มหลายชั้นของ gradient, inset shadow, raised shadow, glow และขอบหนาสำหรับ action button หลายชุด

**ผลกระทบต่อเป้าหมาย:** ปุ่มแต่ละปุ่มดูโดดเด่นพร้อมกัน ทำให้ลำดับความสำคัญไม่ชัดและหน้าจอมีความรู้สึกแน่น แม้จะสื่อความเป็นเกมอาร์เคดได้ดี

**ข้อเสนอแก้:** เก็บมิติพิเศษไว้เฉพาะ action หลักของแต่ละเกม; ปุ่มรองใช้พื้นผิวเรียบและขอบบาง; ลด glow และเงาซ้อน; ใช้สีทองเป็น accent สำหรับ selected/primary เท่านั้น ไม่ใช้ทุกองค์ประกอบ

### QA-05 — P2: Header มือถือมีเครื่องมือหลายรายการในแถวเดียว

**หลักฐานจาก source:** mobile header แสดงชื่อ/รูปผู้เล่น, กติกา, เพลง, haptic, คะแนน, connection indicator และ leave action ในกลุ่มเดียว

**ข้อเสนอแก้:** เก็บ score และ connection status เป็นข้อมูลสำคัญ; ย้าย guide/music/haptic/leave เข้ากลุ่ม “เพิ่มเติม” หรือเมนูที่ขยายได้ โดย Leave ต้องมี confirmation ตามกติกาปัจจุบัน

### QA-06 — P2: ล็อกการซูมใน viewport meta

**หลักฐานจาก source:** `build.py` สร้าง viewport meta ที่มี `maximum-scale=1.0, user-scalable=no`

**ผลกระทบ:** จำกัดการขยายหน้าจอสำหรับผู้ที่ต้องการอ่านข้อความใหญ่ขึ้น

**ข้อเสนอแก้:** อย่าปิด pinch zoom โดยไม่มีเหตุผลจำเป็น; ควบคุม gesture เฉพาะพื้นที่ joystick/game controls ด้วย `touch-action` และทดสอบว่าไม่กระทบ gameplay

### QA-07 — P2: เอกสารบางส่วนไม่ตรงกับ v1.2.0

พบความไม่สอดคล้องดังนี้:
- `QA/QA_AUDIT_2026-12-11_TH.md` เดิมอ้าง ZIP v1.1.0 และระบุว่าไม่มี APK pipeline ทั้งที่ ZIP ปัจจุบันมีแล้ว (เก็บฉบับเดิมไว้ใน `QA/ARCHIVE/`)
- `docs/UIUX_IMPLEMENTATION_NOTES_TH.md` ยังบอกว่ามี 4 โหมด และเขียน Relic Rush/Fair Judgment เป็นงานอนาคต ทั้งที่ v1.2.0 มี 6 โหมด
- `docs/DEPENDENCIES_AND_LICENSES_TH.md` หัวเรื่องยังใช้ v1.1.0
- มี test description บางรายการที่ยังใช้คำอธิบายเวอร์ชันเก่า ควรปรับข้อความโดยไม่เปลี่ยน test behavior

**ข้อเสนอแก้:** ปรับเฉพาะเอกสารให้ระบุสถานะ v1.2.0 และแยกข้อมูลประวัติใน changelog ออกจาก current-state documentation

## 4. Platform / Deployment Notes

### GitHub Pages
- `deploy-pages.yml` รองรับ `main` และ `master`
- deploy เว็บจาก root โดยใช้ `index.html`, `.nojekyll`, `assets/`
- GitHub Pages เป็น static hosting ไม่ใช่ game server

### Android APK
- มี Android project ใช้ Android WebView + `WebViewAssetLoader`
- workflow ใช้ `gradle assembleDebug` และอัปโหลด `PuanThaluDan-Android-APK` เป็น Actions artifact
- artifact เป็น **Debug APK** ไม่ใช่ signed release build สำหรับ Play Store
- ไม่มี Gradle wrapper (`gradlew`) ใน ZIP; คู่มือปัจจุบันใช้ Gradle ที่ setup ใน GitHub Actions
- ไม่ได้ build APK จริงในการตรวจครั้งนี้ เพราะ environment ไม่มี Gradle

### External services / dependencies
- ตัวเกมใช้ HTML/CSS/Vanilla JavaScript/Canvas/Web Audio ไม่พบการเพิ่ม Game Engine ภายนอกใน build
- PeerJS และ QRCode.js เป็นไลบรารีช่วยเครือข่าย/QR ไม่ใช่ Game Engine; โหลดผ่าน CDN และมี fallback
- Google Fonts เป็นบริการภายนอกและมี system-font fallback
- การเล่นหลายเครื่องต้องมีเครือข่ายและบริการเชื่อมต่อที่เกี่ยวข้อง; อย่าอธิบายว่า multiplayer ใช้งานได้เต็มรูปแบบแบบ offline

## 5. ขอบเขตที่ห้ามเปลี่ยนในการทำ UI/UX

1. ห้ามเพิ่ม Game Engine, framework หรือ build tool ใหม่ เช่น Phaser, PixiJS, Three.js, Unity, Godot, Cocos, React, Vue หรือ Svelte
2. ใช้โครงสร้างเดิม HTML/CSS/Vanilla JavaScript/Canvas/Web Audio
3. ห้ามเปลี่ยนกติกา physics, scoring, playlist, bots, networking, authentication, reconnect, private clue หรือ message schema
4. ห้ามลบ/เปลี่ยนโหมดเกม 6 โหมด, ตัวละคร 110 ตัว, บอส 4 ตัว, ฉาก, BGM และ assets เดิม
5. ห้ามแก้ `Source/index.html` และ hash baseline
6. รักษา DOM IDs และ public event handlers เดิม หากจำเป็นต้องเปลี่ยนต้องทำ compatibility layer และทดสอบทุกจุด
7. คง PeerJS/QRCode.js ตาม dependency ที่มีอยู่; ห้ามเพิ่ม CDN/dependency ใหม่เพื่อแก้ UI

## 6. ข้อจำกัดการตรวจ

- Browser visual E2E: ไม่สำเร็จ เนื่องจาก sandbox ปฏิเสธการนำทางไปยัง local app (`ERR_BLOCKED_BY_ADMINISTRATOR`); จึงไม่มี screenshot จริงจาก runtime
- Android build: ไม่สามารถรันได้ เพราะไม่มี Gradle ใน environment
- Real-device: ไม่ได้ทดสอบ APK install, Android WebView, iOS Safari, touch latency, rotation, network drop หรือหลายเครื่องจริง
- 106 PASS เป็นผล automated suites ตาม assertions ที่มีอยู่เท่านั้น ไม่ใช่การรับรอง release หรือจำนวนผู้เล่นพร้อมกัน

## 7. สรุปสถานะ QA

- **PASS:** Build + syntax + automated regression 106/106  
- **NEEDS WORK:** UI/UX responsive, APK bootstrap mode, safe Git push และ document drift  
- **NOT VERIFIED:** Browser visual, APK build/install และ real-device multiplayer

**คำแนะนำ:** ส่งต่อด้วย `Handoff/16_UIUX_PREMIUM_REFINEMENT_2026-12-11_TH/` โดยให้ Gemini ทำงาน UI-only แบบแบ่งเฟส และห้ามประกาศผ่านจนกว่าจะส่ง screenshot จากทุก viewport พร้อมผล regression รอบใหม่
