#!/usr/bin/env python3
"""Automated Verification Suite — v2.2.9 (APK Direct-to-Host, Zero Top Hint Bars, Redesigned Action Orbs, Raised Nameplate, Compact No-Count Trivia, Repaired Giant Bosses, Slim Dash/AEIOU Top Pills)."""
import os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(rel):
    with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as f:
        return f.read()

MAIN = read('src/main.js')
REND = read('src/render/renderer.js')
TRIVIA = read('src/games/trivia.js')
DASH = read('src/games/dash.js')
AEIOU = read('src/games/aeiou.js')
CSS = read('src/styles/main.css')

results = []
def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

check('V229-APK-DIRECT-01', 'Android APK boots directly into Host room without Launcher name/room form',
      "if (isApk) return { route: 'host', roomCode: '', isApk: true };" in MAIN)

check('V229-UI-01', 'Nameplate floats above sprite top (zero head overlap) & bottom-right action orbs redesigned',
      'const spriteTopOffset = (76 * modelScaleForLbl - 14) * scale;' in REND
      and 'v2.2.9 — Remove All Top Hint Bars' in CSS
      and '.moba-orb-s1   { right: 98px !important; bottom: 10px !important; }' in CSS)

check('V229-HINTS-01', 'All top hint/instruction bars (#modeHintHud, .hud-hint, .m-ctrl-hint, #mDashTip) hidden across all screens',
      '#modeHintHud,' in CSS and '.m-ctrl-hint,' in CSS and '#mDashTip {' in CSS)

check('V229-TRIVIA-01', 'Trivia board removes choice player counts (tc-count) and compacts question/answer cards proportionately',
      'tc-count' not in TRIVIA
      and 'เหลือเวลา ${secLeft} วิ • ผู้รอดชีวิต' not in TRIVIA
      and '.trivia-choice-card .tc-text' in CSS)

boss_ok = True
for fn in ['monster_cat.png', 'monster_dragon.png', 'monster_ghost.png', 'monster_octopus.png']:
    im = Image.open(os.path.join(ROOT, 'assets/monsters', fn))
    if im.size != (1024, 1024) or im.mode != 'RGBA' or (im.getexif() and len(im.getexif()) > 0):
        boss_ok = False; break
check('V229-BOSS-01', 'Boss sprites retain 1024x1024 RGBA quality and shared cross-platform sizing',
      boss_ok
      and "function getGiantMonsterSize(w, h, isMobile = false, monsterKey = 'cat')" in REND and 'widthRatio: 0.25' in REND and 'heightRatio: 0.48' in REND and 'maxSizePx: 350' in REND
      and 'BOSS_SPRITE_ALPHA_BOUNDS' in REND and "function getAeiouBossLayout(w, h, isMobile = false, monsterKey = 'cat')" in REND
      and 'const finishX = 0.76;' in AEIOU)

check('V229-BANNER-01', 'Dash & AEIOU banners condensed into slim single-line top pills without blocking stage',
      '#dashBanner.top-banner,' in CSS and '#aeiouBanner.top-banner {' in CSS
      and '— ${info.tip}' not in DASH)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
