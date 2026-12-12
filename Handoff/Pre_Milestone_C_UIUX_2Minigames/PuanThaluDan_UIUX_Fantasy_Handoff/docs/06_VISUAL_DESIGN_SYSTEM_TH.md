# 06 — Visual Design System

## Theme Name

**Astral Carnival — Royal Fantasy Play UI**

## Color Tokens

| Token | HEX | Use |
|---|---|---|
| `night-950` | `#080D20` | page/deep background |
| `night-900` | `#101A35` | panels and nav |
| `night-800` | `#19294B` | raised surfaces |
| `royal-violet` | `#6553B8` | magic/active accents |
| `starlight-cyan` | `#62D8E8` | network/info/secondary action |
| `aurora-teal` | `#2BAE9A` | connected/success accent |
| `sun-gold` | `#F1C56A` | reward/rank/primary CTA |
| `warm-ivory` | `#FFF2D5` | text on dark panels |
| `muted-lavender` | `#AAB5D1` | secondary text |
| `danger-coral` | `#E86A72` | destructive/error |
| `warning-amber` | `#E8A84B` | warning |

สี status ต้องไม่อาศัยสีอย่างเดียว ต้องมี label/icon เสมอ

## Typography

- Thai: **Kanit** สำหรับ display/headings และ **Noto Sans Thai** หรือ fallback system สำหรับ body/long text
- Latin/Numbers: **Inter** หรือ system sans-serif
- Display title ใช้ weight 700–800; body 400–500; button 600–700
- ตัวเลขเวลา/คะแนนใช้ tabular numbers ถ้ามี
- Host screen: body 16 px ขั้นต่ำสำหรับข้อความรองสำคัญ, primary labels 20–28 px ตามระยะดู
- Mobile: body 14–16 px, primary button 17–20 px
- สัญญาณอันตราย/เวลาใกล้หมดต้องมีขนาด/contrast เพิ่ม ไม่ใช่แค่กระพริบ

## Shape & Surface

- Card radius: 16–24 px; pill ใช้เฉพาะ status และ counter
- Panel border: 1 px subtle light / inner shadow เบา
- Gold outline สงวนให้ Primary CTA, Champion, selected state ที่สำคัญ
- Frosted glass ใช้กับ HUD overlay ที่ต้องเห็นฉากหลัง แต่ไม่ใช้กับทุก card
- Decorative frame แสดงเป็น SVG/CSS linework ที่ resolution independent

## Elevation

- Level 0: background scene
- Level 1: base cards
- Level 2: active/selected cards
- Level 3: overlay / modal
- Level 4: critical announcement / countdown

## Component Library

1. `GameTopBar`: brand, room code, network, settings
2. `RoomCodePanel`: QR, code, copy link
3. `PlayerCard`: portrait, nickname, ready/net state, host/bot markers
4. `StatusBadge`: icon + text + accessible label
5. `PrimaryCTA` / `SecondaryButton` / `DestructiveButton`
6. `PartyControlDock`: pause/resume/skip/restart/end
7. `GameHUD`: game/round/time/phase/player count
8. `MobileControlPad`: dynamic controls per game
9. `ScoreCard`: round/normalized/total fields
10. `PodiumCard`: rank 1/2/3
11. `Toast`: copy/ready/join/volume/confirmed
12. `ConfirmDialog`: title, consequence, safe/default action
13. `HelpDrawer`: current game controls and rules
14. `NetworkBanner`: clear network state with retry action
15. `EmptyState` / `LoadingSkeleton` / `ErrorPanel`

## Iconography

- ใช้ชุดไอคอนเส้นเดียวกัน เช่น Lucide หรือ custom SVG line set ที่ออกแบบเอง
- Stroke 1.8–2.2 px, round cap; ใช้ filled silhouette สำหรับ state ที่สำคัญ
- ห้ามใช้ emoji แทน icon หลักใน production
- ทุก icon button ต้องมี tooltip/aria-label

## Layout Grid

### Host 16:9
- 12-column grid
- main Stage 8–9 columns, control rail 3–4 columns
- outer margin 24–32 px; component gap 12–20 px
- header 64–80 px, control dock 68–88 px

### Mobile
- 4-column grid, horizontal padding 16 px
- Live View min height 150 px on common phone portrait (adjust dynamically)
- control pad height uses available viewport and safe area
- avoid fixed viewport height assumptions; use `dvh` with fallback and safe-area env vars

## Background & Texture

- reference_art ใช้เป็น scene base; UI overlay ควรมี gradient backing เพื่อ contrast
- use subtle grain/parchment only on title/information panels
- particle effects capped and pauseable under reduced motion
- avoid large repeating high-frequency textures

## Responsive breakpoints (starting point)

- `>= 1280px`: full Host dashboard with side rail
- `900–1279px`: slimmer roster rail or collapsible
- `< 900px`: host compact mode, stage-dominant
- Mobile `< 600px`: Join/Controller flow

ตัวเลขเหล่านี้เป็น starting tokens ต้อง validate จากอุปกรณ์จริงก่อน final
