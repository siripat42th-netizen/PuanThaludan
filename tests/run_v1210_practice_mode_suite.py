#!/usr/bin/env python3
"""Automated Verification Suite — v1.2.10 (Practice / Trial Mode — Zero-Score Guarantee Across All 5 Minigames)."""
import os, sys, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
STATE = open(os.path.join(ROOT, 'src/core/state.js'), 'r', encoding='utf-8').read()
SCORING = open(os.path.join(ROOT, 'src/core/scoring.js'), 'r', encoding='utf-8').read()
PARTY = open(os.path.join(ROOT, 'src/core/party-director.js'), 'r', encoding='utf-8').read()
GA = open(os.path.join(ROOT, 'src/core/game-adapter.js'), 'r', encoding='utf-8').read()
BODY = open(os.path.join(ROOT, 'src/templates/body.html'), 'r', encoding='utf-8').read()
MOB = open(os.path.join(ROOT, 'src/ui/mobile-controller.js'), 'r', encoding='utf-8').read()
PEER = open(os.path.join(ROOT, 'src/network/peer-adapter.js'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

check('V1210-PRAC-01', 'Practice buttons wired on all 5 minigames + stage HUD badge + mobile host quick bar',
      all(k in BODY for k in [
          'id="btnPracticeDance"', 'id="btnPracticeAeiou"', 'id="btnPracticeDash"',
          'id="btnPracticeRelic"', 'id="btnPracticeFair"',
          'id="practiceModeBadge"', 'id="btnHostQuickPractice"'
      ]))

direct_leaks = []
for rel in ['src/games/dance.js', 'src/games/aeiou.js', 'src/games/dash.js', 'src/games/relic-rush.js', 'src/games/fair-judgment.js']:
    txt = open(os.path.join(ROOT, rel), 'r', encoding='utf-8').read()
    if re.search(r'\bp\.score\s*\+=', txt):
        direct_leaks.append(rel)
    if 'PracticeMode.awardScore(' not in txt:
        direct_leaks.append('missing_award:' + rel)
    if 'PracticeMode.begin(' not in txt or 'PracticeMode.end(' not in txt:
        direct_leaks.append('missing_lifecycle:' + rel)
    if 'PracticeMode.syncButtons(' not in txt:
        direct_leaks.append('missing_syncButtons:' + rel)
check('V1210-PRAC-02', 'All 5 minigames route score awards through PracticeMode.awardScore() with full begin/end/button sync',
      len(direct_leaks) == 0, f"issues={direct_leaks}")

check('V1210-PRAC-03', 'Snapshot backup/restore, HostPersistence guard, ScoringService guard & Party/GameRegistry cleanup wired',
      all(k in STATE for k in ['const PracticeMode =', 'HOST.practiceSnapshot', 'awardScore(p, pts)', 'canStartPractice()'])
      and 'HOST.practiceRound && HOST.practiceSnapshot' in STATE
      and 'HOST.practiceRound' in SCORING
      and 'PracticeMode.end(' in PARTY
      and 'PracticeMode.end(' in GA)

check('V1210-PRAC-04', 'Practice state synced to player phones via host_state & live_frame with clear UI indicators',
      'practice: Boolean(HOST.practiceRound)' in PEER
      and 'practiceRound: false' in MOB
      and '🧪 โหมดทดลองเล่น' in MOB
      and '🧪 จบรอบทดลองแล้ว!' in MOB
      and 'const PracticeMode =' in DIST)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
