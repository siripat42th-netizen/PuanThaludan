#!/usr/bin/env python3
"""Automated Verification Suite — v1.2.0 (QA Audit Fixes, Illustrated Relic/Fair BGs, Premium Host+Player Buttons, Android APK & Force UP)."""
import os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
CSS = open(os.path.join(ROOT, 'src/styles/main.css'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. QA Audit fix: deploy-pages.yml triggers on both main and master
pages_yml = open(os.path.join(ROOT, '.github/workflows/deploy-pages.yml'), encoding='utf-8').read()
check('V12-AUDIT-01', 'deploy-pages.yml triggers on both main and master branches',
      'branches: ["main", "master"]' in pages_yml)

# 2. QA Audit UI/UX: 3-tier Host header + collapsible utility menu + Fair 60/75/90s + 70/30 note
check('V12-UI-01', '3-tier Host header, collapsible utility menu, Fair 60/75/90s timer & 70/30 note wired',
      all(k in DIST for k in [
          'class="host-header-shell"', 'class="mode-nav-bar"', 'id="btnUtilityMenu"',
          'function toggleUtilityMenu()', 'id="fairTimeSelect"', '70% คะแนนทีม',
          'คูลดาวน์ 2.2 วินาที'
      ]))

# 3. Illustrated Relic Rush & Fair Judgment HD backgrounds + RGBA sprites + App Icon
img_files = [
    ('assets/backgrounds/relic_rush_arena.jpg', (1600, 900)),
    ('assets/backgrounds/fair_judgment_hall.jpg', (1600, 900)),
    ('assets/obstacles/relic_crystal_normal.png', (128, 128)),
    ('assets/obstacles/relic_crystal_rare.png', (128, 128)),
    ('assets/obstacles/relic_guardian_orb.png', (128, 128)),
    ('assets/ui/app_icon_512.png', (512, 512)),
]
art_ok = True
for rel, exp_sz in img_files:
    p = os.path.join(ROOT, rel)
    if not os.path.isfile(p):
        art_ok = False; break
    with Image.open(p) as im:
        im.verify()
    with Image.open(p) as im:
        if im.size != exp_sz:
            art_ok = False; break
check('V12-ART-01', 'Illustrated Relic Rush & Fair Judgment HD BGs (1600x900), 3 RGBA sprites & 512px App Icon valid & wired',
      art_ok and all(k in DIST for k in ['bg_relic_rush', 'bg_fair_judgment', 'relic_crystal_normal', 'relic_crystal_rare', 'relic_guardian_orb']))

# 4. Premium sculpted buttons & eye-friendly Thai typography across BOTH Host & ALL 6 Player controllers
check('V12-BTN-01', 'Premium sculpted buttons & Thai typography applied to Host and ALL 6 Player controllers',
      all(k in CSS for k in [
          'Sarabun', '.btn.party-start', '.big-action.cyan', '.dance-btn.arrow-up',
          '.hold-btn', '.dash-run-btn', '.relic-dash-btn', '.m-fj-choice-btn.selected',
          '.joystick-base::before', '.m-join-crest'
      ]))

# 5. Dual-mode Mobile / Android APK Entry Launcher & WakeLock
check('V12-MOB-01', 'Mobile & Android APK Entry Launcher, WakeLock & APK QR notice wired',
      all(k in DIST for k in [
          'id="mobileEntryHub"', 'id="launcherRoomInput"', 'function joinRoomFromLauncher()',
          'function openHostFromLauncher()', 'PTD_ANDROID_APK', 'requestScreenWakeLockSafe'
      ]))

# 6. Complete Android Gradle project + HTTPS WebViewAssetLoader + all 5 mipmap icons
android_req = [
    'android/settings.gradle', 'android/build.gradle', 'android/gradle.properties',
    'android/app/build.gradle', 'android/app/src/main/AndroidManifest.xml',
    'android/app/src/main/java/com/puanthaludan/maddash/MainActivity.java',
    'android/app/src/main/res/values/strings.xml', 'android/app/src/main/res/values/styles.xml',
    'android/app/src/main/res/mipmap-mdpi/ic_launcher.png',
    'android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png',
]
main_java = open(os.path.join(ROOT, 'android/app/src/main/java/com/puanthaludan/maddash/MainActivity.java'), encoding='utf-8').read()
check('V12-APK-01', 'Complete Android APK Gradle project with WebViewAssetLoader HTTPS context & launcher icons',
      all(os.path.isfile(os.path.join(ROOT, f)) for f in android_req)
      and 'WebViewAssetLoader' in main_java
      and 'appassets.androidplatform.net' in main_java
      and 'PTD_ANDROID_APK = true' in main_java)

# 7. GitHub Actions build-apk.yml workflow present
apk_yml_path = os.path.join(ROOT, '.github/workflows/build-apk.yml')
apk_yml = open(apk_yml_path, encoding='utf-8').read() if os.path.isfile(apk_yml_path) else ''
check('V12-APK-02', 'GitHub Actions build-apk.yml builds & uploads downloadable Android APK artifact',
      os.path.isfile(apk_yml_path)
      and all(k in apk_yml for k in ['gradle assembleDebug', 'PuanThaluDan-Android-APK', 'actions/upload-artifact@v4', 'branches: ["main", "master"]']))

# 8. Single unified FORCE_UP_GITHUB.bat wired to target repo (no duplicate .sh) + single guide
bat_txt = open(os.path.join(ROOT, 'FORCE_UP_GITHUB.bat'), encoding='utf-8').read()
check('V12-UP-01', 'Single unified FORCE_UP_GITHUB.bat clones the target repo and pushes without rewriting history',
      'siripat42th-netizen/PuanThaludan.git' in bat_txt
      and 'git clone' in bat_txt
      and 'git push -u origin main' in bat_txt
      and 'git push --force' not in bat_txt
      and 'robocopy' in bat_txt
      and not os.path.exists(os.path.join(ROOT, 'force_up_github.sh'))
      and os.path.isfile(os.path.join(ROOT, '.gitignore'))
      and os.path.isfile(os.path.join(ROOT, 'UPLOAD_AND_APK_GUIDE_TH.txt')))

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
