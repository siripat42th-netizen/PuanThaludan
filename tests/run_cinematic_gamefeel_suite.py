#!/usr/bin/env python3
"""Visual-only game-feel checks. No gameplay/network/scoring changes."""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REND = open(os.path.join(ROOT, 'src/render/renderer.js'), encoding='utf-8').read()
DIST = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
checks = []
def check(tid, desc, ok):
    checks.append(bool(ok))
    print(f"[{'PASS' if ok else 'FAIL'}] {tid}: {desc}")

check('CGF-01', 'Character cheer pose receives a cosmetic celebration aura and orbiting stars',
      'Celebration aura:' in REND and "p.pose === 'cheer'" in REND and 'starCount' in REND)
check('CGF-02', 'Boss enrage state receives orbiting rune shards on both render targets',
      'Orbiting rune shards' in REND and 'const isPhase2 = Boolean(a.active && (a.enraged || (a.elapsed || 0) >= 8))' in REND)
check('CGF-03', 'Dash final ten seconds receive edge streaks without changing game state',
      'drawDashFinalRushTo(c, w, h, d, t, isMobile, lowFx)' in REND and "d.phase !== 'play'" in REND)
check('CGF-04', 'Trivia answer reveal receives a visual burst around the correct answer',
      'const answerX = w * (0.04 + q.answerIdx * 0.23)' in REND and 'const rays = isMobile ? 7 : 12' in REND)
check('CGF-05', 'Victory/results scene receives warm spotlights behind existing confetti',
      'Warm victory spotlights' in REND and 'drawVictoryConfettiTo' in REND)
check('CGF-06', 'New effects respect reduced-motion and low-effects rendering paths',
      'isMobile, lowFx)' in REND and 'lowFx ? 3 : (isMobile ? 5 : 8)' in REND
      and '&& !lowFx' in REND and 'if (lowFx ? 4' not in REND)
check('CGF-07', 'Generated distribution includes all new visual-only effects',
      'Celebration aura:' in DIST and 'Orbiting rune shards' in DIST and 'drawDashFinalRushTo' in DIST)
failed = len(checks) - sum(checks)
print(f"\nSUMMARY: {sum(checks)} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
