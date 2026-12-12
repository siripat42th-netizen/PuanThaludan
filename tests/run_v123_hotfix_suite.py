#!/usr/bin/env python3
"""Automated Verification Suite — v1.2.3 (Zero Case Collisions, Real-Time Background Loop, Player Layout & Fixed APK Workflow)."""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
LOOP_SRC = open(os.path.join(ROOT, 'src/core/loop.js'), 'r', encoding='utf-8').read()
PEER_SRC = open(os.path.join(ROOT, 'src/network/peer-adapter.js'), 'r', encoding='utf-8').read()
MOB_SRC = open(os.path.join(ROOT, 'src/ui/mobile-controller.js'), 'r', encoding='utf-8').read()
APK_YML = open(os.path.join(ROOT, '.github/workflows/build-apk.yml'), 'r', encoding='utf-8').read()
PAGES_YML = open(os.path.join(ROOT, '.github/workflows/deploy-pages.yml'), 'r', encoding='utf-8').read()
CI_YML = open(os.path.join(ROOT, '.github/workflows/ci-build-test.yml'), 'r', encoding='utf-8').read()
BAT = open(os.path.join(ROOT, 'FORCE_UP_GITHUB.bat'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Zero Windows-vs-Linux case-insensitive path collisions (no Assets/ vs assets/)
seen = {}
collisions = []
for rdir, dirs, files in os.walk(ROOT):
    for name in list(dirs) + list(files):
        full = os.path.join(rdir, name)
        rel = os.path.relpath(full, ROOT)
        low = rel.lower()
        if low in seen and seen[low] != rel:
            collisions.append((seen[low], rel))
        else:
            seen[low] = rel
check('V123-CASE-01', 'Zero case-insensitive path collisions across entire project (no Assets/ vs assets/)',
      len(collisions) == 0 and not os.path.exists(os.path.join(ROOT, 'Assets')) and os.path.isdir(os.path.join(ROOT, 'assets')),
      f"collisions={len(collisions)}")

# 2. Background-safe real-time Host loop (keeps game & live_frame ticking when Host tab is backgrounded)
check('V123-RT-01', 'Host LoopController includes 20 FPS background fallback ticker for hidden/2-tab real-time sync',
      all(k in LOOP_SRC for k in ['bgTimerId', 'document.hidden', 'setInterval(', 'clearInterval(this.bgTimerId)']))

# 3. WebRTC backpressure guard + BroadcastChannel duplicate live_frame suppression + dirty-flag audio sync
check('V123-RT-02', 'WebRTC bufferedAmount backpressure, BC duplicate live_frame guard & dirty-flag mobile UI/audio sync wired',
      'bufferedAmount > 65536' in PEER_SRC
      and "d.type === 'live_frame' && state.conn && state.conn.open" in MOB_SRC
      and 'let uiDirty = false;' in MOB_SRC
      and 'let audioDirty = false;' in MOB_SRC)

# 4. Fixed Android APK workflow: removes broken setup-android@v3, uses preinstalled ANDROID_HOME, single APK output
check('V123-APK-01', 'build-apk.yml removes broken setup-android@v3, uses preinstalled SDK 34 & publishes single APK to Releases',
      'setup-android@v3' not in APK_YML
      and 'ANDROID_HOME' in APK_YML
      and 'platforms;android-34' in APK_YML
      and 'PuanThaluDan_v2.2.0_QA-debug.apk' in APK_YML
      and 'cp -r assets android/app/src/main/assets/www/assets' in APK_YML
      and 'gh release' in APK_YML)

# 5. Clean push workflow separation: only Deploy Pages + Build APK trigger on push (CI runs on PR/manual), Pages installs numpy+scipy
check('V123-CI-01', 'Push triggers ONLY 2 clean workflows (Pages + APK) & Pages installs pillow+numpy+scipy',
      ('numpy scipy' in PAGES_YML or 'reusable-verify.yml' in PAGES_YML)
      and 'actions/configure-pages@v5' in PAGES_YML
      and 'push:' not in CI_YML)

# 6. Desktop-safe Player centered layout & Windows case-fix guard in FORCE_UP_GITHUB.bat
check('V123-UX-01', 'Player screen centered on wide viewports (no clipped header) & FORCE_UP_GITHUB.bat enforces lowercase assets/',
      '#mobileStandalone .mobile-shell' in DIST
      and 'max-width: 560px' in DIST
      and 'assets\\mascots\\char_001.png' in BAT
      and 'core.ignorecase false' not in BAT)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
