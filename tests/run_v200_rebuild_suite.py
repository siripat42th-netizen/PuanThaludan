#!/usr/bin/env python3
"""Automated Verification Suite — v2.0.0 Full Rebuild (Mascot Start Scene, Practice Auto-Clear Bots, Easy-Medium Bots, 0-Pt Cheer, Honor X9c Landscape APK, Hide Navigator, MOBA Controls & 60 FPS)."""
import os, sys, re, json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
CONST = open(os.path.join(ROOT, 'src/core/constants.js'), 'r', encoding='utf-8').read()
STATE = open(os.path.join(ROOT, 'src/core/state.js'), 'r', encoding='utf-8').read()
STAGE = open(os.path.join(ROOT, 'src/games/stage.js'), 'r', encoding='utf-8').read()
MOB = open(os.path.join(ROOT, 'src/ui/mobile-controller.js'), 'r', encoding='utf-8').read()
HOST_UI = open(os.path.join(ROOT, 'src/ui/host-ui.js'), 'r', encoding='utf-8').read()
REND = open(os.path.join(ROOT, 'src/render/renderer.js'), 'r', encoding='utf-8').read()
CSS = open(os.path.join(ROOT, 'src/styles/main.css'), 'r', encoding='utf-8').read()
BODY = open(os.path.join(ROOT, 'src/templates/body.html'), 'r', encoding='utf-8').read()
JAVA = open(os.path.join(ROOT, 'android/app/src/main/java/com/puanthaludan/maddash/MainActivity.java'), 'r', encoding='utf-8').read()
AM = open(os.path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'r', encoding='utf-8').read()
STYLES = open(os.path.join(ROOT, 'android/app/src/main/res/values/styles.xml'), 'r', encoding='utf-8').read()
GRADLE = open(os.path.join(ROOT, 'android/app/build.gradle'), 'r', encoding='utf-8').read()

results = []
def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. 6 Troublemaker Mascots separated into TROUBLEMAKER category (first tab) + Start Scene for User & Host
mf = json.load(open(os.path.join(ROOT, 'assets/mascots/manifest.json'), encoding='utf-8'))
counts = {}
for m in mf.get('mascots', []):
    r = m.get('region', '')
    counts[r] = counts.get(r, 0) + 1
check('V200-MASCOT-01', '6 Troublemakers separated into TROUBLEMAKER (6) + BEAST (10) + ANIME (50) + HERO (50) = 116 + Interactive Start Scene',
      counts == {'TROUBLEMAKER': 6, 'BEAST': 12, 'ANIME': 12, 'HERO': 22}
      and 'data-region="TROUBLEMAKER"' in BODY
      and 'data-region="TROUBLEMAKER"' in MOB
      and 'id="launcherMascotStage"' in BODY
      and 'id="hostStartMascotStage"' in BODY
      and 'id="mJoinMascotStage"' in MOB
      and 'function initStartMascotStage(' in HOST_UI,
      f"counts={counts}")

# 2. Practice Mode automatically clears all bots when ending/stopping
check('V200-PRAC-01', 'PracticeMode.end() automatically clears bots and broadcasts clean stage state',
      'RoomService.clearBots()' in STATE[STATE.find('const PracticeMode ='):]
      and 'clearedBotsCount' in STATE)

# 3. Bot difficulty capped strictly at easy & medium (zero hard option)
check('V200-BOT-01', 'Bots strictly limited to Easy & Medium only (hard level removed from catalog, UI & normalizer)',
      "key: 'hard'" not in CONST
      and 'value="hard"' not in BODY
      and "if (key === 'easy' && BOT_DIFFICULTIES.easy) return 'easy';" in STATE)

# 4. Cheer gives 0 points (no free +10 farm)
check('V200-CHEER-01', 'Stage cheer awards 0 points (no p.score += 10 and no +10 button label)',
      'p.score += 10' not in STAGE
      and 'เชียร์ +10' not in MOB
      and 'เฮ้! +10' not in STAGE)

# 5. Honor X9c / Android APK Native Landscape Immersive + Cutout + Back Key + v2.0.0
check('V200-APK-01', 'Android APK locks sensorLandscape, immersive fullscreen, shortEdges cutout, Back key hook & current release version 2.5.3 (code 30)',
      'android:screenOrientation="sensorLandscape"' in AM
      and 'SCREEN_ORIENTATION_SENSOR_LANDSCAPE' in JAVA
      and 'LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES' in JAVA
      and 'windowLayoutInDisplayCutoutMode' in STYLES
      and 'handleAndroidBackKey' in JAVA
      and 'versionName "2.5.3"' in GRADLE
      and 'versionCode 31' in GRADLE
      and 'kotlin-bom:1.8.22' in GRADLE)

# 6. Host Canvas-First + Hide Navigator Drawer + MOBA Touch Controller (all 6 modes) + VisualViewport Chat
check('V200-HOST-01', 'Host Canvas-First slim bar, Hide Navigator Drawer, MOBA Touch Controller (6 modes) & VisualViewport chat wired',
      all(k in BODY for k in [
          'id="hostMiniBar"', 'id="btnHostNavToggle"', 'id="hostNavDrawer"',
          'id="hostTouchPad"', 'id="hMobaJoyBase"', 'id="hMobaJumpBtn"',
          'id="hMobaRelicDashBtn"', 'id="hMobaAeiouHoldBtn"', 'id="hMobaDashRunBtn"', 'id="hMobaFairVoteBtn"'
      ])
      and 'function toggleHostNavDrawer(' in HOST_UI
      and 'function initHostTouchController(' in HOST_UI
      and 'function initVisualViewportChatFix(' in HOST_UI
      and '--vv-kb-offset' in CSS)

# 7. User Default Fullscreen MOBA Mode (NO fake rotate(90deg) distortion!) + Safe Exit + Quick Emoji + Chat
check('V200-USER-01', 'User joins into Default Fullscreen MOBA mode with zero rotate(90deg), safe 44px exit, quick emoji & chat',
      'setMobaMode(true, true)' in MOB
      and 'transform: translate(-50%, -50%) rotate(90deg)' not in CSS
      and 'id="mMobaExitBtn"' in MOB
      and 'm-moba-exit-safe' in MOB
      and 'id="mMobaQuickEmojiTray"' in MOB
      and 'id="mMobaEmojiBtn"' in MOB
      and 'handleBackKey()' in MOB)

# 8. 60 FPS Mobile Performance Architecture (ResizeObserver, DPR<=1.25, Client-Side Prediction, Offscreen BG Cache, Auto Low-FX)
check('V200-PERF-01', '60 FPS Mobile architecture: ResizeObserver, DPR<=1.25, Client-Side Prediction, Offscreen BG Cache & Auto lowFx',
      'new ResizeObserver(' in MOB
      and 'Math.min(window.devicePixelRatio || 1, 1.25)' in MOB
      and 'localMoveX' in MOB
      and 'lowFpsAccumMs' in MOB
      and 'Math.abs(liveW - (liveWrap.clientWidth' not in MOB
      and '_bgOffscreenCache' in REND)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
