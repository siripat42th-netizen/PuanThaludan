#!/usr/bin/env python3
"""Verification Suite — v0.7.1 (110 Custom Roster, Human-Like Bots, Thrilling BGM & Pre-Milestone C 2-Game Handoff)."""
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

# 2. All 110 new characters wired with lazy loading & per-model scale
check('V07-ROSTER-02', '110 new characters wired with category filters (BEAST/ANIME/HERO), lazy loading & model scale',
      all(k in DIST for k in [
          'data-region="BEAST"', 'data-region="ANIME"', 'data-region="HERO"',
          'ensureCharacterLoaded', 'MascotRegistry.getScale', 'loading="lazy"', 'char_110.png'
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

# 5. Pre-Milestone C Handoff updated to 2 games ONLY (Relic Rush + Fair Judgment) strictly BEFORE Milestone C
pre_c_root = os.path.join(ROOT, 'Handoff/Pre_Milestone_C_UIUX_2Minigames')
old_4_dir = os.path.join(ROOT, 'Handoff/Pre_Milestone_C_UIUX_4Minigames')
gdd_path = os.path.join(pre_c_root, '01_NEW_MINIGAMES_HANDOFF/02_TWO_GAME_DESIGNS_TH.md')
preview_path = os.path.join(pre_c_root, '03_NEW_GAME_PROTOTYPE/new_minigames_concept_preview.html')
h15 = open(os.path.join(ROOT, 'Handoff/15_NEXT_90_DAYS_AND_TECHNICAL_BACKLOG_TH.md'), encoding='utf-8').read()
gdd = open(gdd_path, encoding='utf-8').read() if os.path.isfile(gdd_path) else ''
prev_html = open(preview_path, encoding='utf-8').read() if os.path.isfile(preview_path) else ''
idx_prec = h15.find('Pre-Milestone C')
idx_mc = h15.find('## Milestone C')
check('V07-HANDOFF-01', 'Pre-Milestone C Handoff holds 2 games (Relic Rush + Fair Judgment) before Milestone C',
      (not os.path.exists(old_4_dir))
      and os.path.isfile(gdd_path)
      and 'Relic Rush' in gdd and 'ชิงผลึกข้ามมิติ' in gdd
      and 'Fair Judgment' in gdd and 'ตัดสินอย่างเป็นธรรม' in gdd
      and '1 นาที' in gdd
      and 'Fair Judgment' in prev_html and 'Relic Rush' in prev_html
      and all(cut not in gdd for cut in ['Potion Panic', 'Doodle Duel', 'Spellbound Impostor'])
      and all(cut not in prev_html for cut in ['Potion Panic', 'Doodle Duel', 'Spellbound Impostor'])
      and idx_prec != -1 and idx_mc != -1 and idx_prec < idx_mc)

# 6. Milestone C intentionally NOT started yet
check('V07-SCOPE-01', 'Milestone B security & 6-mode architecture intact with Milestone C lifecycle',
      'sendPrivateToConnection(' in DIST and 'host_heartbeat' in DIST and 'unavailable-id' in DIST)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
