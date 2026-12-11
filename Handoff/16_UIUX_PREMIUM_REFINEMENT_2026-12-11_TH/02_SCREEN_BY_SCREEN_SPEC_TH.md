# 02 — Screen-by-Screen UX Specification

## Design language: Premium, quiet, purposeful

### Core direction

ใช้ Astral Carnival ต่อไป แต่ลดความรู้สึก “ปุ่มทุกปุ่มกำลังตะโกน” ให้เป็น premium interface ที่แสง/สี/มิติทำหน้าที่นำสายตาเพียงจุดที่จำเป็น

- พื้นหลังหลัก navy; surface 2–3 ระดับเท่านั้น
- Gold = primary action / selected / reward
- Cyan = connection / info / secondary emphasis
- Success/warning/danger ใช้ตามความหมายจริง
- ลด neon glow, gradient หลายชั้น และกรอบซ้อน
- ใช้ whitespace, alignment, grouping และ typography แทน decorative card

### Component rules

**Buttons**
- Primary: solid gold, one per main action group, high contrast
- Secondary: flat navy/neutral with subtle border
- Utility: icon + short label where space permits; icon-only requires aria-label and tooltip
- Destructive: muted red; confirmation for leave/end/clear
- Mobile: touch hit-area 48×48px minimum; do not rely on color alone for active/disabled states
- Interaction: visible hover/focus/pressed/disabled/loading states; pressed motion subtle (no dramatic scaling)

**Cards / Panels**
- Avoid panel-inside-panel nesting
- Use one border and one low-elevation shadow at most
- Use consistent 10/14/18px radius tokens
- Primary stage should remain visually dominant

**Typography**
- Kanit for concise headings and numerical highlights
- Sarabun for explanatory text, labels, help, and long Thai content
- Keep readable Thai line-height; no forced tiny captions
- Timer, room code, score use tabular numbers

## A. Host desktop

- Top tier: game identity, room status/code, host profile, one primary “เริ่มปาร์ตี้” CTA
- Secondary quick actions: QR, score, roster
- Utility drawer: settings, guide, two-screen preview, music, sound, diagnostics
- Mode selector: 6 tabs; horizontal scroll only when necessary; clear active state
- Stage: main visual surface; HUD must not obscure gameplay
- Dock: controls for selected mode only; bot setup collapsible; log compact and non-dominant
- Roster: collapsible right rail, readable names/status/scores
- Party strip: only visible while party mode is active; controls grouped by lifecycle importance

## B. Host tablet/mobile

Create a genuinely compact Host layout, not a shrink-only desktop layout:

1. Compact top row: brand/room + start/pause primary action
2. 6-mode horizontal selector
3. Game stage occupying the largest remaining region
4. Bottom action “ตั้งค่าการเล่น” opens a sheet/panel
5. Inside sheet: bot count/difficulty, selected mode controls, utilities; one section expanded at a time
6. Roster is a drawer opened from a visible count button
7. Party actions are contextual and only appear while party is running

Do not place all mode controls and all bot settings inline on a 360–430px viewport. Ensure screen can scroll where needed and no control is hidden by keyboard/safe-area.

## C. Mobile/APK launcher

Primary action must be “เข้าห้อง” with a clear room code field. Host mode is secondary and should be visually separated. Guide is tertiary. Maintain concise copy and enough spacing. On small screens the launcher card may scroll vertically; never clip the bottom CTA when keyboard is open.

The Android APK has a local appassets origin. Do not display a fake QR for that origin as a public join URL. Preserve current warning and offer:
- enter room code in the app; or
- configure the GitHub Pages base URL before generating a scannable public link.

## D. Player join screen

- One clear title and room chip
- Show honest connection status and retry/manual room switch only when relevant
- Name input, character search, category filters, selected preview, Join CTA
- The 110-character catalog must remain complete and searchable
- Avoid showing all metadata by default; keep details in selected preview
- Sticky/visible Join CTA is preferred, but must not overlap scroll content or the keyboard

## E. Player gameplay

Header priority: score + connection. Secondary actions (guide/music/haptic/leave) should be grouped in a small “เพิ่มเติม” control. Do not make a tiny icon the only way to understand network state.

Mode controls:
- Stage: joystick + jump/cheer; clear active state
- Dance: 4 direction pads with readable labels, consistent dimensions and distinct direction labels
- Aeiou: one hold button with very clear hold/release instruction
- Dash: run primary + up/down dodge secondary
- Relic Rush: joystick + dash; carry count should be readable but not oversized
- Fair Judgment: clue first, choice/reason sections next, submit/lock state clearly visible; support scroll

Portrait: reduce preview height if needed, protect controls and CTA. Landscape: live stage on left, controls on right, no clipping. All modes must remain usable with one hand where the game interaction allows.

## F. Responsive behavior

- No accidental horizontal page scroll
- Mode navigation can be horizontally scrollable intentionally; show active item clearly
- Do not hide key actions solely because viewport is narrow
- Roster and utility menus open as overlays/panels, not inline expansion that shifts the canvas unexpectedly
- Avoid layout jump when connection banners appear/disappear
- Safe-area top/bottom respected
- Keyboard open: input and CTA remain visible

## G. Motion and feedback

- Quick and subtle 120–180ms transitions for ordinary UI
- No continuous glow/pulse on controls unless it signals live gameplay state
- Respect reduced-motion setting
- Use toast/status text for completed action; do not add celebratory animation to every button

## H. GitHub Pages vs APK

The UI should be consistent but runtime-aware:
- Pages: browser/HTTPS; join link can be QR/public URL
- APK: WebView local asset origin; host may need public web base URL to create a cross-device join link
- APK routing must be selected before app bootstrap and must work at viewport widths above 680px too
- Do not change networking architecture or imply Pages itself is a realtime server
