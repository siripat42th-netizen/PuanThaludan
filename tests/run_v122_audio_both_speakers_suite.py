#!/usr/bin/env python3
"""Automated Verification Suite — v1.2.2 (11 CC0 Royalty-Free Stage BGM WAVs + Host & User Speaker Audio)."""
import os, sys, wave, json
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
AUDIO_SRC = open(os.path.join(ROOT, 'src/core/audio.js'), 'r', encoding='utf-8').read()
MOB_SRC = open(os.path.join(ROOT, 'src/ui/mobile-controller.js'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

expected_wavs = [
    'bgm_stage.wav', 'bgm_dance.wav', 'bgm_aeiou.wav', 'bgm_aeiou_red.wav',
    'bgm_dash_1.wav', 'bgm_dash_2.wav', 'bgm_dash_3.wav', 'bgm_dash_4.wav',
    'bgm_relic_rush.wav', 'bgm_fair_judgment.wav', 'bgm_victory.wav'
]
wav_ok = True
min_rms = 999.0
for fn in expected_wavs:
    p = os.path.join(ROOT, 'assets/audio', fn)
    if not os.path.isfile(p):
        wav_ok = False; break
    with wave.open(p, 'rb') as wf:
        sr = wf.getframerate()
        n = wf.getnframes()
        sw = wf.getsampwidth()
        dur = n / float(sr)
        raw = np.frombuffer(wf.readframes(n), dtype=np.int16).astype(np.float64) / 32768.0
        rms = float(np.sqrt(np.mean(raw ** 2)))
        min_rms = min(min_rms, rms)
        if sw != 2 or sr < 16000 or dur < 5.0 or rms < 0.05:
            wav_ok = False; break
check('V122-AUD-01', 'All 11 CC0 royalty-free stage BGM WAV files exist, valid PCM, >=5s & audible RMS',
      wav_ok, f"files={len(expected_wavs)}, min_rms={min_rms:.3f}")

manifest = json.load(open(os.path.join(ROOT, 'assets/audio/bgm-manifest.json'), encoding='utf-8'))
m_files = [v['file'] for v in manifest.get('tracks', {}).values()] + [v['file'] for v in manifest.get('extraTracks', {}).values()]
check('V122-AUD-02', 'bgm-manifest.json & BGM_AUDIO_FILES map all 11 CC0 WAV tracks',
      len(m_files) == 11
      and all(f.endswith('.wav') and f in AUDIO_SRC for f in m_files)
      and 'CC0' in manifest.get('license', ''))

check('V122-AUD-03', 'Web Audio gapless BufferSource engine, silent iOS/Android unlock & continuous gesture resume wired',
      all(k in AUDIO_SRC for k in [
          'decodeAudioData', 'createBufferSource', 'getMusicGain',
          '_silentUnlocked', "window.addEventListener('touchstart'",
          "document.addEventListener('visibilitychange'", '_playDecodedBuffer'
      ]))

check('V122-AUD-04', 'Host syncs all 11 tracks & broadcasts climax state to User phones',
      'MusicEngine.syncForHost()' in DIST
      and 'climax: (typeof MusicEngine' in DIST
      and 'MusicEngine.setTrack(key, Boolean(state.climaxMode))' in MOB_SRC)

check('V122-AUD-05', 'User mobile/APK speaker plays synced BGM + SFX for all 6 modes with synchronous Join unlock & SFX toggle',
      all(k in MOB_SRC for k in [
          'function playUserSfx(', 'id="mSfxBtn"', 'mobileSfxOn',
          "playUserSfx('jump')", "playUserSfx('perfect')", "playUserSfx('hit')",
          "playUserSfx('warn')", "playUserSfx('blast')", "playUserSfx('win')",
          "playUserSfx('dash')", "playUserSfx('tap')", "playUserSfx('miss')",
          "MusicEngine.unlock(); playUserSfx('hit');"
      ]))

java_src = open(os.path.join(ROOT, 'android/app/src/main/java/com/puanthaludan/maddash/MainActivity.java'), encoding='utf-8').read()
check('V122-AUD-06', 'Android WebView enables media playback & Web Audio over HTTPS asset origin',
      'setMediaPlaybackRequiresUserGesture(false)' in java_src
      and 'appassets.androidplatform.net' in java_src)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
