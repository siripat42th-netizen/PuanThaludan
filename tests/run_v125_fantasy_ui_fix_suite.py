#!/usr/bin/env python3
"""Automated Verification Suite — v1.2.5 (Blank Stage Switch Crash Fix, Stage-Themed Mobile Controller & Fantasy Adventure SVG Button Art)."""
import os, sys
import xml.etree.ElementTree as ET

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
REN = open(os.path.join(ROOT, 'src/render/renderer.js'), 'r', encoding='utf-8').read()
LOOP = open(os.path.join(ROOT, 'src/core/loop.js'), 'r', encoding='utf-8').read()
MOB = open(os.path.join(ROOT, 'src/ui/mobile-controller.js'), 'r', encoding='utf-8').read()
CSS = open(os.path.join(ROOT, 'src/styles/main.css'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Fix #1: Blank canvas crash when switching to Relic Rush / Fair Judgment resolved + resilient RAF loops
check('V125-FIX-01', 'drawCoverImage ReferenceError fixed in renderer.js and safe alias + resilient RAF loops added',
      'drawCoverImage(c, bg, w, h);' not in REN
      and 'function drawCoverImage(' in REN
      and 'stepAt(now, false);' in LOOP and 'catch (err)' in LOOP
      and 'state.liveRafId = requestAnimationFrame(renderTick);' in MOB
      and "if (typeof drawScene === 'function') drawScene();" in DIST)

# 2. Fix #2: Stage-themed dynamic mobile controller across all 6 modes, 4 Dash stages & Aeiou light phases
themes = ['stage', 'dance', 'relic_rush', 'fair_judgment', 'aeiou_green', 'aeiou_warn', 'aeiou_red', 'dash_1', 'dash_2', 'dash_3', 'dash_4']
check('V125-MOB-01', 'All 11 dynamic stage themes wired in mobile-controller.js and main.css',
      all(f'data-stage-theme="{t}"' in CSS for t in themes)
      and 'id="mStageThemeBanner"' in MOB
      and 'dataset.stageTheme = stageTheme' in MOB
      and 'runBtnEl.dataset.dashStage' in MOB)

# 3. Fix #3: Custom illustrated fantasy adventure SVG button & controller assets valid XML & wired
expected_svgs = [
    'btn_fantasy_primary.svg', 'btn_fantasy_navy.svg', 'btn_fantasy_cyan.svg',
    'btn_fantasy_green.svg', 'btn_fantasy_red.svg', 'btn_fantasy_violet.svg',
    'plaque_parchment.svg', 'joy_rune_ring.svg', 'joy_rune_relic.svg',
    'joy_crystal_knob.svg', 'joy_gold_knob.svg', 'ico_jump_wings.svg',
    'ico_cheer_chest.svg', 'orb_aeiou_go.svg', 'orb_aeiou_hold.svg',
    'orb_aeiou_red.svg', 'orb_relic_dash.svg', 'pad_dance_up.svg',
    'pad_dance_down.svg', 'pad_dance_left.svg', 'pad_dance_right.svg',
    'btn_dash_stage1.svg', 'btn_dash_stage2.svg', 'btn_dash_stage3.svg',
    'btn_dash_stage4.svg'
]
svg_ok = True
bad_svg = ''
for fn in expected_svgs:
    p = os.path.join(ROOT, 'assets/ui', fn)
    if not os.path.isfile(p):
        svg_ok = False; bad_svg = fn; break
    try:
        ET.parse(p)
    except Exception:
        svg_ok = False; bad_svg = fn; break
    if fn not in DIST:
        svg_ok = False; bad_svg = 'unwired:' + fn; break

check('V125-ART-01', 'All 25 custom illustrated fantasy adventure SVG UI assets exist, valid XML & wired in index.html',
      svg_ok, f"count={len(expected_svgs)}" + (f", bad={bad_svg}" if bad_svg else ""))

# 4. Zero case-insensitive collisions after adding UI assets
seen = {}
collisions = []
for rdir, dirs, files in os.walk(ROOT):
    for name in list(dirs) + list(files):
        rel = os.path.relpath(os.path.join(rdir, name), ROOT)
        low = rel.lower()
        if low in seen and seen[low] != rel:
            collisions.append((seen[low], rel))
        else:
            seen[low] = rel
check('V125-CASE-01', 'Zero case-insensitive path collisions across entire project', len(collisions) == 0)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
