#!/usr/bin/env python3
"""Automated Verification Suite — v2.2.6 (Dance Warm-Glow / Dimmed-Miss Arrow Feedback, Target Ring & Removal of 1-4 Checkmark Bar)."""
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

check('V226-DANCE-01', 'Mobile & Host dance orbs show warm soft glow on correct, target ring on next, dimmed light-off + shake on miss, zero checkmarks',
      'localDanceFailed' in REND
      and 'rgba(255, 228, 138, 0.56)' in REND
      and 'rgba(8, 12, 26, 0.58)' in REND
      and "else if (failed && idx > prog) stateCls = ' is-dim';" in DANCE
      and 'ptdDanceMissShake' in CSS
      and 'pulseDanceOrbButton' in MOB
      and "dot.textContent = '✓'" not in MOB)

check('V226-DANCE-02', 'Numbered 1-4 dance progress bar hidden cleanly while preserving DOM anchor compatibility',
      '#mDanceProg,' in CSS
      and 'display: none !important;' in CSS
      and 'id="mDanceProg"' in MOB)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
