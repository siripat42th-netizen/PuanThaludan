# 01 — Scope & Non-Negotiable Constraints

## เป้าหมายงาน

1. ทำให้ทุกหน้าจอมีลำดับความสำคัญที่เข้าใจได้ใน 3 วินาที
2. ลดความรกและการตกแต่งที่มากเกินไป แต่ยังดูเป็นเกมพรีเมียม
3. ทำให้ Host ใช้ได้จริงบน desktop/tablet/mobile และ Android APK
4. ทำให้ Player ใช้งานด้วยนิ้วเดียวได้ และอ่านสถานะได้ทันที
5. รักษาพฤติกรรมเดิมและ regression baseline ทั้งหมด

## เทคโนโลยีที่อนุญาต

- HTML5
- CSS3
- Vanilla JavaScript (ES6+)
- Canvas 2D API
- Web Audio API
- Browser/WebView APIs ที่โปรเจกต์ใช้อยู่แล้ว

## ห้ามเพิ่ม

- Game Engine: Phaser, PixiJS, Three.js, Babylon.js, Unity, Godot, Cocos หรือ engine อื่น
- UI framework: React, Vue, Svelte, Angular หรือ framework อื่น
- Build system/bundler ใหม่ เช่น Vite/Webpack/Rollup หากไม่จำเป็นและไม่ได้รับอนุญาต
- CDN หรือ third-party dependency ใหม่เพื่อทำ UI
- Remote image assets ที่ทำให้ UI แตกเมื่อ offline/CDN unavailable

PeerJS และ QRCode.js ที่มีอยู่ถือเป็น network/QR helper เดิม ไม่ใช่ Game Engine; ห้ามถอดหรือเปลี่ยนโดยไม่จำเป็น

## Game / logic invariants — ห้ามแก้

- 6 modes: Stage, Dance, Aeiou, Dash, Relic Rush, Fair Judgment
- 110 characters, 4 monsters, current backgrounds, obstacles, BGM และ assets
- physics, controls semantics, bot personas/difficulty, round timing defaults
- scoring normalization, 70/30 Fair Judgment scoring, tie-breaks และ roundId lock
- PartyDirector state machine / playlist behavior
- Network message schema, session token, peer identity binding, rate limit, reconnect, heartbeat, private clue unicast, STUN config
- mobile player's join/ack flow, reconnect and late-join behavior
- all gameplay event handlers and DOM IDs unless a tested compatibility layer is added

## Baseline files

- `Source/index.html` — immutable; hash must remain `353d482e079849b4cd55158c48671622ebb4a63a55db6649517826e492787fc1`
- `build.py` — preserve one-file deterministic build architecture
- `index.html` — generated output, do not hand-edit as the only source
- `tests/run_*.py` — all existing 12 suites must continue passing

## Allowed focus areas

- `src/styles/main.css`
- `src/templates/body.html`
- `src/ui/host-ui.js`
- `src/ui/mobile-controller.js`
- `src/main.js` only for verified UI routing/bootstrap correction (especially APK flag timing)
- `android/app/src/main/java/.../MainActivity.java` only if required to fix early APK mode signaling
- documentation and tests for UI/UX, APK bootstrap, and upload safety

Any changes outside these files require a clear reason in the change log. Never modify core gameplay/network/scoring modules to make screenshots pass.

## Critical safety fixes to consider

1. Fix APK mode detection before app bootstrap. Current WebView writes `PTD_ANDROID_APK` in `onPageFinished`, after `main.js` has already computed the launcher route. Ensure APK launcher works at wide landscape/tablet widths (e.g. supply `?apk=1` before JS runs or another pre-bootstrap signal).
2. Replace default `git push --force` behavior in Force UP scripts with a safe non-destructive push flow. Never silently overwrite a remote branch.
3. Make shell build failure stop the upload; do not continue with stale `index.html` after `build.py` fails.
4. Reconsider `user-scalable=no` / `maximum-scale=1.0` in viewport meta for accessibility.

These are cross-cutting QA corrections and must be tracked separately from pure visual styling. Preserve game behavior.
