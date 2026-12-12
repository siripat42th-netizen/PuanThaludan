# 15 — แผนลงมือ 90 วันถัดไปและ Technical Backlog

แผนนี้เป็นลำดับแนะนำหลังฐาน `v0.6.0-guide` ไม่ใช่คำยืนยันว่าทำเสร็จแล้ว เป้าหมาย 90 วันแรกคือให้เล่นกับเพื่อนได้จริงอย่างปลอดภัยและเก็บหลักฐานได้ ก่อนเริ่มทำ content pack ใหม่

## Milestone A — สัปดาห์ 1–2: Lock baseline และทบทวนข้อกำหนด

- สร้าง branch ใหม่ ห้ามแก้ `Source/index.html` baseline และเก็บ hash เดิม
- รัน `python3 build.py` และ test suites 4 ชุด
- อ่าน `Handoff/07_NETWORK_AND_ARCHITECTURE_TH.md`, `08_QA_TEST_PLAN_TH.md`, `09_RELEASE_ACCEPTANCE_TH.md`, เอกสาร 13–14 นี้
- ระบุ source-of-truth ของ avatar/mascot ให้ชัด: roster runtime 18 heroes กับ owner mascot slots 5 ตัวเป็นคนละเรื่องหรือจะรวมกันอย่างไร
- เขียน Architecture Decision Record (ADR) สำหรับ transport, URL/QR, host-authoritative state และ reconnect persistence

**Acceptance:** build ซ้ำได้ hash ตรง, test baseline 45/45, source baseline ไม่เปลี่ยน, open questions ถูกบันทึก

## Milestone B — สัปดาห์ 3–4: Network identity / security hardening (ดำเนินการในโค้ดและผ่านชุดทดสอบอัตโนมัติแล้ว ณ v0.6.1-mb-sec; รอตรวจอุปกรณ์จริงใน Milestone E)

งาน:
- ผูก `conn.peer` กับ player identity หลัง join ที่ผ่าน token validation
- สำหรับ gameplay/leave/heartbeat ต้อง derive playerId จาก connection binding ไม่ใช้ payload identity ลอย ๆ
- ตรวจ session token ว่าตรงกับผู้เล่นและห้อง; ปฏิเสธ token missing/mismatch ตาม message type
- เปลี่ยน token generator เป็น Web Crypto `crypto.getRandomValues()`; ไม่มี Math.random fallback สำหรับ credential
- สร้าง private send function และห้าม fallback broadcast สำหรับ `join_ack` หรือข้อมูล private
- บังคับ `roundId` ในทุก gameplay message
- บังคับ `seq` เพิ่มขึ้น; ทิ้ง packet ซ้ำ/ย้อนหลัง และใช้ `msgId` dedupe สำหรับ action/event ที่ one-shot
- ย้าย rate limiter ให้ใช้ transport connection ID + authenticated player ID
- จำกัด size/range ของทุก payload และ validate phase/allowed action

**Acceptance:** tests สำหรับ token spoof, playerId spoof, private message leakage, missing/stale round, replay seq และ flood ผ่านทั้งหมด

## Pre-Milestone C — งานแทรกก่อน Milestone C (คำสั่งเจ้าของเกม + Handoff 2 มินิเกมใหม่และโฉมใหม่)

> **ผลการตรวจสอบความขัดแย้งกับ Milestone เดิม (Conflict Audit):**
> - **ตัวละคร:** เดิมแผน Milestone A–E อ้างอิง "ฮีโร่จำลอง 18 ตัว / ช่องมาสคอตจริง 5 ตัว" — **ตัดสินใจปิดประเด็นแล้ว ณ v0.7.0** โดยลบ 18 ตัวเดิมทั้งหมด และใช้ **ตัวละครทางการ 110 ตัว** (สัตว์วิเศษ 10 + อนิเมะ 50 + ฮีโร่ 50 อาชีพ) แทนอย่างสมบูรณ์
> - **ลำดับงาน:** แทรกงานปรับปรุง UI/UX แฟนตาซี (Astral Carnival) และ 2 มินิเกมใหม่จากโฟลเดอร์ `Handoff/Pre_Milestone_C_UIUX_2Minigames/` เข้ามา **ก่อนเริ่ม Milestone C**
> - **ผลกระทบต่อ Milestone A–B:** ไม่ขัดกัน คงระบบยืนยันตัวตนและการส่งข้อมูลลับถึงเจ้าตัวไว้ใช้ต่อกับมินิเกมบทบาทลับได้ทันที
> - **ผลกระทบต่อ Milestone C (ยังไม่เริ่มจนกว่าจะได้รับคำสั่ง):** เมื่อถึงเวลาทำ Milestone C ต้องขยายการกู้สถานะ reconnect ให้ครอบคลุมสถานะของ 2 มินิเกมใหม่ด้วย
> - **ผลกระทบต่อ Milestone D–F:** การโหลดภาพตัวละคร 110 ตัวใช้ระบบโหลดตามหน้าใช้งาน (lazy load) เพื่อไม่ให้มือถือค้าง และต้องทดสอบโหลดจริงบนอุปกรณ์ใน Milestone E

