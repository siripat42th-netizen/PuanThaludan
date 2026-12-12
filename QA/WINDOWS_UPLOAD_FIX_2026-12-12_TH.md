# Windows GitHub Upload Fix — 2026-12-12

## อาการที่ผู้ใช้ส่งภาพมา

`FORCE_UP_GITHUB.bat` หยุดทันทีหลังแสดงขั้นตอน `[0/5]` และ Windows CMD รายงานว่าอักขระคำสั่งที่อ่านผิดรูปไม่ใช่คำสั่งภายในหรือภายนอก

## สิ่งที่ตรวจพบใน ZIP ก่อนหน้า

- ไฟล์ batch มี line ending ปะปนระหว่าง CRLF และ LF
- มีการแทรกบรรทัดคำสั่งใหม่เป็น UTF-8 ภาษาไทยใน batch file ซึ่ง CMD ต้องตีความตาม code page ของเครื่องและมีโอกาสแสดงผล/แยก token ผิด
- มีการเรียก helper Python เพิ่มทั้งที่ ZIP มี `assets` ตัวพิมพ์เล็กเพียงโฟลเดอร์เดียวอยู่แล้ว และบน Windows การแตก ZIP จะใช้ชื่อ directory ที่ไม่แยกตัวพิมพ์เล็ก-ใหญ่

## การแก้ไขในรุ่นนี้

- เขียน `FORCE_UP_GITHUB.bat` ใหม่ทั้งไฟล์เป็น ASCII-only และ CRLF ทั้งหมด
- รองรับ Python Launcher (`py -3`) ก่อน และ fallback เป็น `python`
- ตัด helper `merge_asset_case.py` ออก ไม่ต้องสั่งรันไฟล์เพิ่ม
- ตรวจว่ามี `assets\mascots\char_001.png` ก่อน Build
- Build เว็บในโฟลเดอร์ต้นทางก่อน จากนั้น Clone Repository เดิม, overlay ไฟล์, Build ซ้ำใน working copy, Commit และ Push ปกติ
- ไม่ใช้ `git push --force` และไม่ตั้ง `core.ignorecase=false` บน Windows
- ลบเฉพาะ workflow YAML ใน remote ที่ไม่มีชื่อเดียวกันใน ZIP นี้
- หาก Clone, Build, Copy หรือ Push ล้มเหลว สคริปต์หยุดและแจ้งข้อผิดพลาด ไม่รายงานว่าสำเร็จ

## ขอบเขตการทดสอบ

- `build.py` สำเร็จ
- JavaScript source modules ทั้งหมดผ่าน `node --check`
- inline bundle ใน `index.html` ผ่าน `node --check`
- regression suites ตรวจ UI, game logic, security, reconnect, CI, APK config และ uploader
- ตรวจไฟล์ batch เป็น ASCII-only และ CRLF-only
- ตรวจ ZIP integrity และตรวจไม่พบ path collision ที่ต่างกันเฉพาะตัวพิมพ์เล็ก/ใหญ่

ข้อจำกัด: ไม่สามารถยืนยัน GitHub authentication, remote branch protection, GitHub Actions run หรือการติดตั้ง APK บนอุปกรณ์จริงจากสภาพแวดล้อมตรวจสอบนี้ได้


## Hotfix เพิ่มเติมหลังทดสอบบน Windows (Robocopy)

- อาการ: `ROBOCOPY` แสดง `ERROR: No Destination Directory Specified` และแสดง source path กลืนอาร์กิวเมนต์ destination/options ต่อท้าย
- สาเหตุ: `%SOURCE_DIR%` ลงท้ายด้วย backslash (`\`) และถูกครอบด้วยเครื่องหมายคำพูด ทำให้ parser ของคำสั่งภายนอกบน Windows ตีความเครื่องหมายปิด quote ผิด
- วิธีแก้: เรียก source เป็น `"%SOURCE_DIR%."` (เพิ่ม `.` ต่อท้าย path เช่น `C:\project\.`) เพื่อไม่ให้ quoted argument ลงท้ายด้วย backslash พร้อมแสดง source/destination ก่อนเริ่มคัดลอก
- ผลที่คาดหวัง: Robocopy จะได้รับอาร์กิวเมนต์ 2 ตำแหน่งชัดเจน คือ source และ destination ก่อน options; exit code 0–7 ถือว่าคัดลอกสำเร็จ ส่วน 8 ขึ้นไปถือว่าล้มเหลว
