#!/usr/bin/env python3
"""Automated Verification Suite — v2.2.2 (True 100% Player Fullscreen, Dance Cross D-Pad Bottom-Right Lock, Dash 360° Joystick, Clean Bridge Planks, Passcode 005161, No Top-3 & No 🔴 LIVE / Bullets)."""
import os, sys, json, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(rel):
    with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as f:
        return f.read()

MOB = read('src/ui/mobile-controller.js')
CSS = read('src/styles/main.css')
REND = read('src/render/renderer.js')
DASH = read('src/games/dash.js')
PEER = read('src/network/peer-adapter.js')
HOST_UI = read('src/ui/host-ui.js')
HOST_IN = read('src/core/host-input.js')
CFG = json.loads(read('site-config.json'))
PG = read('src/core/privacy-gate.js')

results = []
def check(tid, desc, cond):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st))
    print(f"[{st}] {tid}: {desc}")

check('V222-FS-01', 'Player fullscreen overrides legacy 54% split width and uses proportional playfield viewport',
      '#mobileStandalone .mobile-shell.moba-mode .m-live-wrap' in CSS
      and 'width: 100vw !important;' in CSS
      and 'height: 100dvh !important;' in CSS
      and 'function computePlayfieldViewport(' in REND
      and 'drawFullBleedBackdropTo(' in REND)

check('V222-DANCE-01', 'Dance Cross D-Pad resets top/left auto so buttons stay cleanly positioned',
      '.mobile-shell.moba-mode #mModeDance .dance-pad.dance-cross-pad' in CSS
      and 'top: auto !important;' in CSS
      and 'left: auto !important;' in CSS)

check('V222-DASH-01', 'Dash uses 360° joystick on player & host touch, removes mDashRun/mDashUp/mDashDown, and draws clean broken bridge gaps',
      'id="mDashJoyBase"' in MOB
      and 'id="mDashRun"' not in MOB
      and 'id="mDashUp"' not in MOB
      and 'id="mDashDown"' not in MOB
      and "'dash_move'" in PEER
      and "msg.type === 'dash_move'" in DASH
      and "HOST.mode === 'dash'" in HOST_UI
      and "this.dispatch({ type: 'dash_move'" in HOST_IN
      and 'rgba(3, 7, 18, 0.86)' not in REND)

expected_hash = hashlib.sha256(b'005161').hexdigest()
check('V222-AUTH-01', 'Host passcode 005161 SHA-256 hash enabled in site-config.json and PrivacyGate defaults',
      CFG.get('hostLockEnabled') is True
      and CFG.get('hostPassHashSha256') == expected_hash
      and expected_hash in PG)

check('V222-HUD-01', 'Top-3 score dashboard removed and 🔴 LIVE / • removed from player stage badges',
      'id="mScoreDash"' not in MOB
      and '🔴 LIVE' not in MOB
      and '🔴 เวทีอิสระ' not in MOB
      and '🔴 หยุด!' not in MOB)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
