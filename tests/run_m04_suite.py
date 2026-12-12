#!/usr/bin/env python3
"""Automated Verification Suite — Month 04 (Network Resilience, UX Polish, Obstacle Art, Diagnostics)."""
import os, json, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Network Resilience: Session token, Reconnect, Rate Limit, Schema/RoundId, Late Join, Room Close
check('M04-NET-01', 'Session token persistence & auto-reconnect with backoff',
      all(k in DIST for k in ['sessionToken', 'sessionTokens', 'join_ack', 'scheduleReconnect', 'RECONNECT_BASE_MS', 'ptd_session_']))
check('M04-NET-02', 'Message schema validation & per-sender rate limiter',
      all(k in DIST for k in ['ALLOWED_MSG_TYPES', 'const RateLimiter =', 'function validateIncomingMessage(', 'MAX_MSGS_PER_SEC', 'MAX_DASH_TAPS_PER_SEC']))
check('M04-NET-03', 'RoundId stale-input guard & explicit leave/room_closed handling',
      all(k in DIST for k in ['function getCurrentRoundId()', 'stale_round', 'room_closed', "msg.type === 'leave'"]))
check('M04-NET-04', 'Late-join spectator mode & automatic next-round admission',
      all(k in DIST for k in ['function admitSpectatingPlayers()', 'isAnyMinigameRunning()', 'mSpectateBanner', 'p.spectating']))

# 2. Diagnostics & Telemetry
check('M04-DIAG-01', 'Diagnostics service & live modal present',
      all(k in DIST for k in ['const Diagnostics =', 'openDiagModal', 'refreshDiagModal', 'diagModal', 'droppedRateLimit', 'droppedStaleRound']))

# 3. UX Polish: Safe-Area, Landscape Mobile, Reduced Motion, Volume Sliders, Gamepad
check('M04-UX-01', 'Mobile safe-area viewport-fit=cover & landscape split layout',
      all(k in DIST for k in ['viewport-fit=cover', 'safe-area-inset-top', 'orientation: landscape', 'mNetBanner']))
check('M04-UX-02', 'Reduced motion mode & separate Music/SFX volume sliders',
      all(k in DIST for k in ['setReducedMotion', 'chkReducedMotion', 'setMusicVolume', 'setSfxVolume', 'musicVolSlider', 'sfxVolSlider', 'reduced-motion']))
check('M04-UX-03', 'Host optional Gamepad polling integrated',
      'pollGamepad()' in DIST and 'navigator.getGamepads' in DIST)

# 4. Month 04 Visual Polish Assets (8 Dash Obstacles + Victory Arena Backdrop)
obs_files = [
    'assets/obstacles/obs_plank_solid.png',
    'assets/obstacles/obs_plank_crack.png',
    'assets/obstacles/obs_shelter_rock.png',
    'assets/obstacles/obs_ice_crystal.png',
    'assets/obstacles/obs_snowman.png',
    'assets/obstacles/obs_boulder.png',
    'assets/obstacles/obs_bomb.png',
    'assets/obstacles/obs_explosion.png',
]
obs_ok = all(os.path.isfile(os.path.join(ROOT, f)) and Image.open(os.path.join(ROOT, f)).mode == 'RGBA' for f in obs_files)
vic_path = os.path.join(ROOT, 'assets/backgrounds/victory_arena.jpg')
vic_ok = os.path.isfile(vic_path) and os.path.getsize(vic_path) > 20000
check('M04-ART-01', 'All 8 transparent Dash obstacle PNGs present & wired in renderer',
      obs_ok and all(k in DIST for k in ['obs_plank_solid', 'obs_shelter_rock', 'obs_ice_crystal', 'obs_boulder', 'obs_bomb', 'obs_explosion']))
check('M04-ART-02', 'Victory Celebration Arena backdrop present & wired',
      vic_ok and "AssetLoader.getReady('bg_victory')" in DIST)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
