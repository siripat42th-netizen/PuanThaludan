# 12 — แผนพัฒนา 5 เดือน (20 สัปดาห์)

## ภาพรวม Milestone
| เดือน | เป้าหมาย | Deliverable หลัก | Gate ก่อนขึ้นเดือนถัดไป |
|---|---|---|---|
| 1 | ตรวจฐานงาน/วางสถาปัตยกรรม/แก้เสี่ยงพื้นฐาน | technical audit, modular architecture plan, stable baseline build, test harness | core source preserved; no S0; source build reproducible |
| 2 | Art pipeline + integrate mascots/scenes | five mascot pipeline, separated scene/monster/prop assets, asset manifest | all 5 approved mascot previews integrated; assets pass visual QA |
| 3 | Host local play + Party automation | keyboard host player, PartyDirector, playlist, score normalization | one-button party completes all game types automatically |
| 4 | Networking/UX/gameplay polish & balance | reconnect lifecycle, mobile responsive UI, polished scenes/animations, balancing | 10-device test target, no S0/S1; 4 dash stages balanced |
| 5 | Full QA, performance, release packaging | regression/load/soak reports, release candidate, source+build ZIP | all P0 acceptance criteria pass; evidence complete |

## Month 1 — Foundation & Technical Control
### Week 1: baseline inventory and product confirmation
- Hash/backup original `index.html` and source ZIP; create Git history and branch strategy
- inventory every function/state/DOM id/asset/dependency/game mode
- reproduce current flows on desktop browser; note actual behavior separately from code inspection
- create defect/risk register; verify QR/join/player actions and scoreboard
**Output:** baseline report, source map, risk list, browser evidence.

### Week 2: architecture spike and technical decisions
- implement GameAdapter interface around existing games without changing scoring/physics yet
- create room/player model with unique IDs and state validation
- decide PeerJS dependency strategy, QR fallback, HTTPS deployment and dependency pinning
- establish one authoritative game loop and cleanup lifecycle
**Output:** architecture decision record, refactor branch, smoke tests.

### Week 3: modular extraction
- separate party state, player model, scoring, input adapters, renderer, network adapter, game adapters
- retain a build output compatible with current deploy flow
- add idempotent start/stop/reset and safe timer/RAF cleanup
**Output:** modular source + single deployable build; smoke tests.

### Week 4: quality gate and baseline stabilization
- tests for current three minigames and dash 4 stages
- fix only reproduced defects; create regression cases
- verify error messages, clipboard behavior, missing CDN fallbacks
**Gate:** clean build; current game still plays; no regression in any existing mode.

## Month 2 — Art Direction, Asset Production & Mascot System
### Week 5: art spec and asset pipeline
- lock scene list, camera/lighting/palette, asset scale and naming
- inspect reference boards; separate true runtime assets from concept images
- create asset manifest/build validation
**Output:** approved visual style spec, runtime asset checklist.

### Week 6: environment production
- create full-resolution layered backgrounds for title, lobby, social stage, Dash 1–4, Dance, Aeiou, results
- create platforms, hazards, props and visual effects as independent assets
- create fallback/loading/error art for missing resource states
**Output:** complete level art pack for prototype; no collage used as background.

### Week 7: monster and VFX integration
- retain four existing Aeiou monster roles; produce sprite/animation assets and hazard states
- integrate Dash obstacle/collectibles/finish gate and foreground layers
- verify contrast and hazard readability
**Output:** monster/prop pack + scene integration build.

### Week 8: five mascot integration
- import the five owner-provided mascots into individual manifests
- build registry, animation state mapping, preload/cache and fallback
- use in lobby, play, scoreboard, podium; remove old emoji roster from production
**Output:** mascot-integrated build and character visual QA sheet.

## Month 3 — Host Play & One-Button Party Automation
### Week 9: host local player
- add host player profile and mascot selection
- keyboard controls per minigame; focus safety; blur key-release safety
- unify host and remote players under same scoring/player model
**Output:** host can play every supported mode locally.

### Week 10: PartyDirector state machine
- create state definitions, transitions, countdowns, timer guards and cancellation
- add lobby ready check + min-player/auto-start policy
- handle pause/resume/recovering/abort states
**Output:** state-machine tests and playable auto-flow shell.

### Week 11: playlist and game adapters
- map Dance, Aeiou, Dash to GameAdapter contract
- implement default playlist and configurable ordering/enable toggles
- automatic intermission and next-game startup
**Output:** one-button party plays all games end-to-end.

### Week 12: score normalization and results
- define per-game scoring scale and tie rules
- lock/finalize results at transitions; prevent duplicate score events
- add per-round summaries, final podium, rematch/new party
**Gate:** deterministic score tests and uninterrupted complete party.

## Month 4 — Networking, UX, Gameplay and Visual Polish
### Week 13: network lifecycle
- test real joins/disconnect/reconnect/late join/room close and stale sessions
- add rate limiting, message schema validation and phase/round IDs
- add useful network diagnostics and retry/room code fallback
**Output:** network QA report and recovery paths.

### Week 14: host/mobile UX polish
- refine host layout, controller touch targets, orientation, safe areas and mobile performance
- add clear loading, waiting, disconnected, reconnecting and result states
- improve keyboard focus, accessibility, sound settings
**Output:** responsive QA evidence across target viewports.

### Week 15: gameplay balance and feedback
- tune difficulty/time/obstacle spawn cadence based on playtests
- ensure no unavoidable obstacles or unfair spawn advantage
- ensure each minigame yields comparable score opportunities
**Output:** balance sheet and gameplay review results.

### Week 16: visual performance/polish
- sprite animation, transition effects, shadows/particles with bounded pools
- optimize asset loading/compression without visible quality loss
- add reduced motion and fallback rendering
**Gate:** 10 real clients tested, sustained target FPS, no S0/S1.

## Month 5 — Full QA, Release Candidate and Handover
### Week 17: full functional regression
- run full matrix including all game modes, 4 Dash stages, 5 mascots, all party transitions
- test keyboard/mobile input, pause, skip, restart, end party, repeated sessions
**Output:** signed-off functional report.

### Week 18: compatibility, load and soak test
- browser/device matrix; 1/2/5/10 real clients; attempt 20 only if infra allows
- run long session 30–60 minutes and repeated restart sessions
- inspect memory/timer/network/log errors
**Output:** tested-device capacity statement; soak report.

### Week 19: release candidate and defect closure
- fix S0/S1 and agreed S2; run regression after every fix
- finalize dependency/licensing list and deployment/rollback docs
- verify output package on clean machine/profile
**Output:** RC build and complete evidence bundle.

### Week 20: release handoff
- owner acceptance walkthrough; release ZIP with source/build/assets/docs
- archive test logs, hashes, known issues and version notes
- write post-release backlog
**Gate:** P0 acceptance criteria pass; no false test claims; owner approves.

## Change control
Any feature addition that risks the 5-month core delivery must be ranked P0/P1/P2 and re-estimated. Do not sacrifice core automation, five approved mascots, host playability, the three minigame types, four Dash stages, or QA to fit scope.
