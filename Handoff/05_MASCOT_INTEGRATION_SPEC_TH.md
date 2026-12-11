# 05 — Mascot Integration Specification (5 Characters)

## Source of truth
รูปลักษณ์มาสคอตทั้ง 5 ต้องมาจากไฟล์ artwork ที่เจ้าของโครงการส่งให้เท่านั้น ห้าม Gemini สร้างตัวละครแทน ปรับสี/รูปทรง/อวัยวะ/เครื่องแต่งกาย/สัดส่วน/หน้าตาเองโดยไม่มีการอนุมัติ

## Asset contract ต่อหนึ่งตัว
โฟลเดอร์ `Assets/Mascots/Mascot_01` … `Mascot_05` ควรมี: `preview.png`, `manifest.json`, `idle.*`, `run.*`, `jump.*`, `fall_or_hit.*`, `victory.*`, `defeat.*` หรือ sprite sheet รวม พร้อมระบุ `frameWidth`, `frameHeight`, `frames`, `fps`, `anchorX`, `anchorY`, `scale`, `padding`

## คุณภาพและการใช้งาน
- transparent background (PNG/WebP)
- ตัวละครเต็มตัว ไม่ crop ส่วนสำคัญ
- consistent view angle, light direction, body scale และ shadow convention
- animation loops ต้อง seamless; transition state ต้องไม่กระตุก
- รักษา source resolution; ห้าม upscale ภาพเล็กแล้วอ้างว่าเป็น hi-res
- ต้องทำ avatar fallback สำหรับ loading/missing animation โดยใช้ภาพ idle ที่มีอยู่ ไม่ใช้ emoji หลัง integrate

## Integration architecture
ใช้ `MascotRegistry` mapping `mascotId` → manifest และ asset URLs; player model เก็บ `mascotId` ไม่เก็บ direct image path; render layer ขอ sprite ตาม state; controller network ส่งเฉพาะ id ไม่ส่ง binary asset; preload เฉพาะ asset ที่จำเป็นและ cache

## Acceptance ต่อมาสคอต
- เห็นถูกต้องใน lobby, gameplay, leaderboard, results
- idle/run/jump/hit/victory/defeat ใช้ถูก state (หรือ documented fallback)
- ไม่ stretch, flicker, disappear, wrong frame หรือ anchor drift
- 5 ตัวดูได้ชัดที่ 720p และ 1080p; ย่อแล้ว silhouette แตกต่างพอจำได้
- switching mascot ไม่เปลี่ยน score/player identity
