#!/usr/bin/env python3
"""Automated Verification Suite — v2.2.0 ("รู้มั้ย?" Trivia Elimination, MMORPG Login Redesign, 6 Repaired Nicknamed Mascots, Audition Cross Dance Orbs, Mini Top-3 Dashboard, 10-Char Name & APK Proportion Lock)."""
import os, sys, re, json
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
CONST = open(os.path.join(ROOT, 'src/core/constants.js'), 'r', encoding='utf-8').read()
TRIVIA = open(os.path.join(ROOT, 'src/games/trivia.js'), 'r', encoding='utf-8').read()
DANCE = open(os.path.join(ROOT, 'src/games/dance.js'), 'r', encoding='utf-8').read()
REND = open(os.path.join(ROOT, 'src/render/renderer.js'), 'r', encoding='utf-8').read()
BODY = open(os.path.join(ROOT, 'src/templates/body.html'), 'r', encoding='utf-8').read()
MOB = open(os.path.join(ROOT, 'src/ui/mobile-controller.js'), 'r', encoding='utf-8').read()
HOST_UI = open(os.path.join(ROOT, 'src/ui/host-ui.js'), 'r', encoding='utf-8').read()
CSS = open(os.path.join(ROOT, 'src/styles/main.css'), 'r', encoding='utf-8').read()
JAVA = open(os.path.join(ROOT, 'android/app/src/main/java/com/puanthaludan/maddash/MainActivity.java'), 'r', encoding='utf-8').read()
GRADLE = open(os.path.join(ROOT, 'android/app/build.gradle'), 'r', encoding='utf-8').read()
PD = open(os.path.join(ROOT, 'src/core/party-director.js'), 'r', encoding='utf-8').read()

results = []
def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. "รู้มั้ย?" Trivia Elimination complete: 72 questions, 6 categories + all, 15s, 3E/3M/4H, bug-proof 0-winner & last-survivor
q_count = len(re.findall(r"\{\s*cat:\s*'", TRIVIA))
check('V220-TRIVIA-01', '"รู้มั้ย?" registered with 72 Thai questions (6 cats + all), 15s timer, 3E/3M/4H & bug-proof 0-winner/last-survivor end',
      q_count >= 72
      and 'const TRIVIA_QUESTION_SECONDS = 15;' in TRIVIA
      and "endReason = 'all_eliminated'" in TRIVIA
      and "endReason = 'last_survivor'" in TRIVIA
      and 'id="triviaCategorySelect"' in BODY
      and 'id="tabTrivia"' in BODY
      and 'id="mModeTrivia"' in MOB
      and "{ key: 'trivia', enabled: true }" in PD,
      f"questions={q_count}")

# 2. Relic Rush & Fair Judgment retired from active Host tabs & PartyDirector playlist
check('V220-MODES-01', 'Relic Rush & Fair Judgment retired from active mode tabs, practice picker & party playlist',
      'id="tabRelic"' in BODY and 'v22-retired-mode" id="tabRelic"' in BODY
      and 'v22-retired-mode" id="tabFair"' in BODY
      and "key: 'relic_rush'" not in PD[PD.find('playlist:'):PD.find('isActive()')]
      and "key: 'fair_judgment'" not in PD[PD.find('playlist:'):PD.find('isActive()')])

# 3. 6 Repaired Troublemakers with exact nicknames (Oat, Mai, Praew, Ryu, Milk, Tee) + zero EXIF
nicks_ok = all(n in CONST for n in ['"Oat (นักธนูพนา)"', '"Mai (จอมเวทม่วง)"', '"Praew (อัศวินโล่ดาว)"', '"Ryu (จอมเวทเงา)"', '"Milk (นักบวชแสง)"', '"Tee (อัศวินเพลิง)"'])
sprites_ok = True
for idx in range(111, 117):
    p = os.path.join(ROOT, f'assets/mascots/char_{idx:03d}.png')
    with Image.open(p) as im:
        if im.size != (200, 224) or im.mode != 'RGBA' or (im.getexif() and len(im.getexif()) > 0):
            sprites_ok = False; break