### Pre-C ขั้นที่ 1 — ทำเสร็จแล้ว ณ v0.7.0
- แทนที่ตัวละคร 18 ตัวเดิมด้วยตัวละครใหม่ครบ **110 ตัว** พร้อมปรับขนาดโมเดลและภาพโปรไฟล์ทุกตัว
- ปรับบอทให้มีมิติเหมือนคนเล่นจริง (6 บุคลิก: สายบุก สายพลิกท้ายเกม สายฮา สายนิ่ง สายล่ก สายไล่ล่าที่ 1) พร้อมกิมมิคจังหวะเร่ง–ล้า, ลังเล, หลบภัย และคำพูดโต้ตอบ
- ยกระดับเพลงประกอบทุกโหมดและครบทั้ง 4 ด่านวิ่งให้ลุ้นระทึกขึ้น พร้อมโหมดเร่งจังหวะ 10 วินาทีสุดท้าย และรองรับการวางไฟล์เพลงจริงไม่มีลิขสิทธิ์ใน `assets/audio/`

### Pre-C ขั้นที่ 2 — คิวถัดไปก่อน Milestone C (อ้างอิง `Handoff/Pre_Milestone_C_UIUX_2Minigames/`)
1. **[เสร็จแล้ว ณ v0.8.0-astral-ui]** ปรับโฉมหน้าจอ Host และมือถือตามสไตล์ **Astral Carnival** โดยแยกชั้นการแสดงผลออกจากตรรกะเกมเดิม (คงเกมเดิม 3 ประเภท + Dash 4 ด่าน + 110 ตัวละคร + ระบบคะแนน 1,000 แต้ม + ระบบความปลอดภัย Milestone B ไว้ครบ)
2. ทยอยเพิ่ม **2 มินิเกมใหม่** ทีละเกมผ่านตัวเชื่อม `GameAdapter` (ตัด ปรุงยาอลเวง, วาดป่วนทายภาพ และ ใครคือจอมลวง ออกแล้ว):
   - **[เสร็จแล้ว ณ v0.9.0-relic-rush]** เกม 1: **Relic Rush — ชิงผลึกข้ามมิติ** (60 วินาที — เก็บและชิงผลึกนำกลับแท่นฝาก)
   - **[เสร็จแล้ว ณ v0.9.5-prec-complete]** เกม 2: **Fair Judgment — ตัดสินอย่างเป็นธรรม** (1 นาที — สถานการณ์จำลองเดียวกันแต่ทุกคนเห็นข้อมูลคนละส่วน ต้องแลกเปลี่ยนข้อเท็จจริง เลือกจากหลายทางเลือก คะแนนทีมขึ้นอยู่กับเหตุผลและความเป็นธรรม)

## Milestone C — สัปดาห์ 5–6: Reconnect และ Peer lifecycle (ดำเนินการในโค้ดและผ่านชุดทดสอบอัตโนมัติแล้ว ณ v1.0.0-mc-reconnect; รอตรวจอุปกรณ์จริงใน Milestone E)

งาน:
- เพิ่ม host heartbeat และ client watchdog พร้อม last-seen/status display
- กำหนด client reconnect backoff, retry max, manual retry, closed-room terminal state
- เพิ่ม Host Peer `unavailable-id` retry แบบจำกัดจำนวนครั้งเมื่อ refresh; หากต้องเปลี่ยน room code ต้องแจ้ง Host และ QR ใหม่อย่างชัดเจน
- ตัดสินใจ policy เมื่อ Host reload: (A) คะแนน/ผู้เล่นหายและเริ่ม room ใหม่อย่างชัดเจน หรือ (B) persist state/session map แบบ versioned และ recover พร้อม tests
- เพิ่ม TURN เฉพาะเมื่อผลทดสอบ real network ชี้ว่า STUN-only เชื่อมไม่ได้ และจัดเก็บ credential อย่างปลอดภัย

**Acceptance:** client reload/reconnect ใน Host session เดิมแล้ว playerId/mascot/score กลับมาตามที่กำหนด; host close ไม่วน reconnect ไม่สิ้นสุด; room conflict มีข้อความแก้ปัญหา

## Milestone D — สัปดาห์ 7–8: GitHub Pages + CI (ดำเนินการในโค้ด/เวิร์กโฟลว์และผ่านชุดทดสอบอัตโนมัติแล้ว ณ v1.1.0-md-ci-pages; พร้อมอัปขึ้น GitHub เพื่อทำ Milestone E)

งาน:
- publish เกมจาก root ตามโครงสร้างที่มี `index.html` และ `assets/`
- ตรวจ URL QR บน desktop, Android Chrome และ iOS Safari (ถ้าจะประกาศรองรับ)
- เพิ่ม GitHub Actions: Python setup → `python3 build.py` → Python regression suites → JavaScript syntax checks → upload build artifact
- แยก Pages deployment workflow จาก CI test/build workflow
- Pin third-party dependency versions และบันทึก license/source/version/fallback
- ทำ fallback เมื่อ QR CDN/PeerJS CDN โหลดไม่ได้ โดยยังแสดง room code และสถานะออนไลน์ผิดพลาด

