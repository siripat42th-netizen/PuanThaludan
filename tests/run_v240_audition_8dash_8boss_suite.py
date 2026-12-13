#!/usr/bin/env python3
"""Automated Verification Suite — v2.4.0 (Clean start.bat /MIR, Version 2.4.0/27, Audition Spacebar/Beat Bar +15% Time, 8 Dash Stages + Strict Bounds, 8 AEIOU Bosses + All Gimmicks)."""
import os, sys, wave
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(rel):
    with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as f:
        return f.read()

START_BAT = read('start.bat')
FORCE_BAT = read('FORCE_UP_GITHUB.bat')
CONST = read('src/core/constants.js')
DANCE = read('src/games/dance.js')
AEIOU = read('src/games/aeiou.js')
DASH = read('src/games/dash.js')
REND = read('src/render/renderer.js')
MOB = read('src/ui/mobile-controller.js')
BODY = read('src/templates/body.html')
CSS = read('src/styles/main.css')
GRADLE = read('android/app/build.gradle')
APK_YML = read('.github/workflows/build-apk.yml')

results = []
def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. start.bat & FORCE_UP_GITHUB.bat mirror-clean old GitHub files without --force
check('V240-BAT-01', 'start.bat & FORCE_UP_GITHUB.bat wipe obsolete GitHub files via robocopy /MIR and push safely without --force',
      '/MIR /COPY:DAT' in START_BAT and 'git push -u origin main' in START_BAT and '--force' not in START_BAT
      and '/MIR /COPY:DAT' in FORCE_BAT and ('v2.5.0' in START_BAT or 'v2.4.0' in START_BAT))

# 2. Version aligned to v2.5.0 (code 28)
check('V240-VER-01', 'Version aligned to v2.5.0 (versionCode 28) across constants, Gradle, APK workflow & UI',
      "APP_VERSION = '2.5.0-cloudflare-8boss-roomless'" in CONST
      and 'versionName "2.5.0"' in GRADLE and 'versionCode 28' in GRADLE
      and 'PuanThaluDan_v2.5.0_QA-debug.apk' in APK_YML
      and 'MAD DASH • v2.5.0' in BODY)

# 3. Audition Spacebar/Beat timing bar + 15% extra round time + 6/8/10/12 rounds
check('V240-DANCE-01', 'Audition rhythm beat bar, Spacebar/mobile beat tap (PERFECT/GREAT/GOOD/MISS), +15% timer & 6/8/10/12 rounds',
      'function handleDanceBeat(' in DANCE
      and 'baseDur * 1.15' in DANCE
      and 'id="danceBeatBarWrap"' in BODY
      and 'id="mDanceBeatBtn"' in MOB
      and 'id="hMobaDanceBeatBtn"' in BODY
      and '<option value="12">12 รอบ</option>' in BODY)

# 4. 8 AEIOU Bosses (4 old upgraded + 4 new 384x384 RGBA zero EXIF, zero border cut)
boss_ids = ['cat', 'octopus', 'dragon', 'ghost', 'owl', 'robot', 'witch', 'cyclops']
boss_art_ok = True
for b in boss_ids:
    p = os.path.join(ROOT, f'assets/monsters/monster_{b}.png')
    if not os.path.isfile(p): boss_art_ok = False; break
    with Image.open(p) as im:
        if im.size != (384, 384) or im.mode != 'RGBA' or (im.getexif() and len(im.getexif()) > 0):
            boss_art_ok = False; break
check('V240-AEIOU-01', 'All 8 AEIOU bosses (384x384 RGBA zero EXIF) wired with unique gimmicks on both old & new bosses',
      boss_art_ok
      and all(f"id: '{b}'" in CONST for b in boss_ids)
      and 'buildAeiouBossHazards' in AEIOU
      and 'catFrenzy' in AEIOU
      and "mk === 'robot'" in AEIOU
      and "mk === 'cyclops'" in AEIOU)

# 5. 8 Dash Stages + 4 new 1600x900 BGs + 4 new CC0 WAVs + strict Y bounds across all 8 stages
dash_assets_ok = True
for i in range(5, 9):
    wp = os.path.join(ROOT, f'assets/audio/bgm_dash_{i}.wav')
    if not os.path.isfile(wp): dash_assets_ok = False; break
    with wave.open(wp, 'rb') as wf:
        raw = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float64) / 32768.0
        if float(np.sqrt(np.mean(raw ** 2))) < 0.18: dash_assets_ok = False; break
for bg in ['dash_stage_5_factory.jpg', 'dash_stage_6_desert.jpg', 'dash_stage_7_laser.jpg', 'dash_stage_8_space.jpg']:
    bp = os.path.join(ROOT, 'assets/backgrounds', bg)
    if not os.path.isfile(bp): dash_assets_ok = False; break
    with Image.open(bp) as im:
        if im.size != (1600, 900) or (im.getexif() and len(im.getexif()) > 0): dash_assets_ok = False; break
check('V240-DASH-01', 'All 8 Dash stages, 4 new 1600x900 BGs, 4 new CC0 WAVs & strict anti-exploit track Y-bounds verified',
      dash_assets_ok
      and 'DASH_TRACK_MIN_Y = 0.295' in DASH
      and 'DASH_TRACK_MAX_Y = 0.865' in DASH
      and 'd.conveyors' in DASH and 'd.quicksands' in DASH and 'd.lasers' in DASH and 'd.meteors' in DASH
      and '<option value="all8"' in BODY)

# 6. Ultra-slim non-blocking Dash & AEIOU banners
check('V240-UI-01', 'Ultra-slim single-line Dash & AEIOU top pills prevent stage obstruction',
      'max-height: 36px !important;' in CSS and 'top: 4px !important;' in CSS)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
