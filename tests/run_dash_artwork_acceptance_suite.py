#!/usr/bin/env python3
"""Acceptance checks for the eight runtime Dash stage backgrounds and viewport rendering."""
import hashlib
import json
import os
import re
import sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def read(rel):
    with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as f:
        return f.read()

manifest = json.loads(read('assets/asset-manifest.json'))
constants = read('src/core/constants.js')
loader = read('src/assets/asset-loader.js')
renderer = read('src/render/renderer.js')
dash = read('src/games/dash.js')

stages = [
    (1, 'สะพานไม้ผุ', 'dash_stage_1_bridge.jpg'),
    (2, 'พายุลมแรง', 'dash_stage_2_storm.jpg'),
    (3, 'ลานน้ำแข็งลื่น', 'dash_stage_3_ice.jpg'),
    (4, 'ดงหินกลิ้งและระเบิด', 'dash_stage_4_volcano.jpg'),
    (5, 'โรงงานสายพานเลื่อน', 'dash_stage_5_factory.jpg'),
    (6, 'ทะเลทรายทรายดูด', 'dash_stage_6_desert.jpg'),
    (7, 'ปราสาทเลเซอร์', 'dash_stage_7_laser.jpg'),
    (8, 'สะพานอวกาศไร้แรงโน้มถ่วง', 'dash_stage_8_space.jpg'),
]
results = []

def check(tid, label, ok, detail=''):
    status = 'PASS' if ok else 'FAIL'
    results.append((tid, status))
    print(f'[{status}] {tid}: {label}' + (f' ({detail})' if detail else ''))

# Image-file acceptance: exact 16:9 canvas, no metadata and distinct art per stage.
images_ok = True
hashes = set()
for sid, title, filename in stages:
    path = os.path.join(ROOT, 'assets', 'backgrounds', filename)
    if not os.path.isfile(path):
        images_ok = False
        continue
    try:
        with Image.open(path) as im:
            im.verify()
        with Image.open(path) as im:
            valid = im.format == 'JPEG' and im.size == (1600, 900) and im.mode in ('RGB', 'L') and len(im.getexif()) == 0
            images_ok = images_ok and valid and os.path.getsize(path) >= 100_000
        with open(path, 'rb') as f:
            digest = hashlib.sha256(f.read()).hexdigest()
        hashes.add(digest)
    except Exception:
        images_ok = False
check('DASH-ART-01', 'All eight stage backgrounds are valid 1600x900 JPEGs without EXIF metadata', images_ok,
      f'{len(hashes)}/8 distinct file hashes')
check('DASH-ART-02', 'Each Dash stage has a distinct background asset', len(hashes) == 8)

# Manifest, stage catalog and loader must resolve the exact same file set.
manifest_ok = all(manifest.get('backgrounds', {}).get(f'dash_{sid}') == f'assets/backgrounds/{filename}'
                  for sid, _title, filename in stages)
check('DASH-ART-03', 'Asset manifest maps dash_1 through dash_8 to the accepted images', manifest_ok)

catalog_ok = all(
    re.search(r"\{\s*id:\s*" + str(sid) + r",\s*title:\s*'[^']+'[^\n]*bgKey:\s*'bg_dash_" + str(sid) + r"'", constants)
    for sid, _title, _filename in stages
)
check('DASH-ART-04', 'DASH_STAGES catalog assigns a matching bgKey to each stage', catalog_ok)

loader_ok = all(
    f"this.loadImage('bg_dash_{sid}', 'assets/backgrounds/{filename}')" in loader
    for sid, _title, filename in stages
)
check('DASH-ART-05', 'AssetLoader preloads all eight Dash runtime backgrounds', loader_ok)

# Viewport-aware rendering: retain full-bleed ambience but redraw the image at the actual playfield crop.
viewport_ok = (
    "const playfield = computePlayfieldViewport(w, h, 'dash')" in renderer
    and 'const insetViewport = playfield.x !== 0 || playfield.y !== 0 || playfield.w !== w || playfield.h !== h' in renderer
    and 'drawCoverImageTo(c, bg, playfield.x, playfield.y, playfield.w, playfield.h, 1)' in renderer
    and 'const px0 = playfield.x, py0 = playfield.y, pw = playfield.w, ph = playfield.h' in renderer
)
check('DASH-ART-06', 'Dash art is redrawn in the computed playfield viewport for portrait/superwide displays', viewport_ok)

# Gameplay hazards remain independent of the background images.
hazards_ok = all(token in dash for token in [
    'd.tiles', 'd.shelters', 'd.windLines', 'd.iceBlocks', 'd.boulders', 'd.bombs',
    'd.conveyors', 'd.gears', 'd.quicksands', 'd.lasers', 'd.meteors',
    'Stage 1: Anti-exploit wooden bridge plank support check',
    'Stage 3: Ice blocks collision', 'Stage 4: Rolling boulders collision',
    'Stage 5: Spinning brass gears collision', 'Stage 6: Quicksand pits',
    'Stage 7: Active laser barrier zap', 'Stage 8: Cosmic meteors collision'
])
render_hazards_ok = all(token in renderer for token in [
    'function drawDashFieldBgTo', 'function drawDashForegroundTo', 'function drawDashAtmosphereTo',
    'd.tiles.forEach', 'd.shelters.forEach', 'd.iceBlocks.forEach', 'd.bombs.forEach',
    'd.conveyors.forEach', 'd.gears.forEach', 'd.quicksands.forEach', 'd.lasers.forEach', 'd.meteors.forEach'
])
check('DASH-ART-07', 'Stage hazards, collisions and animated effects remain in gameplay code, not baked into backgrounds', hazards_ok and render_hazards_ok)

# Gameplay rules must remain unchanged by the art/viewport task.
rule_bounds_ok = 'const DASH_TRACK_MIN_Y = 0.295' in dash and 'const DASH_TRACK_MAX_Y = 0.865' in dash
rule_score_ok = 'const rawPts = Math.max(60, 260 - (p.finishRank - 1) * 25)' in dash
rule_time_ok = 'd.timer = d.stageDuration' in dash and 'd.stageDuration = dur' in dash
check('DASH-ART-08', 'Track bounds, stage timer flow and finish scoring are still present and unchanged', rule_bounds_ok and rule_score_ok and rule_time_ok)

passed = sum(1 for _tid, status in results if status == 'PASS')
failed = sum(1 for _tid, status in results if status == 'FAIL')
print(f'\nSUMMARY: {passed} PASS, {failed} FAIL')
sys.exit(1 if failed else 0)
