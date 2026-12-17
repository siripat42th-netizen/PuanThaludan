#!/usr/bin/env python3
"""Acceptance checks for the 8 upgraded AEIOU boss sprites and boss-scale renderer pass."""
from pathlib import Path
import re
import sys
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSET_DIR = ROOT / 'assets' / 'monsters'
BOSSES = ['cat', 'octopus', 'dragon', 'ghost', 'owl', 'robot', 'witch', 'cyclops']
FILES = {name: ASSET_DIR / f'monster_{name}.png' for name in BOSSES}
CONSTANTS = (ROOT / 'src/core/constants.js').read_text(encoding='utf-8')
LOADER = (ROOT / 'src/assets/asset-loader.js').read_text(encoding='utf-8')
RENDERER = (ROOT / 'src/render/renderer.js').read_text(encoding='utf-8')
DIST = (ROOT / 'index.html').read_text(encoding='utf-8')
results = []

def check(tid, label, ok, detail=''):
    status = 'PASS' if ok else 'FAIL'
    results.append((tid, status))
    print(f'[{status}] {tid}: {label}' + (f' ({detail})' if detail else ''))

all_exist = all(p.is_file() for p in FILES.values())
check('BOSS-ART-01', 'All eight boss image assets exist', all_exist)

valid_images = True
transparent_corners = True
full_subjects = True
for name, path in FILES.items():
    if not path.is_file():
        valid_images = transparent_corners = full_subjects = False
        continue
    try:
        with Image.open(path) as im:
            valid_images &= (im.size == (1024, 1024) and im.mode == 'RGBA' and not im.getexif())
            a = im.getchannel('A')
            px = a.load()
            transparent_corners &= all(px[x, y] <= 2 for x, y in [(0,0), (1023,0), (0,1023), (1023,1023)])
            bbox = a.getbbox()
            full_subjects &= bool(bbox and bbox[0] >= 8 and bbox[1] >= 8 and bbox[2] <= 1016 and bbox[3] <= 1016)
            full_subjects &= (sum(1 for v in a.get_flattened_data() if v > 8) / (1024 * 1024)) > 0.30
    except Exception:
        valid_images = transparent_corners = full_subjects = False

check('BOSS-ART-02', 'All assets are 1024×1024 RGBA PNGs without EXIF metadata', valid_images)
check('BOSS-ART-03', 'All four image corners remain fully transparent', transparent_corners)
check('BOSS-ART-04', 'Every boss silhouette is complete and fills a healthy portion of its canvas', full_subjects)
check('BOSS-ART-05', 'Monster registry still maps all eight IDs to their existing sprite paths',
      all(f"sprite: 'assets/monsters/monster_{name}.png'" in CONSTANTS for name in BOSSES))
check('BOSS-ART-06', 'Asset loader still preloads all boss sprites through the monster registry',
      "Object.values(MONSTERS).forEach(m => {" in LOADER and "this.loadImage('monster_' + m.id, m.sprite)" in LOADER)
check('BOSS-ART-07', 'Boss renderer uses one shared responsive size formula on Host and User Join',
      "function getGiantMonsterSize(w, h, isMobile = false, monsterKey = 'cat')" in RENDERER and 'widthRatio: 0.25' in RENDERER and 'heightRatio: 0.48' in RENDERER and 'maxSizePx: 350' in RENDERER
      and "function getAeiouBossLayout(w, h, isMobile = false, monsterKey = 'cat')" in RENDERER and 'BOSS_SPRITE_ALPHA_BOUNDS' in RENDERER)
check('BOSS-ART-08', 'Lunge-safe bounds reserve the complete attack and enrage scale',
      'const safeVisualExtent = sz * getBossSpriteHalfExtentRatio(m.id) * AEIOU_BOSS_LAYOUT.maxLungeScale;' in RENDERER and 'getBossSpriteHalfExtentRatio(monsterKey)' in RENDERER
      and 'maxLungeScale: 1.06 * 1.06' in RENDERER and 'getAeiouBossMotionAllowance(isMobile)' in RENDERER)
check('BOSS-ART-09', 'Grounded aura ring and boss identity glow are rendered',
      'const groundY = sz * 0.405' in RENDERER and 'bossAuraRgb' in RENDERER
      and 'createRadialGradient(0, groundY' in RENDERER)
check('BOSS-ART-10', 'Boss title label remains readable at compact responsive scale',
      'const bossLabelFontPx = Math.max(6, Math.min(isMobile ? 11 : 17, sz * 0.12));' in RENDERER
      and 'c.font = `800 ${bossLabelFontPx}px Kanit, sans-serif`;' in RENDERER
      and 'c.shadowBlur = isMobile ? 5 : 9' in RENDERER)
check('BOSS-ART-11', 'Generated distribution contains the latest boss sizing and bounds logic',
      'widthRatio: 0.25' in DIST and 'heightRatio: 0.48' in DIST and 'maxSizePx: 350' in DIST and 'BOSS_SPRITE_ALPHA_BOUNDS' in DIST)
check('BOSS-ART-12', 'Low FX and Reduced Motion support remain present in boss VFX path',
      "const rm = Boolean(typeof HOST !== 'undefined' && HOST.reducedMotion)" in RENDERER
      and 'if (!HOST.reducedMotion)' in RENDERER)

passed = sum(1 for _, status in results if status == 'PASS')
failed = len(results) - passed
print(f'\nSUMMARY: {passed} PASS, {failed} FAIL')
sys.exit(1 if failed else 0)
