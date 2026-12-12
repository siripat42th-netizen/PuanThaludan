# 08 — QA Test Plan

## Test environments
- Desktop Chrome + Edge latest supported at test date
- Android Chrome on at least two viewport/device tiers
- iOS Safari on one actual iPhone/iPad if iOS support is claimed
- Desktop display 1366x768, 1920x1080; mobile viewport 360x800, 390x844, 430x932
- network: stable Wi-Fi, high latency, packet loss simulation where possible, offline/CDN failure

## Test suites
### A. Startup/lobby
- clean open; QR loads; room code copy success/failure messaging
- player join, duplicate join, late join, leave, reconnect, page refresh
- invalid/expired room; CDN blocked; peer signaling unavailable
- no player / one player / host-only local player / mobile + host mixed

### B. Host input
- keyboard movement/action for each game; focus guard in input/modal
- simultaneous host keyboard + remote player actions
- host pause/resume/skip/restart/end party
- tab/window blur and regain focus; key release on blur to avoid stuck movement

### C. Mascots/assets
- all five chosen; duplicate mascot allowed; roster and score identity persist
- animation states/manifest fallback; failed load; alpha halos; responsive scaling
- results and leaderboard use correct mascot

### D. Gameplay
- Dance: correct/incorrect key, timeout, duplicate input, late input, every configured round count
- Aeiou: green/warn/red timing, release/hold, elimination, monster variant, timer finish
- Dash: run tap, steering, falling/stun, obstacle collision, finish order, timeout, each stage separately and full 4-stage queue
- play sessions with 1, 2, 5, 10, 20 participants; record actual stable limit and FPS

### E. Party automation
- start once; complete default playlist without extra start clicks
- auto countdown, game intro, results, intermission, next game; final scoreboard
- pause during every state and resume without duplicated timers
- skip/restart/end flows, double-click Start, network loss mid transition
- playlist customize reorder/disable minigame and recover invalid config

### F. Score/results
- scoring per minigame and aggregate totals; ties; disconnection; player eliminated; timeout
- no duplicate score on repeated event; debug bots excluded from production results
- leaderboard sorted deterministically and podium correct

### G. Visual/performance
- 720p/1080p; high-DPI; portrait/landscape mobile; resize; reduced motion
- frame pacing, memory, asset load; long session 30–60 minutes; repeated party restart 10 times
- audio on/off, browser autoplay restrictions, device volume muted

## Severity
- S0 Blocker: cannot start/play, data corruption, broken safety/control, app crash
- S1 Critical: core game/host/player/network/score flow fails or major visual obstruction
- S2 Major: partial feature or reproducible UX/performance issue with workaround
- S3 Minor: cosmetic or low-impact issue

## Evidence required
Every test row must include build hash/version, browser/device, steps, expected, actual, result (PASS/FAIL/BLOCKED/NOT RUN), evidence screenshot/video/log, bug ID, retest status.

## No false pass
Node syntax check is not runtime QA. Screenshot of a static screen is not proof of gameplay. One browser test is not proof of cross-platform support. Simulated bots are not proof of concurrent real clients.
