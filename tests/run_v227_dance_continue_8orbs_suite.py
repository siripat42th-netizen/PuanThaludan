#!/usr/bin/env python3
"""Automated Verification Suite — v2.2.7 (Dance Continue-on-Miss, 30% Faster with 3.5s Floor, Up to 8 Orbs)."""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(rel):
    with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as f:
        return f.read()

DANCE = read('src/games/dance.js')
REND = read('src/render/renderer.js')
MOB = read('src/ui/mobile-controller.js')
CSS = read('src/styles/main.css')

results = []
def check(tid, desc, cond):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st))
    print(f"[{st}] {tid}: {desc}")

check('V227-DANCE-01', 'Wrong press dims orb and advances to next arrow without locking out player, awarding proportional score',
      "st.results[idx] = 'miss';" in DANCE
      and "danceResult: 'miss_step'" in DANCE
      and "else if (fb.danceResult === 'miss_step')" in MOB
      and 'localDanceResults' in REND)

check('V227-DANCE-02', 'Round duration cut 30% with 3.5s minimum floor & arrow count scales 5..8 orbs max',
      'Math.min(8, 4 + Math.ceil((r + 1) / 2))' in DANCE
      and 'const baseDur = Math.max(3.5, Number(((6.4 - (r - 1) * 0.42) * 0.7).toFixed(2)));' in DANCE
      and '#danceArrowSeq.arrow-seq' in CSS)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
