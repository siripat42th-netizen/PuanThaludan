# 06 — Art Direction & Asset Production Pipeline

## Art direction
- โทน bright, playful, high polish, tropical fantasy adventure
- รูปทรงอ่านง่าย มีขอบ/แสง/เงาที่สอดคล้อง ไม่รกจนบังตัวละคร
- UI ใช้ภาษาไทยเป็นหลัก ตัวหนังสืออ่านชัดบนจอใหญ่และมือถือ
- scene depth: foreground gameplay plane, midground platform/obstacles, background biomes, distant atmosphere
- gameplay contrast ต้องชัด: safe path, hazards, collectibles, goal, player silhouettes

## Reference assets ที่แนบ
ดู `Assets/Backgrounds/` และ `Assets/ReferenceBoards/`. ภาพ board ทั้งหมดเป็น reference/concept sheet ไม่ใช่ game-ready separated asset. มีฉากสะพานไม้เดี่ยว 1 ภาพที่ใช้ทำ prototype ได้ แต่ต้องตรวจ crop/composition และทำ responsive parallax ก่อน release

## ฉากที่ต้องผลิตเป็นชิ้นจริง
1. Main title/lobby backdrop
2. Social stage/host podium
3. Dash 1: wooden bridge/river gorge
4. Dash 2: storm/windy cliff with readable wind lanes and shelters
5. Dash 3: ice plain/cavern with slip cues
6. Dash 4: rolling boulder/bomb field
7. Dance arena
8. Aeiou field + four monster variants (retain four original gameplay identities unless separately approved)
9. results/podium background
10. pause/settings/modal surfaces

## Environmental object set
Platforms (small/medium/long), breakable boards, moving platforms if required, rocks, logs, crates, barrels, wind shelters, ice spikes, rolling boulders, bomb warning circles, flags/checkpoints, finish gate, coins/stars/rewards, foreground foliage/rocks

## Monster set
Keep the existing four monster gameplay concepts in Aeiou until the owner approves redesign: cat, octopus, dragon, Thai ghost. Dash reference boards also show purple monster, crab, bat, ghost, golem and other props; these are optional visual assets, not automatic replacement for the existing mechanics

## Export specs
- background: 16:9 master at least 1920x1080; provide safe area composition
- sprites: transparent PNG/WebP, multiple density export when beneficial; no matte halo
- UI icons: vector SVG where possible or transparent raster at 2x/3x
- sprite sheets: uniform frame cells, documented pivots and transparent padding
- separate layers where parallax/motion required; do not bake critical hazard into background
- audio: OGG/MP3 as browser-compatible pair where required; normalize loudness, avoid clipping
- filenames: lowercase kebab-case ASCII, versioned manifest

## Asset delivery QA
Check alpha channel, edge halos, dimensions, aspect ratio, safe areas, compression artifacts, naming, licensing, load time and in-game readability. Each asset must have preview and manifest. Do not use AI-generated text embedded in art for UI labels; render actual text in DOM/Canvas
