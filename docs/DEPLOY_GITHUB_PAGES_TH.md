# คู่มืออัปขึ้นเว็บ (GitHub Pages) และสร้างแอป Android APK อัตโนมัติ (v2.2.0)

- **คลังเป้าหมาย:** `https://github.com/siripat42th-netizen/PuanThaludan.git`
- **ลิงก์เว็บเกม:** `https://siripat42th-netizen.github.io/PuanThaludan/`
- **ลิงก์โหลดแอป APK ล่าสุด:** `https://github.com/siripat42th-netizen/PuanThaludan/releases/latest`

1. ทั้ง `deploy-pages.yml` และ `build-apk.yml` ถูกคุมด้วย **Reusable CI Gate (`reusable-verify.yml`)** — หากชุดทดสอบใดไม่ผ่านจะไม่มีการเผยแพร่เว็บหรือสร้างไฟล์ `.apk`
2. ไฟล์อัปโหลดหลักคือ **`FORCE_UP_GITHUB.bat`** (Clone ประวัติเดิม คัดลอกไฟล์ใหม่ และ Push โดยไม่ใช้ force)
3. ไฟล์ `.apk` แยกชื่อชัดเจนระหว่าง **`PuanThaluDan_v2.2.0_QA-debug.apk`** และ **`PuanThaluDan_v2.2.0_Release-signed.apk`** (เมื่อตั้งค่า `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` ใน GitHub Secrets)
