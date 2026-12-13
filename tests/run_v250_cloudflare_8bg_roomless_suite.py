#!/usr/bin/env python3
"""Automated Verification Suite — v2.5.0 (Cloudflare Invite URL, Nano Banana Beat Orb +15% Beat Timing, Host-Only Chat Banner, 8-Boss AEIOU Gauntlet + 8 Unique Boss BGs, Dash 8-Stage Default, Host Default Oat, Roomless Direct Join + Live Lobby Profile, Clear All Players)."""
import os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(rel):
    with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as f:
        return f.read()

CONST = read('src/core/constants.js')
STATE = read('src/core/state.js')
MAIN = read('src/main.js')
DANCE = read('src/games/dance.js')
AEIOU = read('src/games/aeiou.js')
DASH = read('src/games/dash.js')
REND = read('src/render/renderer.js')
HUI = read('src/ui/host-ui.js')
MOB = read('src/ui/mobile-controller.js')
BODY = read('src/templates/body.html')
PEER = read('src/network/peer-adapter.js')
LOADER = read('src/assets/asset-loader.js')

results = []
def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Cloudflare invite URL
check('V250-URL-01', 'Default invite & QR URL points to https://puanthaludan.oatlnwza.workers.dev/',
      "const DEFAULT_PUBLIC_PAGES_BASE = 'https://puanthaludan.oatlnwza.workers.dev/';" in HUI)

# 2. Nano Banana Beat Orb asset + extra +15% dance duration & beat gauge speed
orb_p = os.path.join(ROOT, 'assets/ui/dance_beat_orb.png')
orb_ok = os.path.isfile(orb_p)
if orb_ok:
    with Image.open(orb_p) as im:
        orb_ok = (im.size == (256, 256) and im.mode == 'RGBA' and not (im.getexif() and len(im.getexif()) > 0))
check('V250-DANCE-01', 'Nano Banana Beat Orb (256x256 RGBA) wired on Host & Mobile + extra +15% round & beat gauge time',
      orb_ok
      and 'assets/ui/dance_beat_orb.png' in BODY
      and 'assets/ui/dance_beat_orb.png' in MOB
      and 'v24Dur * 1.15' in DANCE
      and '1.48 - (r - 1) * 0.045) * 1.15' in DANCE)

# 3. Host-only center chat announcement banner
check('V250-CHAT-01', 'Center-screen chat announcement triggers ONLY when Host speaks (non-host players only show head bubble)',
      'if (!p || p.isHost)' in STATE and 'HOST.lastChatBanner = {' in STATE)

# 4 & 5. AEIOU 8-boss random gauntlet + 8 distinct boss backgrounds
aeiou_bg_files = [
    'aeiou_courtyard.jpg', 'aeiou_octopus.jpg', 'aeiou_dragon.jpg', 'aeiou_ghost.jpg',
    'aeiou_owl.jpg', 'aeiou_robot.jpg', 'aeiou_witch.jpg', 'aeiou_cyclops.jpg'
]
bgs_ok = True
for f in aeiou_bg_files:
    bp = os.path.join(ROOT, 'assets/backgrounds', f)
    if not os.path.isfile(bp): bgs_ok = False; break
    with Image.open(bp) as im:
        if im.size != (1600, 900) or (im.getexif() and len(im.getexif()) > 0): bgs_ok = False; break
check('V250-AEIOU-01', 'AEIOU 8-boss random gauntlet (all8_random) + all 8 unique 1600x900 boss backgrounds preloaded & rendered',
      bgs_ok
      and 'value="all8_random" selected' in BODY
      and 'buildShuffledAllBossQueue()' in AEIOU
      and 'mInfo.bgKey' in REND
      and all(f'bg_aeiou_{k}' in LOADER for k in ['octopus', 'dragon', 'ghost', 'owl', 'robot', 'witch', 'cyclops']))

# 6. Dash default = all 8 stages
check('V250-DASH-01', 'Dash defaults to all 8 stages (all8) in menu & party mode',
      '<option value="all8" selected>' in BODY and "const sel = fromParty ? 'all8'" in DASH)

# 7. Host default character = Oat (avatarId 110 / char_111)
check('V250-OAT-01', 'Host default character set to Oat (avatarId 110 / char_111)',
      'avatarId: 110' in STATE and 'let _launcherPickedAvatarId = 110;' in HUI and 'char_111.png' in BODY)

# 8. Mobile orientation lock chain + dismissible portrait rotate hint
check('V250-ORIENT-01', 'Fullscreen->landscape lock chained cleanly + dismissible portrait rotate hint wired',
      'fp.then(tryLockLand).catch(tryLockLand)' in MOB and 'id="mRotateHint"' in MOB)

# 9. Roomless direct join (PTD1) + live in-lobby profile/character change
check('V250-ROOMLESS-01', 'Roomless direct join via fixed main room PTD1 + live in-lobby character/name change (update_profile)',
      "const DEFAULT_MAIN_ROOM_CODE = 'PTD1';" in CONST
      and 'DEFAULT_MAIN_ROOM_CODE' in MAIN
      and 'mmorpg-field room-field hidden' in BODY
      and "'update_profile'" in PEER
      and 'id="mLobbyProfileModal"' in MOB)

# 10. Clear All Players & Reset Scores controls
check('V250-CLEAR-01', 'Clear All Players (clearAllNonHostPlayers) & Reset Scores buttons present & wired',
      'clearAllNonHostPlayers()' in STATE
      and 'id="btnClearAllPlayers"' in BODY
      and 'id="btnResetScores"' in BODY
      and 'function confirmClearAllPlayers()' in HUI)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
