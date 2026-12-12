#!/usr/bin/env python3
"""v2.2.9 Audio Recovery Regression — media-decoder fallback and runtime probe."""
import os, sys, re, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO_PATH = os.path.join(ROOT, 'src/core/audio.js')
AUDIO = open(AUDIO_PATH, encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    status = 'PASS' if cond else 'FAIL'
    results.append(status)
    print(f'[{status}] {tid}: {desc}' + (f' ({detail})' if detail else ''))

# Regression: no-context / no-gain path must try an actual media element first.
block_start = AUDIO.index('_playDecodedBuffer(key, audioBuf, gen)')
block_end = AUDIO.index('_playHtmlAudioFallback(key, src, gen)', block_start)
block = AUDIO[block_start:block_end]
check('V229-AUD-01', 'Missing AudioContext or music gain falls back to HTMLMediaElement before synth',
      'if (!ctx || !mGain)' in block and 'this._playHtmlAudioFallback(key, BGM_AUDIO_FILES[key], gen);' in block)

check('V229-AUD-02', 'AudioContext resume rejection no longer skips HTML media fallback on APK',
      ').catch(() =>' in block and 'this._playHtmlAudioFallback(key, BGM_AUDIO_FILES[key], gen);' in block
      and 'if (!this._isApkEnv()) this._playHtmlAudioFallback' not in block
      and 'else this._startSynthLoop();' not in block)

check('V229-AUD-03', 'BufferSource launch failure uses media fallback',
      'catch (e) {\n        // Try the platform media decoder' in block
      and 'this._playHtmlAudioFallback(key, BGM_AUDIO_FILES[key], gen);' in block)

check('V229-AUD-04', 'Runtime diagnostic probe reports context, volume, active playback and HTML media errors',
      'window.PTD_AUDIO_DIAGNOSTICS = function ()' in AUDIO
      and all(k in AUDIO for k in ['audioContextState:', 'musicVolume:', 'sfxVolume:', 'errorCode:', 'pendingGestureRetry:']))

expected = [
    'bgm_stage.wav', 'bgm_dance.wav', 'bgm_dance_2.wav', 'bgm_dance_3.wav',
    'bgm_trivia.wav', 'bgm_trivia_hard.wav', 'bgm_aeiou.wav', 'bgm_aeiou_red.wav',
    'bgm_dash_1.wav', 'bgm_dash_2.wav', 'bgm_dash_3.wav', 'bgm_dash_4.wav',
    'bgm_relic_rush.wav', 'bgm_fair_judgment.wav', 'bgm_victory.wav'
]
valid = True
for name in expected:
    path = os.path.join(ROOT, 'assets/audio', name)
    try:
        with wave.open(path, 'rb') as wf:
            data = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float64) / 32768.0
            if wf.getsampwidth() != 2 or wf.getframerate() < 16000 or len(data) == 0 or np.sqrt(np.mean(data ** 2)) < 0.05:
                valid = False
    except Exception:
        valid = False
check('V229-AUD-05', 'All 15 bundled BGM WAVs remain valid and contain audible PCM samples', valid,
      f'checked={len(expected)}')

failed = results.count('FAIL')
print(f'\nSUMMARY: {len(results)-failed} PASS, {failed} FAIL')
sys.exit(1 if failed else 0)
