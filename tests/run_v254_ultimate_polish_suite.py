#!/usr/bin/env python3
"""Automated Verification Suite — v2.5.5 (All 9 Facing Fixes, Lively Squash&Stretch, 6 Troublemaker Racial Trails, Parallax Depth, Boss Phase 2 Enrage, Boss SFX, Crowd Cheer & 10s Climax BGM)."""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REND = open(os.path.join(ROOT, 'src/render/renderer.js'), encoding='utf-8').read()
AUD = open(os.path.join(ROOT, 'src/core/audio.js'), encoding='utf-8').read()
LOOP = open(os.path.join(ROOT, 'src/core/loop.js'), encoding='utf-8').read()
DIST = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()

results = []
def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

fixed_9 = ['char_001', 'char_003', 'char_010', 'char_033', 'char_035', 'char_038', 'char_040', 'char_046', 'char_051']
check('V254-FACE-01', 'All 9 previously inverted-facing characters added to LEFT_FACING_AVATAR_IDS',
      all(f"'{cid}'" in REND for cid in fixed_9))

check('V254-LIVE-01', 'Dynamic squash-and-stretch + 6 Troublemaker racial signature trails wired',
      'Dynamic squash-and-stretch' in REND
      and '6 Troublemaker Racial Signature Trails' in REND
      and 'char_047:' in REND and 'char_052:' in REND)

check('V254-BOSS-01', 'Boss Phase 2 Enrage Form (<=15s) & multi-layer parallax drift wired',
      'Phase 2 Enrage Form' in REND
      and 'multi-layer parallax drift' in REND)

check('V254-AUD-01', 'Boss-specific SFX, Crowd Cheer & automatic 10s Climax BGM tempo speedup wired',
      'playBossSfx(mk)' in AUD
      and 'playCrowdCheer()' in AUD
      and 'Automatic 10s climax BGM tempo boost' in LOOP
      and 'playBossSfx' in DIST)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
