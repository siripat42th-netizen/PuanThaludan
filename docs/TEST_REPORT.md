# รายงานการตรวจระบบ — ป่วนทะลุด่าน

**วันที่ตรวจ:** 17 ธันวาคม 2026  
**Release:** `2.5.9` / Android `versionCode 37`  
**เป้าหมาย:** วัดขอบภาพบอสจริงแยกแต่ละตัวและวางบอสทั้ง 8 หลังเส้นชัยโดยไม่ลดขนาดเกินจำเป็น

## สรุปผล

- Production build: `python3 build.py` ผ่าน; SHA-256 อยู่ใน `docs/BUILD_INFO.txt`
- JavaScript: ตรวจ syntax ของทุกไฟล์ source และ generated inline bundle
- Automated regression: **49/49 suites, 342/342 assertions PASS, 0 FAIL**; logs อยู่ใน `QA/current_v259_regression_logs/`
- AEIOU boss visual acceptance: **320/320 scenarios PASS**; ครอบคลุมบอส 8 ตัว, viewport 8 แบบ, 5 sample positions ต่อบอส/viewport
- ขอบเขต Sprite มาจาก Alpha pixels จริงใน PNG ของแต่ละบอส ไม่ได้นับ canvas padding โปร่งใส และรวมส่วนหาง/ส่วนยื่น
- ภาพอ้างอิง 1838×1024: ขนาดวาดบอสแมว 342.73 px; Alpha bounds x=1464–1789; ขอบเส้นชัย x=1404.88; clearance 59.12 px; right margin 49 px ในเฟรม idle
- ค่าต่ำสุดทุกกรณี: ระยะ Sprite จากเส้นชัย **21.44 px**, ระยะ Sprite จากขอบขวา **18.16 px**
- คง finish threshold `x=0.76`, scoring, collision, movement, timing, winner rules และ network protocol เดิม

## ข้อจำกัดที่ยังไม่ได้ยืนยัน

- ยังไม่ได้ deploy GitHub Pages จริง จึงยังไม่ยืนยัน live browser/P2P หลัง deploy
- ยังไม่ได้ compile APK ด้วย Android SDK หรือ install บนอุปกรณ์จริง
- ยังไม่ได้ทดสอบ live PeerJS/P2P ข้ามอุปกรณ์/เครือข่ายจริง

## หลักฐาน

- `QA/run_boss_visual_envelope_acceptance.py`
- `QA/boss_after_finish_actual_renderer_summary_v2.5.9.json`
- `QA/boss_after_finish_actual_renderer_log_v2.5.9.txt`
- `QA/boss_after_finish_tiger_preview_v2.5.9.png`
- `QA/boss_after_finish_all_8_preview_v2.5.9.png`
- `QA/current_v259_regression_summary.json` และ `QA/current_v259_regression_logs/`
