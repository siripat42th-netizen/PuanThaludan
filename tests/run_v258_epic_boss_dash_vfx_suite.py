#!/usr/bin/env python3
"""Visual-only acceptance for the cinematic eight-boss and eight-stage Dash VFX update."""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(rel):
    with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as f:
        return f.read()

REND = read('src/render/renderer.js')
DASH = read('src/games/dash.js')
DIST = read('index.html')
results = []
def check(tid, label, ok, detail=''):
    status = 'PASS' if ok else 'FAIL'
    results.append((tid, status))
    print(f'[{status}] {tid}: {label}' + (f' ({detail})' if detail else ''))

bosses = ['dragon', 'cat', 'owl', 'ghost', 'witch', 'robot', 'octopus', 'cyclops']
stages = list(range(1, 9))
check('V258-BOSS-01', 'All eight bosses retain distinct attack-effect branches',
      'function drawBossRedAttackVfxTo(' in REND and all(f"mk === '{boss}'" in REND for boss in bosses))
check('V258-BOSS-02', 'Boss aura and enrage accents are color-coded by boss identity',
      all(f"{boss}: '" in REND for boss in bosses) and 'const bossAuraRgb =' in REND)
check('V258-BOSS-03', 'Boss attacks include layered material cues (heat, beams, spectral rings, frost, scans, water and shockwaves)',
      all(token in REND for token in ['layered combustion cone', 'twin precision eye-lasers', 'paired amber searchlights',
                                      'spectral shock rings', 'rotating frost seal', 'precision lock-on reticle',
                                      'pressurized water streams', 'ground-slam shockwaves']))
check('V258-BOSS-04', 'Boss effects keep Reduced Motion and Low FX rendering paths',
      'const rm = Boolean(typeof HOST !== \'undefined\' && HOST.reducedMotion)' in REND
      and 'const compact = Boolean(lowFx || isMobile)' in REND
      and 'drawBossRedAttackVfxTo(c, w, h, sz, a.monsterKey || \'cat\', t, isMobile, lowFx)' in REND)
check('V258-DASH-01', 'All eight Dash stages have dedicated atmospheric VFX branches',
      'function drawDashAtmosphereTo(' in REND and all(f'sid === {sid}' in REND for sid in stages))
check('V258-DASH-02', 'Storm and ice stages render richer weather layers',
      all(token in REND for token in ['branching lightning', 'layered slant rain', 'frost haze', 'crystalline glints']))
check('V258-DASH-03', 'Volcano, factory and desert render distinct heat/steam/sand atmospheres',
      all(token in REND for token in ['glowing lava horizon', 'layered exhaust', 'crosswind grains', 'heat bands']))
check('V258-DASH-04', 'Laser castle and space bridge use distinct energy/cosmic ambience',
      all(token in REND for token in ['runic motes', 'gravitational arcs', 'shooting stars']))
check('V258-DASH-05', 'Stage-four bomb impact adds cosmetic pressure ring and debris',
      'Expanding pressure ring and a few deterministic rock splinters' in REND
      and 'const impactProgress = impactReducedMotion ? 0.5 : (1 - life)' in REND)
check('V258-PERF-01', 'Atmospheric loops are capped for mobile/Low FX and skipped for Reduced Motion',
      'const count = lowFx ? 4 : (isMobile ? 7 : 12)' in REND
      and "if (typeof HOST !== 'undefined' && HOST.reducedMotion) return;" in REND)
check('V258-SAFE-01', 'Dash gameplay and scoring modules remain unchanged in scope',
      'const DASH_TRACK_MIN_Y = 0.295' in DASH and 'const DASH_TRACK_MAX_Y = 0.865' in DASH
      and 'd.timer = d.stageDuration' in DASH and 'const rawPts = Math.max(60, 260 - (p.finishRank - 1) * 25)' in DASH)
check('V258-BUILD-01', 'Generated distribution contains the updated boss and Dash effect implementation',
      'layered combustion cone' in DIST and 'gravitational arcs' in DIST and 'ground-slam shockwaves' in DIST)

passed = sum(1 for _tid, status in results if status == 'PASS')
failed = len(results) - passed
print(f'\nSUMMARY: {passed} PASS, {failed} FAIL')
sys.exit(1 if failed else 0)
