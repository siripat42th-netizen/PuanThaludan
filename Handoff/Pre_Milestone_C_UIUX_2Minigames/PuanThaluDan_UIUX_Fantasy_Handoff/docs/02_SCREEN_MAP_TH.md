# 02 — Screen Map / Inventory

## Host / จอใหญ่

| ID | หน้าจอ/สถานะ | จุดประสงค์ | ส่วนประกอบหลัก |
|---|---|---|---|
| H00 | Boot & Loading | เข้าเกมอย่างมั่นใจ | Logo, asset progress, version, retry |
| H01 | Title | เริ่มประสบการณ์ | Logo, ฉากแฟนตาซี, Create Room, How to Play, Settings |
| H02 | Lobby | รอผู้เล่น | QR, Room Code, roster, Host card, network state |
| H03 | Host & Party Setup | ตั้งค่าเจ้าภาพ/Party | Host participate, nickname, avatar picker, playlist, ready timer |
| H04 | Ready Check | ตรวจความพร้อม | พร้อม/ยังไม่พร้อม, countdown, Start Now, Cancel |
| H05 | Countdown | เตรียมก่อนเริ่ม | 3–2–1, game title, ambient FX |
| H06 | Game Intro | สอนก่อนเล่น | how-to, controls, round duration, confirm/skip intro |
| H07 | Gameplay | พื้นที่เล่นหลัก | Stage Canvas, game HUD, party strip, roster drawer |
| H08 | Pause | หยุดอย่างปลอดภัย | Resume, Restart Round, Skip, Settings, End Party |
| H09 | Round Results | จบรอบ | top player, placement list, raw/normalized points, continue timer |
| H10 | Intermission | พักระหว่างเกม | next game card, roster/score preview, auto-start timer |
| H11 | Final Podium | ประกาศแชมป์ | podium 1–3, confetti, crown moment, winner sound |
| H12 | Full Results | ดูผลเต็ม | ranking, per-game breakdown, tie-break notes, export/share |
| H13 | Room Recovery | แก้ปัญหา | retry connection, room/host state, retry/return |
| H14 | Guide & Settings | ช่วยเหลือ | rules, audio, accessibility, display, controller guide |
| H15 | Diagnostics | Host ตรวจระบบ | connection state, players, FPS, event log, copy diagnostics |

## Mobile / ผู้เล่น Join

| ID | หน้าจอ/สถานะ | จุดประสงค์ | ส่วนประกอบหลัก |
|---|---|---|---|
| M00 | Invite Landing | ยืนยันห้องก่อน join | game mark, room name/code, connection progress |
| M01 | Join Profile | ตั้งตัวตน | nickname, character picker, preview, join button |
| M02 | Waiting Lobby | รอเพื่อน/พร้อม | room status, player strip, own profile, ready toggle |
| M03 | Ready Check | ยืนยันพร้อม | big ready state, countdown, cancel ready |
| M04 | Countdown | เตรียมเริ่ม | full-screen 3–2–1, haptic/sound preference |
| M05 | Game Intro | เข้าใจกติกา | two-line rule, visual control map, start signal |
| M06 | Live Controller | เล่นเกม | compact live viewport, dynamic control pad, phase/time |
| M07 | Round Result | ดูผลงานตัวเอง | score, placement, combo/distance/survival result |
| M08 | Intermission | รอเกมถัดไป | next game, total rank, waiting animation |
| M09 | Final Result | ดูผลปาร์ตี้ | own final rank, winner roster, rematch/lobby actions |
| M10 | Spectator | ดูรอบที่เริ่มแล้ว | Live View, next playable round label |
| M11 | Reconnect/Error | คืนการเชื่อมต่อ | reconnection state, retry, help, leave room |
| M12 | Mobile Settings | ปรับอุปกรณ์ | music/SFX, vibration, landscape/zoom, reduced motion |

## Global Overlays / Components

- Toast: copied, ready, muted, joined, reconnecting, action complete
- Confirm Dialog: Restart / Skip / End Party / Leave Room
- Network Banner: connecting / connected / reconnecting / disconnected / failed
- Loading Skeleton: player avatar, stage asset, leaderboard rows
- Empty State: no player, no score, no playlist available
- Error State: asset failed, unsupported browser, room closed, host unavailable
- Help Drawer: controls for current game; available on both surfaces

## Responsive behavior

- Host Desktop 16:9: Stage ~70–76% width, roster/control rail ~24–30%, persistent party control strip.
- Host small screen: collapse roster into drawer; stage remains dominant; essential controls in bottom dock.
- Mobile Portrait: compact Live View top 28–36% and controls below; touch buttons at least 48 CSS px, with primary action 72–104 CSS px.
- Mobile Landscape: optional expanded Live View; controls move to lower/side rail while preserving touch target and safe areas.
