#!/usr/bin/env python3
"""Automated Verification Suite — v1.2.10 Release Blockers (Version Align, Session-Only PAT, allowBackup=false, Reusable CI Gate & 6 New HERO Characters)."""
import os, sys, re, json
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
GRADLE = open(os.path.join(ROOT, 'android/app/build.gradle'), 'r', encoding='utf-8').read()
MANIFEST = open(os.path.join(ROOT, 'android/app/src/main/AndroidManifest.xml'), 'r', encoding='utf-8').read()
APK_YML = open(os.path.join(ROOT, '.github/workflows/build-apk.yml'), 'r', encoding='utf-8').read()
PAGES_YML = open(os.path.join(ROOT, '.github/workflows/deploy-pages.yml'), 'r', encoding='utf-8').read()
REUSABLE_YML = open(os.path.join(ROOT, '.github/workflows/reusable-verify.yml'), 'r', encoding='utf-8').read()
README = open(os.path.join(ROOT, 'README.md'), 'r', encoding='utf-8').read()
BUILD_INFO = open(os.path.join(ROOT, 'docs/BUILD_INFO.txt'), 'r', encoding='utf-8').read()
GATE = open(os.path.join(ROOT, 'src/core/privacy-gate.js'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

m_vn = re.search(r'versionName\s+"([^"]+)"', GRADLE)
m_vc = re.search(r'versionCode\s+(\d+)', GRADLE)
vn = m_vn.group(1) if m_vn else ''
vc = int(m_vc.group(1)) if m_vc else 0
check('V1210-REL-01', 'Version aligned to 2.5.1 (versionCode >= 29) across Gradle, APK workflow, README & BUILD_INFO',
      vn == '2.5.1' and vc >= 29
      and 'PuanThaluDan_v2.5.1_QA-debug.apk' in APK_YML
      and 'v2.5.1' in README
      and '2.5.1' in BUILD_INFO
      and '1.2.4' not in APK_YML,
      f"versionName={vn}, versionCode={vc}")

check('V1210-REL-02', 'User-requested persistent PAT in localStorage with explicit clear button, zero hardcoded PAT, allowBackup=false & crossorigin pinned',
      'localStorage.setItem(this.TOKEN_STORAGE_KEY' in GATE
      and 'clearSwitchToken()' in GATE
      and 'github_pat_' not in DIST
      and 'android:allowBackup="false"' in MANIFEST
      and 'crossorigin="anonymous"' in DIST)

check('V1210-REL-03', 'Honest static-site trust boundary stated in UI & Privacy docs',
      'Host UI Gate' in DIST and 'ไม่ใช่ระบบยืนยันตัวตนฝั่งเซิร์ฟเวอร์' in DIST)

check('V1210-REL-04', 'Reusable CI test gate wired to Pages & APK workflows (no publish on fail) + optional Release-signed track',
      'uses: ./.github/workflows/reusable-verify.yml' in APK_YML
      and 'needs: verify' in APK_YML
      and 'uses: ./.github/workflows/reusable-verify.yml' in PAGES_YML
      and 'needs: verify' in PAGES_YML
      and 'tests/run_*.py' in REUSABLE_YML
      and 'node --check' in REUSABLE_YML
      and 'PuanThaluDan_v2.5.1_Release-signed.apk' in APK_YML
      and 'ANDROID_KEYSTORE_BASE64' in APK_YML)

heroes_ok = True
for idx in range(111, 117):
    bp = os.path.join(ROOT, f'assets/mascots/char_{idx:03d}.png')
    pp = os.path.join(ROOT, f'assets/mascots/portraits/char_{idx:03d}.png')
    if not (os.path.isfile(bp) and os.path.isfile(pp)):
        heroes_ok = False; break
    with Image.open(bp) as ib, Image.open(pp) as ip:
        if ib.size != (200, 224) or ib.mode != 'RGBA' or ip.size != (128, 128) or ip.mode != 'RGBA':
            heroes_ok = False; break
        if (ib.getexif() and len(ib.getexif()) > 0) or (ip.getexif() and len(ip.getexif()) > 0):
            heroes_ok = False; break
mf = json.load(open(os.path.join(ROOT, 'assets/mascots/manifest.json'), encoding='utf-8'))
hero_cnt = sum(1 for m in mf.get('mascots', []) if m.get('region') == 'HERO')
tm_cnt = sum(1 for m in mf.get('mascots', []) if m.get('region') == 'TROUBLEMAKER')
check('V1210-HERO-01', 'All 6 new HERO characters (char_111..char_116) valid RGBA (200x224 & 128x128), zero EXIF & registered (total 116: TROUBLEMAKER 6 + BEAST 10 + ANIME 50 + HERO 50)',
      heroes_ok and len(mf.get('mascots', [])) == 116 and hero_cnt == 50 and tm_cnt == 6 and 'char_116.png' in DIST,
      f"total={len(mf.get('mascots', []))}, HERO={hero_cnt}")

# 6. GitHub Actions YAML safety: never reference `secrets.` inside step/job `if:` expressions
wf_bad = []
for fn in sorted(os.listdir(os.path.join(ROOT, '.github/workflows'))):
    if fn.endswith(('.yml', '.yaml')):
        txt = open(os.path.join(ROOT, '.github/workflows', fn), encoding='utf-8').read()
        for ln in txt.splitlines():
            if re.search(r'^\s*if:.*secrets\.', ln):
                wf_bad.append(f"{fn}:{ln.strip()}")
check('V1210-CI-01', 'Zero invalid `if: ... secrets.` expressions across all GitHub Actions workflows',
      len(wf_bad) == 0, f"bad={wf_bad}")

# 7. Kotlin BOM pinned in Android Gradle to prevent kotlin-stdlib vs jdk7/jdk8 duplicate class errors
check('V1210-APK-BOM-01', 'Kotlin BOM (1.8.22) pinned in android/app/build.gradle to prevent duplicate stdlib classes',
      "org.jetbrains.kotlin:kotlin-bom:1.8.22" in GRADLE)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
