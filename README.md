# ป่วนทะลุด่าน (MAD DASH) — เวอร์ชัน v2.2.0

เกมปาร์ตี้จอใหญ่เล่นร่วมกันผ่านมือถือ (รองรับทั้ง **GitHub Pages** และ **แอป Android APK**) มี **5 โหมดเกมที่เปิดใช้งานใน v2.2.0**, **116 ตัวละคร** (🌟 6 ตัวป่วน + 10 สัตว์วิเศษ + 50 อนิเมะ + 50 ผู้กล้า) และ **โหมดทดลองเล่น (ไม่เก็บคะแนน)**

- **หน้าเว็บเล่นเกม:** https://siripat42th-netizen.github.io/PuanThaludan/
- **ดาวน์โหลดแอป Android (.apk):** https://github.com/siripat42th-netizen/PuanThaludan/releases/latest
- **เวอร์ชันแอป Android:** `versionName "2.2.0"` / `versionCode 25` (`PuanThaluDan_v2.2.0_QA-debug.apk` และ `PuanThaluDan_v2.2.0_Release-signed.apk` เมื่อตั้งค่า Keystore Secrets)

รายงานตรวจซ่อมล่าสุด: `QA/PIPELINE_FIX_AUDIT_2026-12-12_TH.md` (26 suites / 190 assertions PASS; APK จริงและอุปกรณ์จริงยังรอทดสอบ)

## วิธีอัปขึ้นเว็บและสร้างแอป Android (.apk) อัตโนมัติ
1. ตั้งค่าครั้งแรกบน GitHub: **Settings → Pages → Source: GitHub Actions** และ **Settings → Actions → General → Read and write permissions**
2. ดับเบิลคลิก **`FORCE_UP_GITHUB.bat`** เพื่ออัปขึ้น GitHub (ระบบจะ Clone ประวัติเดิม, อัปเดตไฟล์โดยไม่ Force Push และลบเฉพาะ workflow YAML เก่าที่ไม่มีใน ZIP เพื่อไม่ให้ Release รุ่นเก่ารันซ้ำ)
   - สคริปต์รุ่นนี้เป็น ASCII + CRLF สำหรับ Windows CMD โดยตรง รองรับ `py -3` หรือ `python` และใช้โฟลเดอร์ `assets` ตัวพิมพ์เล็กเพียงชื่อเดียว ไม่ต้องรันไฟล์ช่วยรวมโฟลเดอร์แยกต่างหาก
3. GitHub Actions จะตรวจ Syntax ของ JavaScript ทุกไฟล์, Build เว็บ และรัน Regression ทั้งหมดก่อนเผยแพร่ หาก Verification ไม่ผ่านจะไม่ Deploy Pages หรือสร้าง APK
4. ปิด–เปิดเว็บชั่วคราวได้จาก **`SWITCH_WEB_ON_OFF.bat`** หรือจากปุ่มในแอป/มือถือ (ใช้กุญแจแบบ session-only ในหน่วยความจำเท่านั้น ไม่บันทึกลงเครื่อง)

## โหมดเกมที่เปิดใช้งานใน v2.2.0 (5 โหมด)
1. **🎤 เวทีอิสระ**
2. **🎵 เต้นตามจังหวะ** (มีปุ่มทดลองเล่นไม่เก็บคะแนน)
3. **🐱 เออีไอโอยู** (บอส 4 ตัว + ปุ่มทดลองเล่นไม่เก็บคะแนน)
4. **❓ รู้มั้ย?** (Trivia Elimination 6 หมวด / 15 วินาที / ระดับ 3E-3M-4H)
5. **🏃 วิ่งฝ่าด่าน** (ครบ 4 ด่านต่อเนื่อง + ปุ่มทดลองเล่นไม่เก็บคะแนน)

> หมายเหตุ: โหมดชิงผลึกข้ามมิติ (Relic Rush) และตัดสินอย่างเป็นธรรม (Fair Judgment) ถูกพักจากเมนูและรายการสุ่มเกมใน v2.2.0 จึงไม่นับเป็นโหมดที่เปิดให้เล่นในรุ่นนี้
