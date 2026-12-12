# รายงานตรวจซ่อมระบบและ UI/UX — ป่วนทะลุด่าน v2.2.0

**วันที่ตรวจ:** 12 ธันวาคม 2026  
**ไฟล์ตั้งต้น:** `PuanThaluDan_v2.2.0_RuuMai_MMORPG_APK.zip`  
**ผลตรวจ:** แก้ไขบล็อกเกอร์ของ JavaScript/CI แล้ว; regression ผ่านครบ; ยังไม่ถือว่า APK พร้อมปล่อยจริงจนกว่า GitHub Actions และการทดสอบอุปกรณ์จริงจะผ่าน

## 1. สรุปสาเหตุที่ Actions ล้มเหลว

ทำซ้ำจาก ZIP เดิมด้วย `python3 build.py` แล้วตรวจ inline script ของ `index.html` ด้วย `node --check` พบข้อผิดพลาดจริง:

```text
/tmp/orig-app-inline.js:6834
          else {
          ^^^^
SyntaxError: Unexpected token 'else'
```

ต้นเหตุอยู่ที่ `src/games/aeiou.js` ใน branch ช่วงบอส AEIOU ระยะ `red`: มี `else` ซ้ำอยู่ภายใน `else` อีกชั้น ทำให้ JavaScript ทั้งก้อน parse ไม่ผ่าน แม้ตัวเกมและหน้าจอจะถูกประกอบเป็นไฟล์ `index.html` ได้ก็ตาม

**ผลต่อ GitHub Actions:** ทั้ง `build-apk.yml` และ `deploy-pages.yml` เรียก `.github/workflows/reusable-verify.yml` เหมือนกัน และมี `needs: verify` ก่อน Build APK/Deploy Pages เมื่อ syntax gate ไม่ผ่าน ทั้งสอง workflow จึงหยุดก่อนเผยแพร่ ส่วนรายการ `pages build and deployment` ที่เป็นสีเขียวในภาพเป็น workflow อีกชุดหนึ่ง ไม่ได้ยืนยันว่า APK build ผ่าน

**แก้แล้ว:** ลบ `else` ที่ซ้ำ โดยคงเงื่อนไขบอท/จังหวะเล่นเดิมไว้ และเพิ่ม source-level `node --check` ให้ GitHub ตรวจ JavaScript ทุกไฟล์ก่อน bundle รวมทั้งตรวจ bundle สุดท้ายอีกครั้ง เพื่อให้ log ชี้ไฟล์ต้นเหตุได้ทันที

## 2. ประเด็น workflow เก่าค้างใน Repository

ใน ZIP นี้มี workflow ปัจจุบัน 4 ไฟล์ ได้แก่ `build-apk.yml`, `deploy-pages.yml`, `reusable-verify.yml` และ `ci-build-test.yml` ไม่มี workflow ที่ตั้งชื่อ `Release v1.2.10: Trigger Pages & APK` ตามภาพ

ตัวอัปโหลดเดิมคัดลอกไฟล์ด้วย `robocopy /E` ซึ่งเพิ่ม/ทับไฟล์ แต่ไม่ลบไฟล์เดิมที่ไม่มีอยู่ใน ZIP ดังนั้น **มีความเป็นไปได้สูง** ว่า workflow YAML รุ่นเก่าซึ่งอยู่บน GitHub จะยังค้างและรันซ้ำหลัง Push (ยังยืนยันไฟล์บน remote ไม่ได้จากเครื่องมือตรวจนี้)

**แก้แล้วใน `FORCE_UP_GITHUB.bat`:** ก่อนคัดลอกชุดใหม่ จะลบเฉพาะ `.yml/.yaml` ใต้ `.github/workflows` ที่ไม่มีชื่ออยู่ใน ZIP ปัจจุบัน จากนั้นคัดลอก workflow ชุดปัจจุบันขึ้นไป การลบนี้ไม่ลบ Git history และไม่แตะไฟล์อื่นใน Repository

## 3. ความปลอดภัยและความน่าเชื่อถือของการอัปโหลด

