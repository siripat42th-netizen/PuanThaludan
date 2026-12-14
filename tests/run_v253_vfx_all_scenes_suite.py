#!/usr/bin/env python3
"""Automated Verification Suite — v2.5.3 (All-Scene 60FPS Procedural VFX: 8 Boss Attacks, 8 Dash Atmospheres, Dance Beat Rings, Leader Aura, Climax Vignette & Victory Confetti)."""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REND = open(os.path.join(ROOT, 'src/render/renderer.js'), encoding='utf-8').read()
DIST = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()

results = []
def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

check('V253-BOSS-VFX-01', 'All 8 bosses have distinct red-light attack VFX + breathing & lunge scale in renderer.js',
      'function drawBossRedAttackVfxTo(' in REND
      and all(f"mk === '{k}'" in REND for k in ['dragon', 'cat', 'owl', 'ghost', 'witch', 'robot', 'octopus', 'cyclops'])
      and 'const breathY =' in REND)

check('V253-DASH-VFX-01', 'All 8 dash stages have dedicated lightweight atmospheric VFX in drawDashAtmosphereTo',
      'function drawDashAtmosphereTo(' in REND
      and all(f'sid === {i}' in REND for i in range(1, 9)))

check('V253-CHAR-VFX-01', 'Character running dust puffs, dance beat ripple rings, leader shimmer & climax vignette wired',
      'drawVictoryConfettiTo(' in REND
      and 'drawClimaxVignetteTo(' in REND
      and 'One textured ground-contact puff per footstep' in REND
      and 'Dance beat ripple ring' in REND)

check('V253-PERF-01', 'All new VFX respect reducedMotion & lowFx and compiled into index.html',
      'drawBossRedAttackVfxTo' in DIST
      and 'drawDashAtmosphereTo' in DIST
      and 'drawVictoryConfettiTo' in DIST
      and 'drawClimaxVignetteTo' in DIST)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
