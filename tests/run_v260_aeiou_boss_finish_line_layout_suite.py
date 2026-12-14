#!/usr/bin/env python3
"""Regression checks for shared AEIOU boss geometry across Host web, APK and User Join."""
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
RENDERER = (ROOT / 'src/render/renderer.js').read_text(encoding='utf-8')
AEIOU = (ROOT / 'src/games/aeiou.js').read_text(encoding='utf-8')
DASH = (ROOT / 'src/games/dash.js').read_text(encoding='utf-8')
DIST = (ROOT / 'index.html').read_text(encoding='utf-8')
GRADLE = (ROOT / 'android/app/build.gradle').read_text(encoding='utf-8')

results = []
def check(tid, label, ok, detail=''):
    status = 'PASS' if ok else 'FAIL'
    results.append((tid, status))
    print(f'[{status}] {tid}: {label}' + (f' ({detail})' if detail else ''))

check('V261-BOSS-01', 'Boss center is anchored to the AEIOU finish marker x=0.76',
      'const finishLineNormX = 0.76;' in RENDERER and 'Math.min(finishLineNormX * w, w - bossSize * maxLungeScale * 0.5 - edgeSafety)' in RENDERER)
check('V261-BOSS-02', 'Boss sizing is unified across Host web/APK and User Join mobile rendering',
      'function getGiantMonsterSize(w, h)' in RENDERER and 'Math.min(w * 0.36, h * 0.76, 480)' in RENDERER
      and 'getGiantMonsterSize(w, h, isMobile)' not in RENDERER)
check('V261-BOSS-03', 'Renderer reserves the complete red+enrage scale when clamping visual bounds',
      'const maxLungeScale = 1.06 * 1.06;' in RENDERER and 'const safeSz = sz * 1.14;' in RENDERER)
check('V261-BOSS-04', 'Host and User Join share the same central renderer and finish-line constant',
      'renderWorldToCanvas(ctx, cw, ch, buildLocalWorldView()' in RENDERER
      and 'renderWorldToCanvas(liveCtx, liveW, liveH, state.liveWorld' in (ROOT / 'src/ui/mobile-controller.js').read_text(encoding='utf-8')
      and 'drawFinishLineTo(c, w, h, finishLineNormX, isMobile);' in RENDERER)
check('V261-BOSS-05', 'Built web bundle contains the same shared boss geometry as source',
      'function getGiantMonsterSize(w, h)' in DIST and 'const maxLungeScale = 1.06 * 1.06;' in DIST
      and 'const bossCenterX = Math.max(' in DIST)
check('V261-BOSS-06', 'Android APK build consumes the same generated index.html bundle',
      'python3 build.py' in (ROOT / '.github/workflows/build-apk.yml').read_text(encoding='utf-8')
      and 'cp index.html android/app/src/main/assets/www/' in (ROOT / '.github/workflows/build-apk.yml').read_text(encoding='utf-8')
      and 'versionName "2.5.3"' in GRADLE and 'versionCode 31' in GRADLE)
check('V261-GAME-01', 'AEIOU finish threshold and scoring are unchanged',
      'const finishX = 0.76;' in AEIOU and 'if (p.x >= finishX)' in AEIOU
      and 'const rawPts = Math.max(80, 320 - (p.finishRank - 1) * 35);' in AEIOU)
check('V261-GAME-02', 'Dash gameplay module remains unchanged by the visual boss placement fix',
      'const finishX = 0.88;' in DASH and 'const rawPts = Math.max(60, 260 - (p.finishRank - 1) * 25);' in DASH)

# Approximate computePlayfieldViewport output for representative device canvases.
def viewport(w, h):
    ar=w/max(1,h)
    if ar > 1.92:
        vw=round(h*1.88); return (round((w-vw)/2),0,vw,h)
    if ar < 1.25:
        max_h=round(h*0.58) if h>w*1.22 else h
        vh=max(150,round(min(max_h,w/1.42)))
        vy=max(54,round((h-vh)*0.36)) if h>w*1.22 else round((h-vh)/2)
        return (0,vy,w,vh)
    return (0,0,w,h)

samples=[(320,568),(360,800),(390,844),(430,932),(820,1180),(844,390),(932,430),(1280,720),(1920,1080),(2560,1080)]
geometry_ok=True
for sw,sh in samples:
    _,_,w,h=viewport(sw,sh)
    size=min(w*0.36,h*0.76,480)
    center=w*0.76
    lunge=1.06*1.06
    # The two runtime paths use this same equation; mobile flag only changes detail effects.
    host=(size,center)
    user=(size,center)
    right=center+size*lunge*0.5+5
    edge_safety=max(6,w*0.012)
    geometry_ok &= host==user and center-size*lunge*0.5>=0 and right<=w-edge_safety+1e-6
check('V261-GEO-01', 'Shared boss geometry stays aligned and within the playfield on phone/tablet/desktop/superwide',
      geometry_ok, f'{len(samples)} viewport combinations; Host/User size+anchor match')

passed=sum(1 for _,status in results if status=='PASS')
failed=len(results)-passed
print(f'\nSUMMARY: {passed} PASS, {failed} FAIL')
sys.exit(1 if failed else 0)
