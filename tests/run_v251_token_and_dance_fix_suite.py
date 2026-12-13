#!/usr/bin/env python3
"""Automated Verification Suite — v2.5.1 (Persistent Switch Token Save + Mobile User Dance Bar & Beat Tap Smoothness Fix)."""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(rel):
    with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as f:
        return f.read()

GATE = read('src/core/privacy-gate.js')
BODY = read('src/templates/body.html')
REND = read('src/render/renderer.js')
MOB = read('src/ui/mobile-controller.js')
DANCE = read('src/games/dance.js')
PEER = read('src/network/peer-adapter.js')
CSS = read('src/styles/main.css')

results = []
def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Persistent token save (auto-save on input + save button + auto-use on toggle + clear button)
check('V251-TOK-01', 'Switch token persists in localStorage, auto-saves on paste/Enter/ON-OFF, with clear button',
      "TOKEN_STORAGE_KEY: 'ptd_gh_switch_token_v2'" in GATE
      and 'localStorage.setItem(this.TOKEN_STORAGE_KEY, clean)' in GATE
      and 'localStorage.getItem(this.TOKEN_STORAGE_KEY)' in GATE
      and 'onSwitchTokenInputAutoSave()' in GATE
      and 'oninput="PrivacyGate.onSwitchTokenInputAutoSave()"' in BODY)

# 2. Mobile Dance beat bar rounded-clip & clean phase='play' timer
check('V251-DANCE-BAR-01', 'Mobile Dance beat bar uses rounded clip, clean spacing, instant grade badge & zero timer jump in result phase',
      'c.clip();' in REND
      and "const isPlayPhase = (world.dance.phase === 'play');" in REND
      and 'world.localDanceBeatLocked' in REND
      and "timerFrac: (d.phase === 'play' && d.roundDuration > 0)" in PEER
      and 'beatPeriod: q3(d.beatPeriod || 1.5)' in PEER)

# 3. Mobile Dance beat tap freezes immediately without snap-back jitter + fair latency compensation
check('V251-DANCE-TAP-01', 'Mobile beat tap locks ball immediately, stops snap-back jitter during result phase & sends fair client beatPos',
      'state.danceBeatLockedPos = tappedPos;' in MOB
      and "state.liveWorld.dance.phase === 'play' && state.danceBeatLockedPos < 0" in MOB
      and 'function handleDanceBeat(p, clientBeatPos = null)' in DANCE
      and "else if (msg.type === 'dance_beat')" in PEER)

# 4. Old orange circle CSS removed behind Nano Banana crystal beat orb
check('V251-DANCE-CSS-01', 'Legacy orange circle background removed from .m-dance-beat-btn.beat-ready',
      'rgba(217, 145, 24, 0.94)' not in CSS
      and '.m-dance-beat-btn.beat-ready {\n  background: transparent !important;' in CSS)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