- เปลี่ยนเป็น Clone Repository ปลายทางก่อน แล้ว Overlay ไฟล์โปรเจกต์และ Commit บนประวัติเดิม
- ใช้ `git push -u origin main` แบบปกติเท่านั้น ไม่มี `git push --force` และไม่มี fallback ที่เขียนทับประวัติ
- เพิ่มการรองรับ Repository ว่างด้วย `git checkout --orphan main`
- ถ้า GitHub ปฏิเสธ Push เพราะสิทธิ์, Branch protection หรือ remote เปลี่ยนระหว่างทำงาน สคริปต์จะหยุดโดยไม่เขียนทับ และเก็บ working copy ไว้ให้ตรวจ
- ต้องมี Git for Windows, Python 3 ที่เรียกได้ด้วย `py -3` หรือ `python`, และ Git Credential Manager/การเข้าสู่ระบบ GitHub ที่มีสิทธิ์ Push ไป Repository นี้

## 4. UI/UX ที่ตรวจและแก้ไข

### แก้ไขแล้ว

- จอแนวนอนที่ความสูงไม่เกิน 500px: เพิ่ม responsive compact layout เฉพาะหน้า Entry/Launcher ลดช่องว่างและขนาด mascot/input/header และกำหนดปุ่มหลักให้คงขนาดสูง 46px เพื่อลดโอกาสที่ CTA จะตกขอบล่าง
- ไม่เปลี่ยนกติกาเกม, scoring, bot difficulty, network protocol, ระบบห้อง หรือ flow การเล่น
- คงหน้าตา Portrait และ Desktop/Tablets ไว้ตามเดิม โดย CSS ใหม่ทำงานเฉพาะ media query แนวนอนจอสั้น

### จุดที่ยังควรเก็บรายละเอียดหลังทดสอบเครื่องจริง

- แถบเครื่องมือ Host บนมือถือยังมีปุ่มขนาดเล็กหลายรายการ; ควรตรวจการแตะด้วยนิ้วและความชัดของ label บนอุปกรณ์ 360px
- ชื่อผู้เล่นในแผงเลือกตัวละครจะถูกตัดเมื่อพื้นที่แคบ ควรคง tooltip/รายละเอียดเมื่อแตะเพื่อไม่ให้แยกตัวละครที่ชื่อใกล้กันยาก
- ควรตรวจ layout หลังเปิด keyboard, drawer, modal และแถบระบบ Android/iOS จริง โดยเฉพาะ safe-area และการเปลี่ยน orientation

มีภาพอ้างอิงหน้า Launcher, Host และ Tablet อยู่ที่ `QA/screenshots/` ภาพเหล่านี้ใช้ตรวจองค์ประกอบ/การจัดวาง ไม่ใช่หลักฐานยืนยัน E2E หลัง hotfix ทุก viewport

## 5. ตรวจ Android APK / GitHub workflow

- Android project ใช้ Android Gradle Plugin 8.5.2, Gradle 8.7 ที่ติดตั้งใน workflow, Java 17, compile SDK 34, target SDK 34, min SDK 24
- `AndroidManifest.xml` และ `MainActivity.java` กำหนด `sensorLandscape`, immersive fullscreen, WebViewAssetLoader และโหลด `assets/www/index.html?apk=1` ซึ่งสอดคล้องกับการแพ็กเว็บลง APK
- `build-apk.yml` สร้าง QA debug APK ด้วย `assembleDebug`; Release-signed APK เป็น optional และต้องตั้งค่า Keystore Secrets
- Workflow YAML ทั้ง 4 ไฟล์ parse ได้; reusable verification ถูกเรียกทั้งใน Pages และ APK workflow

**ยังยืนยันไม่ได้:** เครื่องตรวจนี้ไม่มี Android SDK/Gradle และไม่สามารถเชื่อม GitHub remote ได้ จึงยังไม่ได้ Build APK จริง, Push commit, ตรวจ log ของ Actions บน remote, ติดตั้ง APK หรือทดสอบ multiplayer ผ่านเครือข่ายจริง

## 6. แก้ปัญหา Windows CMD จากภาพรอบล่าสุด

