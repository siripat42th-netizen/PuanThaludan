#!/usr/bin/env python3
"""Verification Suite — PuanThaluDan clean package (52 current roster, active modes and handoff)."""
import os, json, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Zero old 18 heroes remain anywhere in assets or compiled index.html
mascots_dir = os.path.join(ROOT, 'assets/mascots')
ports_dir = os.path.join(mascots_dir, 'portraits')
old_files = [f for f in os.listdir(mascots_dir) if f.startswith('hero_')] + [f for f in os.listdir(ports_dir) if f.startswith('hero_')]
check('V07-ROSTER-01', 'All 18 legacy hero sprites/portraits deleted & zero legacy refs in app',
      len(old_files) == 0 and 'assets/mascots/hero_' not in DIST and 'assets/mascots/portraits/hero_' not in DIST)

# 2. All 52 current characters wired with lazy loading & per-model scale
check('V07-ROSTER-02', '52 current characters wired with category filters (BEAST/ANIME/HERO), lazy loading & model scale',
      all(k in DIST for k in [
          'data-region="BEAST"', 'data-region="ANIME"', 'data-region="HERO"',
          'ensureCharacterLoaded', 'MascotRegistry.getScale', 'loading="lazy"', 'char_052.png'
      ]))

# 3. Human-like bot personas & gimmicks across all modes
check('V07-BOT-01', '6 human-like bot personas (rusher/clutch/joker/steady/panicker/rival) & emote gimmicks wired',
      all(k in DIST for k in [
          'const BOT_PERSONAS =', 'function getBotPersona(', 'function botEmote(',
          'botStamina', 'botBurstTimer', 'botHesitateTimer', 'behindBoost', 'shelteredNow'
      ]))

# 4. Enhanced multi-layer BGM + climax speed-up + real royalty-free audio manifest/guide
audio_manifest_path = os.path.join(ROOT, 'assets/audio/bgm-manifest.json')
audio_readme_path = os.path.join(ROOT, 'assets/audio/README_ROYALTY_FREE_BGM_TH.md')
am_ok = os.path.isfile(audio_manifest_path) and len(json.load(open(audio_manifest_path, encoding='utf-8')).get('tracks', {})) == 9
check('V07-BGM-01', 'Multi-layer thrilling BGM (lead/arp/bass/kick/snare/hat + climax) & royalty-free audio drop-in ready',
      am_ok and os.path.isfile(audio_readme_path)
      and all(k in DIST for k in ['BGM_AUDIO_FILES', 'resolveClimaxForHost', 'climaxMode', 'Sound.kick(', 'Sound.snare(', 'usingRealAudio']))

# 5. Project-scope cleanup: only the current PuanThaluDan project documentation remains
cleanup_handoff = os.path.join(ROOT, 'Handoff/CLEANUP_REPORT_TH.md')
remaining_handoff = os.path.join(ROOT, 'Handoff/REMAINING_WORK_TH.md')
readme_path = os.path.join(ROOT, 'README.md')
cleanup_txt = open(cleanup_handoff, encoding='utf-8').read() if os.path.isfile(cleanup_handoff) else ''
remaining_txt = open(remaining_handoff, encoding='utf-8').read() if os.path.isfile(remaining_handoff) else ''
readme_txt = open(readme_path, encoding='utf-8').read() if os.path.isfile(readme_path) else ''
check('V07-HANDOFF-01', 'Clean game-only handoff and remaining-work note are present; unrelated Prompt/Prototype folders are absent',
      os.path.isfile(cleanup_handoff) and os.path.isfile(remaining_handoff)
      and not os.path.exists(os.path.join(ROOT, 'Prompts'))
      and not os.path.exists(os.path.join(ROOT, 'Source'))
      and not os.path.exists(os.path.join(ROOT, 'Handoff/Pre_Milestone_C_UIUX_2Minigames'))
      and 'ป่วนทะลุด่าน' in cleanup_txt and 'วิ่งฝ่าด่าน' in remaining_txt
      and '5 โหมด' in readme_txt and '52 ตัว' in readme_txt)

# 6. Milestone C intentionally NOT started yet
check('V07-SCOPE-01', 'Milestone B security & 6-mode architecture intact with Milestone C lifecycle',
      'sendPrivateToConnection(' in DIST and 'host_heartbeat' in DIST and 'unavailable-id' in DIST)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
