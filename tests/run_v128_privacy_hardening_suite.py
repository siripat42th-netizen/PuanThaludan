#!/usr/bin/env python3
"""Automated Verification Suite — v1.2.8 (Privacy Hardening: robots.txt, noindex, SHA-256 Host Gate, Maintenance Switch, EXIF & PII Audit)."""
import os, sys, json, re
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
PAGES_YML = open(os.path.join(ROOT, '.github/workflows/deploy-pages.yml'), 'r', encoding='utf-8').read()
APK_YML = open(os.path.join(ROOT, '.github/workflows/build-apk.yml'), 'r', encoding='utf-8').read()
BAT = open(os.path.join(ROOT, 'FORCE_UP_GITHUB.bat'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. robots.txt + noindex/nofollow meta tags + GitHub Pages staging
robots_p = os.path.join(ROOT, 'robots.txt')
robots_txt = open(robots_p, 'r', encoding='utf-8').read() if os.path.isfile(robots_p) else ''
check('V128-PRIV-01', 'robots.txt (Disallow: /) & noindex/nofollow meta tags present & staged by deploy-pages.yml',
      'User-agent: *' in robots_txt and 'Disallow: /' in robots_txt
      and 'name="robots" content="noindex, nofollow' in DIST
      and 'cp robots.txt _site/' in PAGES_YML
      and 'cp site-config.json _site/' in PAGES_YML)

# 2. site-config.json valid, SHA-256 hash stored, staged to Pages & APK
cfg_p = os.path.join(ROOT, 'site-config.json')
cfg = json.load(open(cfg_p, 'r', encoding='utf-8')) if os.path.isfile(cfg_p) else {}
check('V128-PRIV-02', 'site-config.json configured with maintenance flag, SHA-256 hash (64 hex), 10-fail/48h lockout & staged to APK',
      cfg.get('siteEnabled') is True
      and cfg.get('hostLockEnabled') is True
      and bool(re.fullmatch(r'[a-f0-9]{64}', str(cfg.get('hostPassHashSha256', ''))))
      and cfg.get('maxFailedAttempts') == 10
      and cfg.get('lockoutHours') == 48
      and 'cp site-config.json android/app/src/main/assets/www/' in APK_YML)

# 3. Host Gate + Maintenance Screen + Security Settings tab wired in index.html
check('V128-PRIV-03', 'PrivacyGate (SHA-256 + 48h lockout), Maintenance Overlay & Security Settings tab wired in index.html',
      all(k in DIST for k in [
          'const PrivacyGate =', 'sha256Hex', 'sha256Fallback',
          'id="hostGateOverlay"', 'id="siteMaintenanceOverlay"',
          'id="settingsTabSecurity"', 'function generateNewHostPassConfig('
      ]))

# 4. Zero personal paths (C:\Users\), real surname, or plaintext Host password leaked across project files
leaks = []
for rdir, dirs, files in os.walk(ROOT):
    for fn in files:
        if fn.endswith(('.html', '.js', '.css', '.py', '.md', '.txt', '.yml', '.bat', '.json')):
            fp = os.path.join(rdir, fn)
            rel = os.path.relpath(fp, ROOT)
            if rel.replace('\\', '/') == 'tests/run_v128_privacy_hardening_suite.py':
                continue
            txt = open(fp, 'r', encoding='utf-8', errors='ignore').read()
            if re.search(r'C:\\Users\\|/Users/|detratanavichai', txt, re.I):
                leaks.append(rel)
            if 'MadDash#9428!Star' in txt:
                leaks.append('plaintext:' + rel)
check('V128-PRIV-04', 'Zero local user paths, real surname, or plaintext Host password in repository files',
      len(leaks) == 0, f"leaks={leaks}")

# 5. Zero EXIF metadata across all JPG/PNG files in assets/ and android/
exif_hits = []
for folder in ['assets', 'android']:
    base = os.path.join(ROOT, folder)
    if not os.path.isdir(base): continue
    for rdir, dirs, files in os.walk(base):
        for fn in files:
            if fn.lower().endswith(('.jpg', '.jpeg', '.png')):
                fp = os.path.join(rdir, fn)
                with Image.open(fp) as im:
                    if im.getexif() and len(im.getexif()) > 0:
                        exif_hits.append(os.path.relpath(fp, ROOT))
check('V128-PRIV-05', 'Zero EXIF metadata across all media & launcher images', len(exif_hits) == 0, f"exif={len(exif_hits)}")

# 6. FORCE_UP_GITHUB.bat unconditionally enforces local noreply GitHub email
check('V128-PRIV-06', 'FORCE_UP_GITHUB.bat enforces local noreply email on every run',
      'git config --local user.email "siripat42th-netizen@users.noreply.github.com"' in BAT)

# 7. SWITCH_WEB_ON_OFF.bat exists, updates site-config.json safely in UTF-8, enforces noreply email & pushes to main
sw_p = os.path.join(ROOT, 'SWITCH_WEB_ON_OFF.bat')
sw_txt = open(sw_p, 'r', encoding='utf-8').read() if os.path.isfile(sw_p) else ''
check('V128-PRIV-07', 'SWITCH_WEB_ON_OFF.bat present, toggles siteEnabled in site-config.json, enforces noreply email & pushes',
      os.path.isfile(sw_p)
      and 'site-config.json' in sw_txt
      and 'siteEnabled' in sw_txt
      and 'git config --local user.email "siripat42th-netizen@users.noreply.github.com"' in sw_txt
      and 'git push origin main' in sw_txt)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
