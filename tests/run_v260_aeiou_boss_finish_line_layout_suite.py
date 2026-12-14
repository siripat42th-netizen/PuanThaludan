#!/usr/bin/env python3
"""Regression checks for boss placement before the AEIOU finish line."""
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
RENDERER = (ROOT / 'src/render/renderer.js').read_text(encoding='utf-8')
AEIOU = (ROOT / 'src/games/aeiou.js').read_text(encoding='utf-8')
DASH = (ROOT / 'src/games/dash.js').read_text(encoding='utf-8')
DIST = (ROOT / 'index.html').read_text(encoding='utf-8')

results = []
def check(tid, label, ok, detail=''):
    status = 'PASS' if ok else 'FAIL'
    results.append((tid, status))
    print(f'[{status}] {tid}: {label}' + (f' ({detail})' if detail else ''))

check('V260-BOSS-01', 'Boss is no longer rendered beyond the finish line at x=0.88',
      'drawGiantMonsterTo(c, w, h, w * 0.88' not in RENDERER and 'drawGiantMonsterTo(c, w, h, bossCenterX' in RENDERER)
check('V260-BOSS-02', 'Boss sprite size is shared by the responsive layout and boss renderer',
      'function getGiantMonsterSize(w, h, isMobile)' in RENDERER
      and 'const bossSize = getGiantMonsterSize(w, h, isMobile);' in RENDERER
      and 'const sz = getGiantMonsterSize(w, h, isMobile);' in RENDERER)
check('V260-BOSS-03', 'Boss right edge is mathematically separated from the checkered finish line',
      'finishLineNormX * w - bossSize * 0.5 - bossClearance' in RENDERER
      and 'const bossClearance = Math.max(isMobile ? 8 : 12, w * 0.024);' in RENDERER)
check('V260-BOSS-04', 'Finish line remains at the original x=0.76 and is drawn before the boss',
      'const finishLineNormX = 0.76;' in RENDERER
      and RENDERER.index('drawFinishLineTo(c, w, h, finishLineNormX, isMobile);') < RENDERER.index('drawGiantMonsterTo(c, w, h, bossCenterX'))
check('V260-GAME-01', 'AEIOU finish threshold and gameplay module are unchanged',
      'const finishX = 0.76;' in AEIOU
      and 'if (p.x >= finishX)' in AEIOU
      and 'const rawPts = Math.max(80, 320 - (p.finishRank - 1) * 35);' in AEIOU)
check('V260-GAME-02', 'Dash gameplay module remains unchanged by the visual boss placement fix',
      'const finishX = 0.88;' in DASH
      and 'const rawPts = Math.max(60, 260 - (p.finishRank - 1) * 25);' in DASH)
check('V260-BUILD-01', 'Built distribution includes the new boss placement helper and spacing logic',
      'function getGiantMonsterSize(w, h, isMobile)' in DIST
      and 'const bossClearance = Math.max(isMobile ? 8 : 12, w * 0.024);' in DIST
      and 'drawGiantMonsterTo(c, w, h, bossCenterX' in DIST)

# Exercise the same placement equation across representative phones, tablets, and desktops.
geometry_ok = True
samples = [
    (360, 253, True), (390, 274, True), (430, 303, True),
    (820, 580, True), (932, 430, True), (1280, 720, False),
    (1920, 1080, False), (2560, 1080, False),
]
for w, h, mobile in samples:
    boss_size = min(w * (0.42 if mobile else 0.40), h * 0.76, 256 if mobile else 480)
    clearance = max(8 if mobile else 12, w * 0.024)
    center_x = max(boss_size * 0.5 + 8, 0.76 * w - boss_size * 0.5 - clearance)
    right_edge = center_x + boss_size * 0.5
    geometry_ok &= right_edge <= 0.76 * w - clearance + 1e-9
    geometry_ok &= center_x - boss_size * 0.5 >= 0
check('V260-GEO-01', 'Boss silhouette fits before finish line on phone/tablet/desktop/superwide viewports',
      geometry_ok, f'{len(samples)} viewport combinations')

passed = sum(1 for _, status in results if status == 'PASS')
failed = len(results) - passed
print(f'\nSUMMARY: {passed} PASS, {failed} FAIL')
sys.exit(1 if failed else 0)