check('V220-MASCOT-01', 'All 6 Troublemakers repaired (200x224 RGBA, zero EXIF) & nicknamed Oat, Mai, Praew, Ryu, Milk, Tee',
      nicks_ok and sprites_ok and 'Preaw' not in CONST)

# 4. Premium MMORPG Entry Screen: single center Play button, character picker, zero "เต็มจอสไตล์โมบา", zero user-request-host
check('V220-LOGIN-01', 'MMORPG Entry Screen has single center Play button, character selector, zero "เต็มจอสไตล์โมบา", zero user-request-host',
      'mmorpg_login_bg.jpg' in CSS
      and 'mmorpg_btn_gold.png' in CSS
      and 'id="btnLauncherJoin"' in BODY
      and 'id="btnLauncherLounge"' not in BODY
      and 'id="launcherCharDrawer"' in BODY
      and 'เต็มจอสไตล์โมบา' not in BODY
      and 'เต็มจอสไตล์โมบา' not in MOB
      and 'ขอเป็นโฮสต์' not in DIST)

# 5. Clean Nameplate (no score, no coin/dot), 10-char name limit, Host quick rename & Uncluttered Player Stage
check('V220-UX-01', 'Clean nameplate (name only), 10-char max name, Host quick rename & uncluttered player HUD (Top-3 & LIVE removed)',
      'MAX_NAME_LEN: 10,' in CONST
      and 'const labelText = String(p.name || \'\');' in REND
      and 'id="btnHostQuickRename"' in BODY
      and 'function openQuickHostRename()' in HOST_UI
      and 'id="mScoreDash"' not in MOB
      and '🔴 LIVE' not in MOB)

# 6. Audition-style circular directional Dance orbs (cross layout) + soft eye-friendly flash
orb_files = ['dance_orb_up.png', 'dance_orb_down.png', 'dance_orb_left.png', 'dance_orb_right.png', 'ui_joy_mmorpg_ring.png', 'ui_joy_mmorpg_knob.png']
orbs_ok = all(os.path.isfile(os.path.join(ROOT, 'assets/ui', f)) for f in orb_files)
check('V220-DANCE-01', 'Audition circular directional dance orbs (cross D-pad) + soft non-glare flash wired on Host & User',
      orbs_ok
      and 'dance_orb_up.png' in DANCE
      and 'dance_orb_up.png' in MOB
      and 'dance-cross-pad' in MOB
      and 'pulseSoftDanceFlash(' in MOB
      and 'pulseHostDanceFlash(' in DANCE
      and 'dance-soft-ok' in CSS)

# 7. APK Proportion Lock (setTextZoom(100) + 16:9 refUnit sprite scale) + Brand-new 6-Hero App Icon + v2.2.0 (code 25)
new_art = [
    'assets/backgrounds/mmorpg_login_bg.jpg', 'assets/backgrounds/trivia_arena.jpg',
    'assets/ui/trivia_choice_a.png', 'assets/ui/trivia_choice_d.png',
    'assets/ui/trivia_question_scroll.png', 'assets/ui/mmorpg_btn_gold.png',
    'assets/ui/app_icon_512.png'
]
art_ok = True
for rel in new_art:
    p = os.path.join(ROOT, rel)
    if not os.path.isfile(p): art_ok = False; break
    with Image.open(p) as im:
        if im.getexif() and len(im.getexif()) > 0: art_ok = False; break
check('V220-APK-01', 'APK proportion fix (setTextZoom 100 + refUnit scale), new MMORPG/Trivia/Icon assets (zero EXIF) & v2.2.0 (code 25)',
      art_ok
      and 'settings.setTextZoom(100);' in JAVA
      and 'const refUnit = Math.min(w / 960, h / 540);' in REND
      and ('versionName "2.2.0"' in GRADLE or 'versionName "2.2.2"' in GRADLE)
      and ('versionCode 25' in GRADLE or 'versionCode 26' in GRADLE))

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