**Acceptance:** push แล้ว CI ทำงานและ artifact มี hash; Pages URL เปิดหน้าได้; QR นำไปหน้า game join view ถูกต้อง; CI ไม่แสร้งว่าทดสอบมือถือจริง

## Milestone E — สัปดาห์ 9–10: Real-device Network Trial

ทดสอบ 1, 2, 5, 10 เครื่องตามที่มีจริง:
- ทุกเครื่อง Wi-Fi เดียวกัน
- Host Wi-Fi / Player mobile data หรือคนละ Wi-Fi
- client reload, background/foreground, rotate portrait/landscape
- Host refresh, host close, client close, network dropout, กลับมาออนไลน์
- 30 นาที play session และ start/rematch ซ้ำ

บันทึกทุกครั้ง: build hash, date/time, device model, OS, browser, network type, player count, average/min FPS, reconnect time, latency/RTT (ถ้ามี), packet drops, observed defects, evidence

**Acceptance:** ระบุได้ว่า test ผ่านจริงกี่เครื่องและรูปแบบเครือข่ายใด ห้ามอนุมาน 20–50 เครื่องจากการมี bots หรือ static tests

## Milestone F — สัปดาห์ 11–12: Gameplay playtest และ release checkpoint

- เล่นกับเพื่อน 3 กลุ่มหรือมากกว่าที่มีขนาดกลุ่มต่างกัน
- ทดสอบ party default sequence ให้จบและ rematch
- ขอ feedback: ช่วงที่สนุกที่สุด, จุดน่าเบื่อ/สับสน, อยากเล่นซ้ำหรือไม่
- ปรับ timer/difficulty/obstacle cadence ตามหลักฐาน ไม่ปรับเพราะความรู้สึกของผู้พัฒนาเพียงคนเดียว
- ทำ bug triage S0–S3, run regression หลังทุก fix, ส่ง ZIP ใหม่พร้อม changelog/hash/known issues

**Acceptance:** ไม่มี S0/S1, full party run ผ่าน, เผยแพร่รายงาน real-device ที่กรอกจริง และมี backlog รอบถัดไปที่จำกัดไม่เกิน 3 เป้าหมายใหญ่

## ลำดับความสำคัญของ Backlog

| Priority | งาน | เหตุผล | ปิดเมื่อ |
|---|---|---|---|
| P0 | connection identity binding | ป้องกันผู้เล่นส่ง input แทนคนอื่น | spoof tests ผ่าน |
| P0 | private unicast สำหรับ token/ข้อมูลส่วนตัว | ป้องกัน token รั่วใน broadcast | leakage test ผ่าน |
| P0 | required roundId + monotonic seq | ป้องกัน stale/replayed input | missing/stale/replay tests ผ่าน |
| P0 | real-device trial | ยังไม่มีหลักฐานว่าออนไลน์ข้ามเครือข่ายทำงานจริง | รายงานอุปกรณ์จริงครบ |
| P1 | heartbeat/watchdog | ตรวจจับ Host หายแบบเงียบ | silent-drop test ผ่าน |
| P1 | host Peer conflict retry | ลดปัญหา refresh แล้ว room ID ยังถูกจอง | repeated refresh test ผ่าน |
| P1 | CI + Pages deployment split | ลดโอกาสเผยแพร่ build ที่ test ไม่ผ่าน | Actions workflow ผ่านบน repository |
| P1 | dependency/CDN fallback | ลดการเปิดไม่ได้เมื่อ CDN ล้ม | offline/CDN blocked test ผ่าน |
| P1 | mascot roster decision (ปิดแล้ว ณ v0.7.0) | เจ้าของเกมอนุมัติใช้ชุด 110 ตัวละครแทน 18 ตัวเดิม | เสร็จสมบูรณ์ (110/110 ตัว) |
| P2 | new minigame prototype | ขยายความสนุกหลังแกนหลักเสถียร | playtest เห็นคุณค่าและไม่ regress |
| P2 | content pack/editor | เพิ่ม content ได้โดยไม่แตะ core | schema/validator/migration tests ผ่าน |

## Definition of Done สำหรับทุกงานที่ Gemini/GPT ส่งกลับ

1. ระบุ scope ที่ทำ/ไม่ได้ทำ
2. รายชื่อไฟล์ที่เปลี่ยน พร้อมเหตุผล
3. บันทึก design/architecture decisions
4. แสดงคำสั่งทดสอบที่รันจริงและ output summary
5. แยก PASS/FAIL/BLOCKED/NOT RUN
6. ระบุ build version และ SHA-256
7. ระบุ known issues และวิธี rollback
8. แนบ ZIP ที่มี source/build/assets/docs เมื่อเป็น milestone
9. ไม่ลบ test หรือ disable validation เพื่อให้ผ่าน
10. ไม่เปลี่ยน game engine และไม่ rewrite ทั้งโปรเจกต์หากยังไม่มีหลักฐานว่าจำเป็น
