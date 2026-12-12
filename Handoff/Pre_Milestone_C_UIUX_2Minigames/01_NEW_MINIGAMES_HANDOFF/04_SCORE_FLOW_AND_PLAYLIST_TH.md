# 04 — Party Flow, Playlist และ Scoring Integration

## Lifecycle กลาง
ใช้ `PartyDirector` เดิมทั้งหมด:
`LOBBY → READY_CHECK → COUNTDOWN → GAME_INTRO → PLAYING → ROUND_RESULTS → INTERMISSION → FINAL_RESULTS`

## จำนวนผู้เล่นขั้นต่ำ

| เกม | ขั้นต่ำ | เป้าหมายสูงสุด | กรณีคนไม่พอ |
|---|---:|---:|---|
| Relic Rush — ชิงผลึกข้ามมิติ | 2 คน | 8 คน | ปิด/ข้ามใน playlist หรือเติมบอทได้ |
| Fair Judgment — ตัดสินอย่างเป็นธรรม | 3 คน | 10 คน | แจ้งเตือนขั้นต่ำ 3 คน (ทดสอบพร้อมบอทได้ในโหมดทดลอง) |

## Playlist แนะนำ
- **ชุดแอ็กชันป่วน (6–8 นาที):** Dance → Relic Rush → Aeiou → Dash (4 ด่าน)
- **ชุดครบเครื่อง (8–11 นาที):** Dance → Relic Rush → Aeiou → Fair Judgment (1 นาที) → Dash (4 ด่าน)
- **ชุดสมองและปาร์ตี้:** Relic Rush → Fair Judgment → Dance

## Scoring
ใช้ `ScoringService` เดิม (0–1000 คะแนนมาตรฐานต่อเกม, 60% สัดส่วนคะแนน + 40% อันดับ, ล็อกด้วย `roundId` ป้องกันคะแนนซ้ำ) โดย Fair Judgment คำนวณ raw score จาก 70% คะแนนทีม (ความเป็นธรรม + เหตุผล + ความร่วมมือ) และ 30% ความสอดคล้องของคำตัดสินส่วนตัว
