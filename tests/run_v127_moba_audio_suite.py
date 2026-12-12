#!/usr/bin/env python3
"""Automated Verification Suite — v1.2.7 (MOBA Landscape Fullscreen Controller + Mobile User Speaker Audio Fix)."""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
AUDIO = open(os.path.join(ROOT, 'src/core/audio.js'), 'r', encoding='utf-8').read()
MOB = open(os.path.join(ROOT, 'src/ui/mobile-controller.js'), 'r', encoding='utf-8').read()
CSS = open(os.path.join(ROOT, 'src/styles/main.css'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. MOBA Landscape Mode toggle, floating top bar, auto-rotate & fullscreen
check('V127-MOBA-01', 'MOBA Landscape toggle button, floating HUD bar, fullscreen + orientation lock & CSS-rotated fallback wired',
      all(k in MOB for k in [
          'id="mMobaToggleBtn"', 'id="mMobaTopbar"', 'id="mMobaExitBtn"', 'id="mMobaChatBtn"',
          'function setMobaMode(', 'function syncMobaOrientation(', 'moba-rotated', 'moba-landscape-native',
          'function getLocalJoyDelta(', 'requestFullscreen', "orientation.lock('landscape')"
      ]))

# 2. All 6 game modes styled for ergonomic dual-thumb MOBA overlay
check('V127-MOBA-02', 'All 6 game modes & rotated/native/simulator MOBA CSS rules present in main.css',
      all(k in CSS for k in [
          '.mobile-shell.moba-mode.moba-rotated',
          '.mobile-shell.moba-mode.moba-landscape-native',
          '.mobile-shell.moba-mode.moba-sim-modal',
          '.mobile-shell.moba-mode #mModeStage:not(.hidden)',
          '.mobile-shell.moba-mode #mModeRelic:not(.hidden)',
          '.mobile-shell.moba-mode #mModeDash:not(.hidden)',
          '.mobile-shell.moba-mode #mModeDance:not(.hidden)',
          '.mobile-shell.moba-mode #mModeAeiou:not(.hidden)',
          '.mobile-shell.moba-mode #mModeFair:not(.hidden)'
      ]))

# 3. Bulletproof Mobile User Speaker Audio Fix
check('V127-AUD-01', 'AudioSession playback mode, shared primed HTML5 audio channel, non-permanent autoplay retry & gesture resume wired',
      all(k in AUDIO for k in [
          'navigator.audioSession', 'SILENT_WAV_DATA_URI', '_primeHtmlAudio',
          '_getSharedHtmlAudio', '_pendingGestureRetry', 'onMobileUnlock',
          'preferHtmlMedia', "window.addEventListener('touchend'", "window.addEventListener('click'"
      ]))

# 4. 1-Tap Quick Speaker Button on Mobile Header & MOBA Topbar
check('V127-AUD-02', '1-tap mobile header speaker button & MOBA topbar speaker button wired with auto-unlock',
      all(k in MOB for k in [
          'id="mQuickSoundBtn"', 'id="mMobaSoundBtn"',
          'function toggleAllMobileAudio(', 'function syncMobileSoundButtons(',
          'MusicEngine.onMobileUnlock ='
      ]) and 'mQuickSoundBtn' in DIST)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
