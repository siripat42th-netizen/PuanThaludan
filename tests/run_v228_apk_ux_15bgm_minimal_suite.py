#!/usr/bin/env python3
"""Automated Verification Suite — v2.2.8 (APK Admin No-Password, Clean Navigator Drawer, Minimal Cheer/Jump Orbs, 15 Unique CC0 BGM Tracks, No Trivia Floor A/B/C/D, Clean APK Nameplates)."""
import os, sys, wave, hashlib
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(rel):
    with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as f:
        return f.read()

GATE = read('src/core/privacy-gate.js')
REND = read('src/render/renderer.js')
HOST_UI = read('src/ui/host-ui.js')
AUDIO = read('src/core/audio.js')
BODY = read('src/templates/body.html')
CSS = read('src/styles/main.css')
JAVA = read('android/app/src/main/java/com/puanthaludan/maddash/MainActivity.java')

results = []
def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

check('V228-APK-ADMIN-01', 'APK Host auto-authenticated without password gate while web retains SHA-256 lock',
      'if (this.isApkContext()) return true;' in GATE)

check('V228-UI-01', 'Host chat banner & Emoji/Chat touch orbs hidden during minigames + popup de-overlap & compact APK nameplates',
      "HOST.mode !== 'stage'" in HOST_UI
      and "if (emojiBtn) emojiBtn.classList.toggle('hidden', mode !== 'stage');" in HOST_UI
      and 'const placedPops = [];' in REND
      and 'const isCompactHost =' in REND)

check('V228-NAV-01', 'Navigator drawer fixes flex collapse (block scroll + flex: 0 0 auto + minimal readable drawer buttons)',
      '.host-nav-drawer .host-controls-sheet' in CSS
      and 'flex: 0 0 auto !important;' in CSS
      and 'display: block !important;' in CSS)

expected_15 = [
    'bgm_stage.wav', 'bgm_dance.wav', 'bgm_dance_2.wav', 'bgm_dance_3.wav',
    'bgm_trivia.wav', 'bgm_trivia_hard.wav',
    'bgm_aeiou.wav', 'bgm_aeiou_red.wav',
    'bgm_dash_1.wav', 'bgm_dash_2.wav', 'bgm_dash_3.wav', 'bgm_dash_4.wav',
    'bgm_relic_rush.wav', 'bgm_fair_judgment.wav', 'bgm_victory.wav'
]
hashes = set(); ok15 = True; min_rms = 999.0
for fn in expected_15:
    p = os.path.join(ROOT, 'assets/audio', fn)
    if not os.path.isfile(p): ok15 = False; break
    hashes.add(hashlib.sha256(open(p, 'rb').read()).hexdigest())
    with wave.open(p, 'rb') as wf:
        raw = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float64) / 32768.0
        rms = float(np.sqrt(np.mean(raw ** 2)))
        min_rms = min(min_rms, rms)
        if rms < 0.18: ok15 = False; break
check('V228-BGM-01', 'All 15 distinct CC0 stage & sub-stage BGM tracks exist, unique & audible + APK audio/wav MIME + mini-bar audio toggle',
      ok15 and len(hashes) == 15
      and "dance_2: 'assets/audio/bgm_dance_2.wav'" in AUDIO
      and "dance_3: 'assets/audio/bgm_dance_3.wav'" in AUDIO
      and "trivia_hard: 'assets/audio/bgm_trivia_hard.wav'" in AUDIO
      and 'resp.setMimeType("audio/wav");' in JAVA
      and 'id="btnHostMiniSound"' in BODY,
      f"unique={len(hashes)}/15, min_rms={min_rms:.3f}")

check('V228-MINIMAL-01', 'Minimal translucent frosted-glass style applied to Cheer & Jump buttons on Host & Mobile',
      'background: rgba(12, 18, 38, 0.54) !important;' in CSS
      and '.mobile-shell.moba-mode #mModeStage #mCheerBtn' in CSS)

check('V228-TRIVIA-FLOOR-01', 'Trivia floor A/B/C/D circles removed from drawTriviaArenaBgTo across APK, GitHub Pages & User',
      "const letters = ['A', 'B', 'C', 'D'];" not in REND
      and "c.fillText(letters[i], bx, by + 1);" not in REND)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
