# 05 — Technical Integration & Network Safety (2 มินิเกมใหม่)

## โมดูลที่ลงทะเบียนผ่าน `GameRegistry`
1. `src/games/relic-rush.js` (`relic_rush`)
   - State: arena seed, crystals, deposit altars, guardian hazards, player carry state, dash cooldown
   - Input: `relic_move`, `relic_dash` (Host คำนวณตำแหน่งและการชนเองทั้งหมด)
   - Private data: ไม่มีข้อมูลลับ
2. `src/games/fair-judgment.js` (`fair_judgment`)
   - State: scenarioId, phase (`briefing` / `deliberate` / `reveal`), timer (60s), assignedCluesByPlayer (private Map), choicesByPlayer, reasonByPlayer, teamVerdict
   - Input: `fj_vote` (`{ choiceId, reasonId }`) — 1 สิทธิ์ต่อคนต่อรอบ ล็อกด้วย `roundId` + `msgId`
   - Private data: **การ์ดข้อเท็จจริงเฉพาะผู้เล่น** ส่งผ่าน `sendPrivateToConnection()` ของ Milestone B เท่านั้น ห้ามใส่ใน `live_frame` หรือ `host_state` ก่อนช่วงเฉลย

## ความปลอดภัยและการป้องกันการโกง
- ใช้การผูก connection + sessionToken + monotonic `seq` + `msgId` dedupe + `roundId` ที่มีอยู่แล้วใน Milestone B
- Fair Judgment ใช้คลังสถานการณ์และตัวเลือกที่กำหนดไว้ล่วงหน้า (curated) ไม่รับ free-text เพื่อป้องกันสแปมและคำไม่เหมาะสม
