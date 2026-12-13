#!/usr/bin/env python3
"""Automated Verification Suite — v2.5.5 (Boss Phase 2 Enrage Mode triggers after 8 seconds elapsed across Host, Mobile Snapshot & Renderer)."""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AEIOU = open(os.path.join(ROOT, 'src/games/aeiou.js'), encoding='utf-8').read()
REND = open(os.path.join(ROOT, 'src/render/renderer.js'), encoding='utf-8').read()
PEER = open(os.path.join(ROOT, 'src/network/peer-adapter.js'), encoding='utf-8').read()
STATE = open(os.path.join(ROOT, 'src/core/state.js'), encoding='utf-8').read()
DIST = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()

results = []
def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

check('V255-ENRAGE-01', 'AEIOU tracks elapsed time and triggers boss enrage mode at >= 8 seconds',
      'elapsed: 0, enraged: false' in STATE
      and 'if (!a.enraged && a.elapsed >= 8)' in AEIOU
      and 'a.enraged = true;' in AEIOU)

check('V255-ENRAGE-02', 'Renderer Phase 2 visual enrage & Mobile frame snapshot sync a.enraged at >= 8s',
      'Boolean(a.active && (a.enraged || (a.elapsed || 0) >= 8))' in REND
      and 'enraged: Boolean(a.enraged)' in PEER
      and 'if (!a.enraged && a.elapsed >= 8)' in DIST)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
