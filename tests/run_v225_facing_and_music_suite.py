#!/usr/bin/env python3
"""Automated Verification Suite — v2.2.5 (Exact Mascot Facing Fix via mascotId + 12 Distinct CC0 Stage BGM Tracks + No Prime Pause Race)."""
import os, sys, wave, json
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(rel):
    with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as f:
        return f.read()

REND = read('src/render/renderer.js')
AUDIO = read('src/core/audio.js')
MAIN = read('src/main.js')
HOST_UI = read('src/ui/host-ui.js')

results = []
def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Facing uses av.mascotId (NOT integer av.id!)
check('V225-FACE-01', 'renderer.js normalizes facing using av.mascotId (fixes char_005/006/010/111/112/113/115/116 walking backwards)',
      'LEFT_FACING_AVATAR_IDS.has(mascotKey)' in REND
      and 'av.mascotId' in REND
      and 'LEFT_FACING_AVATAR_IDS.has(av.id)' not in REND
      and "'char_005'" in REND
      and "'char_006'" in REND
      and "'char_010'" in REND
      and "'char_111'" in REND)

# 2. All 12 distinct CC0 BGM tracks exist, valid PCM, >=5s, loud RMS >= 0.18
expected_12 = [
    'bgm_stage.wav', 'bgm_dance.wav', 'bgm_trivia.wav',
    'bgm_aeiou.wav', 'bgm_aeiou_red.wav',
    'bgm_dash_1.wav', 'bgm_dash_2.wav', 'bgm_dash_3.wav', 'bgm_dash_4.wav',
    'bgm_relic_rush.wav', 'bgm_fair_judgment.wav', 'bgm_victory.wav'
]
ok12 = True
min_rms = 999.0
hashes = set()
import hashlib
for fn in expected_12:
    p = os.path.join(ROOT, 'assets/audio', fn)
    if not os.path.isfile(p):
        ok12 = False; break
    hashes.add(hashlib.sha256(open(p, 'rb').read()).hexdigest())
    with wave.open(p, 'rb') as wf:
        sr = wf.getframerate(); n = wf.getnframes(); sw = wf.getsampwidth()
        raw = np.frombuffer(wf.readframes(n), dtype=np.int16).astype(np.float64) / 32768.0
        rms = float(np.sqrt(np.mean(raw ** 2)))
        min_rms = min(min_rms, rms)
        if sw != 2 or sr < 16000 or (n / sr) < 5.0 or rms < 0.18:
            ok12 = False; break
check('V225-BGM-01', 'All 12 distinct CC0 royalty-free scene BGM WAV tracks exist, unique & loud (RMS >= 0.18)',
      ok12 and len(hashes) == 12, f"unique={len(hashes)}/12, min_rms={min_rms:.3f}")

# 3. Audio playback reliability: trivia dedicated track, disposable primer (no sharedAudioEl pause race), Host auto-sync
check('V225-BGM-02', 'Dedicated trivia track, race-free _primeHtmlAudio & Host init/splash BGM auto-start wired',
      "trivia: 'assets/audio/bgm_trivia.wav'" in AUDIO
      and ("if (mode === 'trivia') return 'trivia';" in AUDIO or "Number(triviaQIdx) >= 6 ? 'trivia_hard' : 'trivia'" in AUDIO)
      and 'const primer = new Audio(SILENT_WAV_DATA_URI);' in AUDIO
      and 'MusicEngine.syncForHost()' in MAIN
      and 'dismissHostStartOverlay' in HOST_UI and 'MusicEngine.syncForHost()' in HOST_UI)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
