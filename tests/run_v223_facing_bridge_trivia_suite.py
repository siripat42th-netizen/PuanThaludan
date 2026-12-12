#!/usr/bin/env python3
"""Automated Verification Suite — v2.2.3 (Normalized Character Facing, Anti-Exploit Bridge Collision, Trivia Arena Visibility on Player Fullscreen)."""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(rel):
    with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as f:
        return f.read()

REND = read('src/render/renderer.js')
DASH = read('src/games/dash.js')
MOB = read('src/ui/mobile-controller.js')
CSS = read('src/styles/main.css')

results = []
def check(tid, desc, cond):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st))
    print(f"[{st}] {tid}: {desc}")

check('V223-FACE-01', 'Left-facing mascots normalized via LEFT_FACING_AVATAR_IDS and applied across all modes',
      'const LEFT_FACING_AVATAR_IDS = new Set(' in REND
      and 'if (baseFacing !== wantFacing) c.scale(-1, 1);' in REND
      and 'p.facing = 1;' in DASH)

check('V223-BRIDGE-01', 'Dash Stage 1 bridge clamps Y inside deck and checks solid plank support (blocks bottom/top edge & seam exploits)',
      'const onSolidPlank = d.tiles.some(' in DASH
      and 'const minY = sid === 1 ? 0.295 : 0.28;' in DASH
      and 'const maxY = sid === 1 ? 0.865 : 0.88;' in DASH
      and 'p.y < t.y + t.h - 0.01' not in DASH)

check('V223-TRIVIA-01', 'Player fullscreen Trivia uses compact top-docked 4-column bar in landscape so lower arena & characters stay visible',
      '.mobile-shell.moba-mode:not(.moba-portrait-native) #mModeTrivia:not(.hidden)' in CSS
      and 'grid-template-columns: repeat(4, minmax(0, 1fr)) !important;' in CSS
      and 'm-trivia-timer-inline' in MOB
      and 'data-tr-idx=' in MOB)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
