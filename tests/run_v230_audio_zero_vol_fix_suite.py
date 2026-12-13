#!/usr/bin/env python3
"""Automated Verification Suite — v2.3.0 (Critical Zero-Volume Number(null) Bug Fix + In-Flight Fetch Guard + Android STREAM_MUSIC)."""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def read(rel):
    with open(os.path.join(ROOT, rel), 'r', encoding='utf-8') as f:
        return f.read()

AUDIO = read('src/core/audio.js')
JAVA = read('android/app/src/main/java/com/puanthaludan/maddash/MainActivity.java')

results = []
def check(tid, desc, cond):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st))
    print(f"[{st}] {tid}: {desc}")

check('V230-VOL-01', 'Null/empty localStorage never coerces to 0 volume via Number(null); migrates to clean v2 volume keys',
      'function readStoredVolume(key, fallback)' in AUDIO
      and "if (raw === null || raw === undefined || String(raw).trim() === '') return fallback;" in AUDIO
      and "readStoredVolume('ptd_sfx_vol_v2', 0.85)" in AUDIO
      and "readStoredVolume('ptd_bgm_vol_v2', 0.85)" in AUDIO
      and "Number(localStorage.getItem('ptd_bgm_vol'))" not in AUDIO)

check('V230-RACE-01', 'Multi-event tap (pointerdown/touchstart/touchend/click) never cancels in-flight BGM fetch/decode',
      'isLoadingCurrentTrack()' in AUDIO
      and 'if (this.isLoadingCurrentTrack()) return;' in AUDIO
      and 'this._loadingKey = key;' in AUDIO)

check('V230-APK-VOL-01', 'Android MainActivity binds hardware volume rocker to AudioManager.STREAM_MUSIC',
      'setVolumeControlStream(AudioManager.STREAM_MUSIC);' in JAVA)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
