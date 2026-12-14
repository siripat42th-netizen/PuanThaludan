#!/usr/bin/env python3
"""Verification Suite for v0.4.0+ — 52 Current Characters, Skill/Persona Bots, Per-Stage BGM, Real-Time Mobile Stage."""
import os, json, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

bodies_ok = True
ports_ok = True
for i in range(1, 53):
    bp = os.path.join(ROOT, f'assets/mascots/char_{i:03d}.png')
    pp = os.path.join(ROOT, f'assets/mascots/portraits/char_{i:03d}.png')
    if not os.path.isfile(bp): bodies_ok = False; break
    im_b = Image.open(bp)
    if im_b.size != (200, 224) or im_b.mode != 'RGBA': bodies_ok = False; break
    if not os.path.isfile(pp): ports_ok = False; break
    im_p = Image.open(pp)
    if im_p.size != (128, 128) or im_p.mode != 'RGBA': ports_ok = False; break

check('V04-HERO-01', 'All 52 custom full-body RGBA PNGs (200x224) present', bodies_ok)
check('V04-HERO-02', 'All 52 custom portrait RGBA PNGs (128x128) present', ports_ok)

manifest = json.load(open(os.path.join(ROOT, 'assets/mascots/manifest.json'), 'r', encoding='utf-8'))
check('V04-HERO-03', 'Manifest registers all 52 current characters (12 BEAST + 12 ANIME + 22 HERO)',
      len(manifest.get('mascots', [])) == 52
      and sum(1 for m in manifest['mascots'] if m.get('region') == 'BEAST') == 12
      and sum(1 for m in manifest['mascots'] if m.get('region') == 'ANIME') == 12
      and sum(1 for m in manifest['mascots'] if m.get('region') == 'HERO') == 22,
      f"total={len(manifest.get('mascots', []))}")

check('V04-BOT-01', 'Bot difficulty catalog (easy/medium/hard) & controls present',
      all(k in DIST for k in ['BOT_DIFFICULTIES', 'botDifficultySelect', 'botCountSelect', 'addConfiguredBots', 'setBotDifficulty', 'getBotProfile']))

bgm_keys = ['stage:', 'dance:', 'aeiou:', 'aeiou_red:', 'dash_1:', 'dash_2:', 'dash_3:', 'dash_4:', 'dash_5:', 'dash_6:', 'dash_7:', 'dash_8:', 'victory:']
check('V04-BGM-01', 'Enhanced BGM tracks for active modes & all 8 Dash stages + toggle',
      all(k in DIST for k in bgm_keys) and 'const MusicEngine =' in DIST and 'function toggleMusic()' in DIST)

live_tokens = ['buildLiveFramePayload', 'broadcastLiveFrameNow', 'broadcastLiveFrameTick', 'renderWorldToCanvas', 'mLiveCanvas', 'mLiveStageWrap', 'onLiveFrame', 'decodeLiveFrame']
check('V04-LIVE-01', 'Real-time live stage streaming & mobile live canvas renderer present',
      all(k in DIST for k in live_tokens))

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
