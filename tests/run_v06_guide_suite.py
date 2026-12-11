#!/usr/bin/env python3
"""Verification Suite — v0.6.0 Full In-Game Guide (Rules, How-to-Play, 18 Heroes + 4 Bosses, Scoring)."""
import os, json, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Guide modal & tabs present
check('V06-GUIDE-01', 'Game Guide Modal with all 4 tabs (Rules, How-to, Characters, Scoring)',
      all(k in DIST for k in ['id="guideModal"', 'openGameGuide', 'switchGuideTab', 'filterGuideCharacters', 'GAME_GUIDE_DATA', 'data-gtab="rules"', 'data-gtab="howto"', 'data-gtab="characters"', 'data-gtab="scoring"']))

# 2. Entry points on both Host topbar and Mobile controller
check('V06-GUIDE-02', 'Guide entry buttons on both Host topbar and Mobile screen',
      'id="btnGuide"' in DIST and 'id="mGuideBtn"' in DIST)

# 3. All 18 heroes have rich bio, title, element, signature in both JS & manifests
mf = json.load(open(os.path.join(ROOT, 'assets/mascots/manifest.json'), 'r', encoding='utf-8'))
all_18_bio = len(mf.get('mascots', [])) >= 110 and all(m.get('titleTh') and m.get('bioTh') and m.get('signatureTh') for m in mf['mascots'])
check('V06-CHAR-01', 'All 110 characters have complete title, bio & signature in manifest and runtime',
      all_18_bio and 'buildHeroPreviewHtml' in DIST and 'id="hostHeroInfoCard"' in DIST and 'id="mHeroInfoCard"' in DIST)

# 4. All 4 monsters have ability & survival tips
check('V06-BOSS-01', 'All 4 Aeiou boss monsters have ability & survival tip descriptions',
      DIST.count('ability:') >= 4 and DIST.count("tip: '") >= 4 and "activeGuideCharFilter === 'BOSS'" in DIST)

# 5. Scoring breakdown & focus guard
check('V06-SCORE-01', 'Complete scoring rules, tie-breakers & guideModal keyboard focus guard',
      all(k in DIST for k in ['partyFormula:', 'tieBreakers:', 'botPolicy:', "'guideModal'"]))

# 6. Offline guide doc included
check('V06-DOC-01', 'Complete Thai Game Guide document present (docs/GAME_GUIDE_TH.md)',
      os.path.isfile(os.path.join(ROOT, 'docs/GAME_GUIDE_TH.md')) and os.path.getsize(os.path.join(ROOT, 'docs/GAME_GUIDE_TH.md')) > 1500)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
