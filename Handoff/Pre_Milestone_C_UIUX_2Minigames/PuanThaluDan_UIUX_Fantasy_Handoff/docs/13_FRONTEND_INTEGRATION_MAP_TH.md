# 13 — Frontend Integration Map

เอกสารนี้เป็นแผนที่จุดเชื่อมต่อสำหรับ AI/Developer ที่จะลงมือกับ source v0.6.0

## Host Shell

| File | Current responsibility | UI redesign instruction |
|---|---|---|
| `src/templates/body.html` | DOM skeleton สำหรับ Host, stage, modals และ mobile mount | ปรับโครงสร้างอย่างระวัง; รักษา IDs ที่มี consumer ใช้ หรือจัด mapping ก่อนเปลี่ยน |
| `src/ui/host-ui.js` | QR, host profile, party settings, playlist, leaderboard, diagnostics, split simulator | รักษา behavior/functions; แยก render helper จาก interaction handler |
| `src/styles/main.css` | layout, controls, mobile styles, modal | ย้ายค่าไป design tokens; ทำ responsive layers โดยไม่เปลี่ยน pointer/touch behavior |
| `src/render/renderer.js` | Canvas game scene rendering | อย่าเขียนใหม่เพื่อวาด DOM UI; คง scene loop และแยก overlay ที่ทำได้ |
| `src/core/host-input.js` | Host keyboard/gamepad input | UI focus guard ต้องไม่ขโมย keyboard ขณะ Host กำลังเล่น |
| `src/core/party-director.js` | party lifecycle and transition | UI subscribe/render state; ห้ามสร้าง timer/state machine ซ้ำใน component |
| `src/core/state.js` | state store | ตรวจ ownership/state shape ก่อนเพิ่ม UI-only fields |
| `src/core/diagnostics.js` | runtime diagnostics | แสดง summary ใน Host diagnostics panel ไม่ต้อง render raw events ตลอดเวลา |

## Existing Host DOM IDs to Audit Before Renaming

- `hostApp`, `roomPill`, `roomCodeText`, `hostStatusDot`
- `btnHostProfile`, `hostPillAvatar`, `hostPillName`
- `tabStage`, `tabDance`, `tabAeiou`, `tabDash`
- `btnStartParty`, `btnGuide`, `btnPartySettings`, QR/score/audio/diagnostics buttons
- `partyStrip`, `partyStatusPill`, `partySubPill`
- `btnPartyPause`, `btnPartySkip`, `btnPartyRestartRound`, `btnPartyEnd`
- `stageCanvas`, `playerCountHud`, `playerCountNum`, `modeHintHud`
- `danceBanner`, `aeiouBanner`, `dashBanner`
- `hostKbdHint`, `partyOverlay`, `host-controls`, `botToolbar`
- `simPane`, `embeddedMobileMount`
- modal IDs for QR, settings, leaderboard and diagnostics

## Current Host UI Functions to Preserve/Map

- `getJoinUrl`, `openQrModal`, `copyJoinUrl`, `closeModal`
- `requestSwitchMode`, `switchMode`, `startPartyFlow`
- `togglePartyPause`, `confirmPartyAction`, `executeConfirmedAction`
- `syncHostProfilePill`, `setHostHeroFilter`, `openPartySettingsModal`
- `renderHostHeroPicker`, `applyHostPlayerSettings`
- `renderPlaylistConfig`, `togglePlaylistItem`, `movePlaylistItem`, `savePartySettingsAndClose`
- `openLeaderboardModal`, `toggleSplitSim`, `openDiagModal`, `refreshDiagModal`

## Mobile Shell

`src/ui/mobile-controller.js` currently builds mobile UI dynamically. Key current selectors include:

- `mJoinScreen`, `mNameInput`, `mHeroFilterRow`, `mAvatarGrid`, `mHeroInfoCard`, `mJoinBtn`
- `mCtrlScreen`, `mLiveStageWrap`, `mLiveCanvas`, `mLiveStageBadge`, `mLiveToggleBtn`
- `mSpectateBanner`, `mModeStage`, `mModeDance`, `mModeAeiou`, `mModeDash`
- `mJoyBase`, `mJoyKnob`, `mJumpBtn`, `mCheerBtn`
- `mDanceTitle`, `mDanceProg`, directional `.dance-btn`
- `mAeiouStatus`, `mHoldBtn`
- `mDashTitle`, `mDashTip`, `mDashUp`, `mDashDown`, `mDashRun`
- `mNetBanner`, `mNetBannerText`, `mRetryBtn`, `mConnDot`, `mHeadScore`

## Mobile Functions / State Considerations

- connection/reconnect state transitions and `join_ack` handling
- `sendToHost` sequence/session/roundId metadata
- `setMobileNetState`
- avatar list rendering and preview
- join flow, current round, spectator, finished, mode changes
- live canvas frame updates and resize handler
- pointer lifecycle for joystick, dance buttons, hold button, dash tap/steer

## Integration Rules

1. Keep input messages and network payload structure unchanged unless a separate protocol change is approved.
2. UI must call existing actions; do not add duplicate `setInterval` or `requestAnimationFrame` loops.
3. If renaming IDs, update every querySelector/getElementById/CSS selector and add regression tests.
4. Use DOM text APIs or sanitized text for names; don't inject raw player text as HTML.
5. Ensure the UI does not block pointer events for Canvas or control pads.
6. UI-only transient state should not mutate authoritative game state.
7. Add automated tests for empty/connected/reconnecting/failed states and manual device tests for real touch behavior.
