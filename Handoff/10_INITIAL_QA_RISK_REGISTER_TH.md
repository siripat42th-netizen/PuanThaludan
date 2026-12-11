# 10 — Initial QA Risk Register (ตรวจจากไฟล์ ไม่ใช่ผลทดสอบ runtime)

| ID | ประเด็น | ประเภท | หลักฐานฐานงาน | ความเสี่ยง/งานต่อ |
|---|---|---|---|---|
| R-01 | avatar ปัจจุบันเป็น emoji 12 แบบ | Gap confirmed | `AVATARS` | replace with exactly five approved mascot assets |
| R-02 | Host ยังไม่มี local player input mapping เป็นทางการ | Gap confirmed | Host controls + mobile embedded controller; no keyboard/gamepad event mapping found | add host player adapter & focus-safe keyboard mapping |
| R-03 | ต้องให้ host เลือกโหมด/กดเริ่มเองแยกเกม | Gap confirmed | tab and per-game start buttons | implement PartyDirector playlist state machine |
| R-04 | external CDN dependencies | Dependency risk confirmed | PeerJS, QRCode.js, Google Fonts URLs | offline/blocked-CDN/fallback test; record external service limits |
| R-05 | claim 20–50 concurrent clients not verified | Evidence gap confirmed | original upload note claims 20–50; no stress-test report in ZIP | load test real devices; publish verified limit only |
| R-06 | reconnect/late join/duplicate identity scenarios | QA risk | connection open/data/close handlers exist, robust session policy not evidenced | build test cases and improve lifecycle |
| R-07 | clipboard copy can fail silently | UX/robustness risk | clipboard call has no awaited success/error feedback | secure-context fallback and user-visible outcome |
| R-08 | game state transitions after repeated clicks/restarts | QA risk | multiple timers/RAF/stateful modes | idempotency guards, cleanup, soak test |
| R-09 | collage images cannot be dropped into game as separate sprites | Art pipeline gap | supplied visual boards are composite boards | create separated, optimized, documented runtime assets |
| R-10 | iOS compatibility not demonstrated | Evidence gap | upload notes describe mobile scanning generally; no test record | actual iOS Safari scan/join/controller QA |

**หมายเหตุ:** รายการนี้เป็น risk/gap register จาก static inspection ไม่ได้พิสูจน์ว่า runtime bug เกิดขึ้นแล้ว ต้องนำไป reproduce และบันทึก actual result ก่อนจัดเป็น bug ที่ยืนยันแล้ว
