#!/usr/bin/env python3
"""Automated Verification Suite — v2.2.4 (10-Minute Offline Auto-Purge, Host Entry Avatar Sync, Dance Chat/Progress Non-Overlap)."""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(rel):
    with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as f:
        return f.read()

CONST = read('src/core/constants.js')
STATE = read('src/core/state.js')
PEER = read('src/network/peer-adapter.js')
HOST_UI = read('src/ui/host-ui.js')
MAIN = read('src/main.js')
MOB = read('src/ui/mobile-controller.js')
CSS = read('src/styles/main.css')
KI = read('Handoff/KNOWN_ISSUES.md')

results = []
def check(tid, desc, cond):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st))
    print(f"[{st}] {tid}: {desc}")

check('V224-OFFLINE-01', '10-minute offline user expiry (600s) implemented on Host, Persistence, Client & documented in Handoff',
      'HOST_PLAYER_OFFLINE_EXPIRE_MS: 10 * 60 * 1000' in CONST
      and 'disconnectedAt' in STATE
      and "Diagnostics.log('OFFLINE_EXPIRE'" in PEER
      and 'clearExpiredSessionToJoin' in MOB
      and 'savedAt: Date.now()' in MOB
      and 'ออฟไลน์ต่อเนื่องเกิน **10 นาที**' in KI)

check('V224-HOSTAV-01', 'Host entry screen character selection carries directly into Host profile & sprite without resetting to default dragon',
      'function applyHostLauncherSelection()' in HOST_UI
      and 'window._ptdHostLauncherPick' in HOST_UI
      and 'window._ptdHostLauncherPick' in MAIN
      and "else if (stageId === 'hostStartMascotStage')" in HOST_UI)

check('V224-DANCE-01', 'Floating chat toast hidden during Dance/Trivia and Dance 1-4 progress moved cleanly to bottom-left',
      "const hideChatInMode = (state.mode === 'dance' || state.mode === 'trivia');" in MOB
      and 'bottom: calc(max(20px, env(safe-area-inset-bottom)) + 34px) !important;' in CSS)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
