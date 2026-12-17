#!/usr/bin/env python3
"""Static wiring checks for the AEIOU post-finish boss placement fix."""
from pathlib import Path
import re
import sys
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
RENDERER=(ROOT/'src/render/renderer.js').read_text(encoding='utf-8')
MOBILE=(ROOT/'src/ui/mobile-controller.js').read_text(encoding='utf-8')
CONST=(ROOT/'src/core/constants.js').read_text(encoding='utf-8')
GRADLE=(ROOT/'android/app/build.gradle').read_text(encoding='utf-8')
WORKFLOW=(ROOT/'.github/workflows/build-apk.yml').read_text(encoding='utf-8')
QA=(ROOT/'QA/run_boss_visual_envelope_acceptance.py').read_text(encoding='utf-8')
results=[]
def check(tid,label,ok,detail=''):
    status='PASS' if ok else 'FAIL'; results.append((tid,status))
    print(f'[{status}] {tid}: {label}' + (f' ({detail})' if detail else ''))

check('V270-01','Layout places the complete boss envelope to the RIGHT of the finish marker',
      'const centerX = finishEdge + clearGap + motion + spriteHalfExtent;' in RENDERER and 'finishLineX: 0.76' in RENDERER and 'BOSS_SPRITE_ALPHA_BOUNDS' in RENDERER)
check('V270-02','Responsive boss sizing uses remaining post-finish space and both motion margins',
      'const postFinishSpace = w - finishEdge - clearGap - (motion * 2) - minEdge;' in RENDERER and 'postFinishSpace / visibleWidthScale' in RENDERER and 'getBossSpriteHalfExtentRatio(monsterKey)' in RENDERER)
check('V270-03','Measured sprite alpha bounds and peak lunge determine the safety envelope; aura does not shrink the boss',
      'actual alpha silhouette edge (including tail/protrusions)' in RENDERER and 'maxLungeScale: 1.06 * 1.06' in RENDERER and 'maxSizePx: 350' in RENDERER and 'finishGapWidthRatio: 0.015' in RENDERER)
check('V270-04','Finish-line thickness is included when calculating post-line clearance',
      'finishLineHalfWidthMobile: 5' in RENDERER and 'finishLineHalfWidthDesktop: 8' in RENDERER and 'const finishEdge =' in RENDERER)
check('V270-05','Warning shake, camera shake and rasterization are reserved in layout',
      'function getAeiouBossMotionAllowance(isMobile)' in RENDERER and '(isMobile ? 3 : 5) + (isMobile ? 2.2 : 4) + 2' in RENDERER)
check('V270-06','Safe clamp keeps the rendered boss inside the right viewport edge',
      'const safeVisualExtent = sz * getBossSpriteHalfExtentRatio(m.id) * AEIOU_BOSS_LAYOUT.maxLungeScale;' in RENDERER and 'Math.min(mx, w - safeVisualExtent - AEIOU_BOSS_LAYOUT.minViewportEdgePx)' in RENDERER)
check('V270-07','Host Web, Android WebView and User Join share the production world renderer',
      'function renderWorldToCanvas(c, w, h, world, opts = {})' in RENDERER and 'renderWorldToCanvas(liveCtx, liveW, liveH, state.liveWorld' in MOBILE)
check('V270-08','Android release metadata and GitHub APK artifact names match v2.5.9 / code 37',
      'versionName "2.5.9"' in GRADLE and 'versionCode 37' in GRADLE and 'PuanThaluDan_v2.5.9_QA-debug.apk' in WORKFLOW)
check('V270-09','Gameplay finish threshold and points logic remain unchanged',
      "const finishX = 0.76;" in (ROOT/'src/games/aeiou.js').read_text(encoding='utf-8') and 'if (p.x >= finishX)' in (ROOT/'src/games/aeiou.js').read_text(encoding='utf-8'))
check('V270-10','Visual acceptance scans exact rendered sprite alpha (including tail) and full boss envelope',
      'window.__qaCaptureBossSprite=true' in QA and 'window.__qaSpriteAlphaBounds=alphaBounds(__spriteOnlyCanvas)' in QA and 'window.__qaVisualAlphaBounds=alphaBounds(__bossMeasureCanvas)' in QA)
check('V270-11','Visual acceptance verifies left-of-body clearance and right viewport margin for all 8 bosses and phases',
      "BOSSES = ['cat', 'octopus', 'dragon', 'ghost', 'owl', 'robot', 'witch', 'cyclops']" in QA and "'green'" in QA and "'warn'" in QA and "'red'" in QA and 'spriteGap>=requiredGap-1&&spriteRightMargin>=rightRequired-1' in QA)
check('V270-12','Release branding uses the post-finish boss placement build identifier',
      "APP_VERSION = '2.5.9-boss-alpha-measured-post-finish'" in CONST)

check('V271-13','Per-monster alpha bounds for all 8 source PNGs are encoded',
      all(token in RENDERER for token in ['cat: Object.freeze({ width: 1024, left: 30, right: 1006 })', 'cyclops: Object.freeze({ width: 1024, left: 96, right: 929 })', 'dragon: Object.freeze({ width: 1024, left: 70, right: 951 })', 'ghost: Object.freeze({ width: 1024, left: 144, right: 876 })', 'octopus: Object.freeze({ width: 1024, left: 68, right: 956 })', 'owl: Object.freeze({ width: 1024, left: 69, right: 954 })', 'robot: Object.freeze({ width: 1024, left: 105, right: 918 })', 'witch: Object.freeze({ width: 1024, left: 141, right: 882 })']))
check('V271-14','Layout receives selected boss identity and uses per-sprite bounds',
      "getAeiouBossLayout(w, h, isMobile, a.monsterKey || 'cat')" in RENDERER and 'getGiantMonsterSize(w, h, isMobile, monsterKey)' in RENDERER)
expected_alpha = {
    'cat': (30, 34, 1006, 987), 'cyclops': (96, 70, 929, 954),
    'dragon': (70, 81, 951, 944), 'ghost': (144, 62, 876, 952),
    'octopus': (68, 81, 956, 941), 'owl': (69, 163, 954, 861),
    'robot': (105, 69, 918, 954), 'witch': (141, 71, 882, 951),
}
actual_alpha = {}
for boss, expected_bbox in expected_alpha.items():
    with Image.open(ROOT / 'assets' / 'monsters' / f'monster_{boss}.png').convert('RGBA') as im:
        actual_alpha[boss] = im.getchannel('A').getbbox()
        if im.size != (1024, 1024):
            actual_alpha[boss] = None
        if actual_alpha[boss] != expected_bbox:
            actual_alpha[boss] = None
check('V271-15','Encoded alpha bounds match all 8 actual source PNG alpha masks',
      all(actual_alpha[b] is not None for b in expected_alpha))

passed=sum(1 for _,s in results if s=='PASS'); failed=len(results)-passed
print(f'\nSUMMARY: {passed} PASS, {failed} FAIL')
sys.exit(1 if failed else 0)
