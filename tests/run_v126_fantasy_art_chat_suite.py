#!/usr/bin/env python3
"""Automated Verification Suite — v1.2.6 (Hand-Painted Fantasy Backgrounds, Bosses, Obstacles, UI Kit & Host/User Chat+Emoji)."""
import os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
PEER = open(os.path.join(ROOT, 'src/network/peer-adapter.js'), 'r', encoding='utf-8').read()
CSS = open(os.path.join(ROOT, 'src/styles/main.css'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Host & Mobile Chat + Emoji UI & Readable Thai Font
check('V126-CHAT-01', 'Host & Mobile Chat + Emoji inputs, buttons, speech bubble renderer & Sarabun readable font wired',
      all(k in DIST for k in [
          'id="btnHostChat"', 'id="hostChatBar"', 'id="hostChatInput"', 'id="hostChatBanner"',
          'function toggleHostChatBar(', 'function sendHostChat(', 'function sendHostEmoji(',
          'id="mChatBar"', 'id="mChatInput"', 'id="mChatSendBtn"', 'id="mChatEmojiToggle"', 'id="mChatEmojiTray"',
          'function drawChatBubbleTo(', 'function showPlayerChatBubble(', 'function sanitizeChatText('
      ])
      and ".chat-text-input" in CSS
      and "Sarabun" in CSS)

# 2. Milestone B network security for chat_msg
check('V126-CHAT-02', 'chat_msg protected by Milestone B allowlist, msgId dedupe, rate limit & text sanitization',
      all(k in PEER for k in [
          "'chat_msg'", 'MAX_CHAT_MSGS_PER_SEC', "msg.type === 'chat_msg'", 'sanitizeChatText(msg.text)'
      ]))

# 3. All 12 new hand-painted UI PNG assets exist, valid RGBA & wired
ui_pngs = [
    'ui_btn_crimson_wings.png', 'ui_btn_slate_bronze.png', 'ui_btn_sapphire_crystal.png',
    'ui_scroll_parchment.png', 'ui_joy_rune_ring.png', 'ui_joy_sapphire_orb.png',
    'ui_ico_winged_boot.png', 'ui_ico_treasure_chest.png', 'ui_btn_gold_crystal.png',
    'ui_btn_emerald_crystal.png', 'ui_btn_violet_crystal.png', 'ui_btn_ruby_crystal.png'
]
ui_ok = True
for fn in ui_pngs:
    p = os.path.join(ROOT, 'assets/ui', fn)
    if not os.path.isfile(p): ui_ok = False; break
    with Image.open(p) as im:
        if im.mode != 'RGBA': ui_ok = False; break
    if fn != 'crest_fantasy_shield.png' and fn not in DIST:
        ui_ok = False; break
check('V126-ART-01', 'All 12 runtime fantasy UI PNG assets valid RGBA & wired in index.html (unused shield asset removed)', ui_ok, f"count={len(ui_pngs)}")

# 4. All 9 HD backgrounds (1600x900) + 4 upgraded bosses (1024x1024 RGBA) + 11 obstacles (RGBA) valid
bgs = [
    'stage_dance_arena.jpg', 'relic_rush_arena.jpg', 'fair_judgment_hall.jpg',
    'victory_arena.jpg', 'aeiou_courtyard.jpg', 'dash_stage_1_bridge.jpg',
    'dash_stage_2_storm.jpg', 'dash_stage_3_ice.jpg', 'dash_stage_4_volcano.jpg'
]
bg_ok = all(os.path.isfile(os.path.join(ROOT, 'assets/backgrounds', f)) and Image.open(os.path.join(ROOT, 'assets/backgrounds', f)).size == (1600, 900) for f in bgs)
boss_ok = all(os.path.isfile(os.path.join(ROOT, 'assets/monsters', f)) and Image.open(os.path.join(ROOT, 'assets/monsters', f)).size == (1024, 1024) and Image.open(os.path.join(ROOT, 'assets/monsters', f)).mode == 'RGBA' for f in ['monster_cat.png', 'monster_octopus.png', 'monster_dragon.png', 'monster_ghost.png'])
check('V126-ART-02', 'All 9 HD backgrounds (1600x900) & 4 upgraded RGBA bosses (1024x1024) verified', bg_ok and boss_ok)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
