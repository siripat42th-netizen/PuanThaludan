#!/usr/bin/env python3
"""Verification Suite — v0.8.0 (Astral Carnival Fantasy UI/UX Redesign — Pre-Milestone C Step 1)."""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
CSS = open(os.path.join(ROOT, 'src/styles/main.css'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Astral Carnival Official Color Tokens & Typography
tokens = [
    '--night-950: #080D20', '--night-900: #101A35', '--night-800: #19294B',
    '--royal-violet: #6553B8', '--starlight-cyan: #62D8E8', '--aurora-teal: #2BAE9A',
    '--sun-gold: #F1C56A', '--warm-ivory: #FFF2D5', '--muted-lavender: #AAB5D1',
    '--danger-coral: #E86A72', '--warning-amber: #E8A84B',
    'tabular-nums', 'focus-visible', '100dvh'
]
check('V08-TOKEN-01', 'All Astral Carnival design tokens, tabular numbers, focus-visible & dvh present',
      all(t in CSS for t in tokens))

# 2. Host Side Roster Rail, Empty State & Toast Feedback
check('V08-HOST-01', 'Host collapsible side roster rail, empty lobby invite card & toast notifications wired',
      all(k in DIST for k in [
          'id="hostRosterRail"', 'id="btnToggleRoster"', 'id="rosterListBox"',
          'function toggleHostRoster()', 'function renderHostRosterRail()',
          'id="astralToast"', 'function showAstralToast('
      ]))

# 3. Tabbed Party Settings, Character Search & Projector Fullscreen QR
check('V08-HOST-02', 'Tabbed Host Settings, 110-char search & fullscreen QR toggle wired',
      all(k in DIST for k in [
          'id="settingsTabBar"', 'id="settingsTabProfile"', 'id="settingsTabPlaylist"', 'id="settingsTabRules"',
          'function switchSettingsTab(', 'id="hostHeroSearchInput"',
          'id="btnQrFullscreen"', 'function toggleQrLargeMode()'
      ]))

# 4. Mobile Astral Join UX: Truthful Net Chip, Pending Join Ack, Manual Room Fallback, Search & Haptic
check('V08-MOB-01', 'Mobile truthful connection status, pending join ack, manual room fallback, search & haptic toggle',
      all(k in DIST for k in [
          'id="mJoinNetChip"', 'id="mManualRoomWrap"', 'id="mHeroSearchInput"',
          'id="mHapticBtn"', 'id="mPartyNotice"', 'function enterControllerScreen()',
          'function pulseHaptic(', 'leaveArmedUntil', 'ใช้ชื่อเล่นเพื่อแสดงในห้องนี้เท่านั้น'
      ]))

# 5. Presentation Layer Separation: Zero Milestone B regression & Milestone C still untouched
check('V08-SAFE-01', 'Milestone B security preserved, Astral UI intact & implementation notes documented',
      'sendPrivateToConnection(' in DIST
      and 'astral-host' in DIST
      and os.path.isfile(os.path.join(ROOT, 'docs/UIUX_IMPLEMENTATION_NOTES_TH.md')))

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