ภาพที่ผู้ใช้ส่งจาก ZIP รุ่นก่อนแสดง Windows CMD รายงานว่าอักขระคำสั่งผิดรูปไม่ใช่คำสั่ง หลังเริ่มขั้นตอนรวม `Assets/assets` ตรวจพบว่าไฟล์ batch รุ่นนั้นมี CRLF/LF ปะปนกัน และมีข้อความภาษาไทย UTF-8 ที่ถูกแทรกในสคริปต์ CMD

**แก้แล้วใน ZIP ฉบับสมบูรณ์:** เขียน `FORCE_UP_GITHUB.bat` ใหม่ทั้งไฟล์เป็น ASCII-only + CRLF-only, เลือกใช้ `py -3` เมื่อรันทดสอบเวอร์ชันได้ และ fallback เป็น `python` เมื่อรันทดสอบได้, ลบการเรียก helper `merge_asset_case.py` ที่ไม่จำเป็น, ตรวจไฟล์ `assets\mascots\char_001.png` ก่อน Build และไม่บังคับ `core.ignorecase=false` บน Windows

## 7. ผลการทดสอบล่าสุด

| รายการ | ผล |
|---|---:|
| `python3 build.py` | PASS |
| Source JavaScript | 25/25 ไฟล์ผ่าน `node --check` |
| Built `index.html` inline script | PASS |
| Regression suites | 26 suites / 190 PASS / 0 FAIL |
| GitHub workflow YAML parse | 4/4 PASS |
| Browser visual E2E จาก local URL | BLOCKED: `ERR_BLOCKED_BY_ADMINISTRATOR` |
| Android Gradle assemble / install | NOT VERIFIED: ไม่มี Android SDK/Gradle ใน environment |
| GitHub Push / remote Actions | NOT VERIFIED: remote access ไม่พร้อมใช้งานใน environment |

**Build SHA-256:** `6d007a847e5e1918e6fbacb76d74dcb5e7e6f862db21f8c5af3eb137bd26cfd5`  
**Source baseline SHA-256:** `353d482e079849b4cd55158c48671622ebb4a63a55db6649517826e492787fc1` (คงเดิม)

## 8. ขั้นตอนที่ผู้ใช้ต้องทำหลังแตก ZIP

1. ใน GitHub Repository ตรวจให้ `Settings → Pages → Build and deployment → Source` เป็น `GitHub Actions`
2. ตรวจ `Settings → Actions → General → Workflow permissions` ให้ `Read and write permissions` หากต้องการให้ workflow สร้าง GitHub Release ด้วย `GITHUB_TOKEN`
3. บน Windows ติดตั้ง Git for Windows และ Python 3; ตรวจว่า `git --version` และอย่างใดอย่างหนึ่งระหว่าง `py -3 --version` หรือ `python --version` ใช้งานได้
4. เข้าสู่ระบบ GitHub ผ่าน Git Credential Manager แล้วดับเบิลคลิก `FORCE_UP_GITHUB.bat`
5. เปิด Actions: ต้องเห็น Verification ผ่านก่อน แล้ว `Deploy GitHub Pages` และ `Build Android APK` จึงจะผ่านได้
6. APK debug จะอยู่ใน Actions → Build Android APK → Artifacts; Release asset จะมีเมื่อ workflow สร้าง Release สำเร็จ

อย่าใช้ Force Push เพื่อแก้ปัญหา Push rejected; ให้แก้สิทธิ์/Branch protection หรือดึงประวัติ remote มารวมอย่างปลอดภัยแทน


## Windows uploader hotfix: Robocopy path parsing

ภาพล่าสุดจากผู้ใช้แสดง `ERROR: No Destination Directory Specified` โดย Robocopy นำ source path ที่ลงท้ายด้วย `\` ไปกลืน argument อื่นทั้งหมด สาเหตุเกิดจากการครอบ path ที่ลงท้ายด้วย backslash ด้วย quote ใน command line ของโปรแกรมภายนอก

แก้ `FORCE_UP_GITHUB.bat` ให้ source argument เป็น `"%SOURCE_DIR%."` ซึ่งแปลง path เช่น `C:\project\` เป็น `C:\project\.` จึงไม่จบ argument ด้วย backslash พร้อมพิมพ์ source และ destination ก่อนคัดลอก และเพิ่ม regression assertion `V221-GIT-04` สำหรับป้องกันการย้อนกลับของข้อผิดพลาดนี้
