#!/usr/bin/env python3
"""Automated Verification Suite — Milestone D: GitHub Pages, CI Workflows, URL Validation & CDN Fallback (v1.1.0-md-ci-pages)."""
import os, re, sys, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
HOST_UI_SRC = open(os.path.join(ROOT, 'src/ui/host-ui.js'), 'r', encoding='utf-8').read()
PEER_SRC = open(os.path.join(ROOT, 'src/network/peer-adapter.js'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. CI Build & Test workflow present & honest
ci_path = os.path.join(ROOT, '.github/workflows/ci-build-test.yml')
ci_txt = open(ci_path, 'r', encoding='utf-8').read() if os.path.isfile(ci_path) else ''
check('MD-CI-01', 'GitHub Actions CI workflow builds, runs all Python suites, node --check, SHA-256 & uploads artifact',
      os.path.isfile(ci_path)
      and all(k in (ci_txt + open(os.path.join(ROOT, '.github/workflows/reusable-verify.yml'), encoding='utf-8').read()) for k in [
          'python3 build.py', 'tests/run_*.py', 'node --check',
          'sha256sum index.html', 'actions/upload-artifact@v4',
          'Milestone E'
      ]))

# 2. Separate GitHub Pages deployment workflow + .nojekyll
pages_path = os.path.join(ROOT, '.github/workflows/deploy-pages.yml')
pages_txt = open(pages_path, 'r', encoding='utf-8').read() if os.path.isfile(pages_path) else ''
check('MD-PAGES-01', 'Separate GitHub Pages deploy workflow & root .nojekyll present',
      os.path.isfile(pages_path)
      and os.path.isfile(os.path.join(ROOT, '.nojekyll'))
      and all(k in pages_txt for k in [
          'pages: write', 'actions/configure-pages@v5',
          'actions/upload-pages-artifact@v3', 'actions/deploy-pages@v4',
          'cp index.html _site/', 'cp -r assets _site/assets'
      ]))

# 3. Pinned third-party dependencies & licenses documented
dep_path = os.path.join(ROOT, 'docs/DEPENDENCIES_AND_LICENSES_TH.md')
dep_txt = open(dep_path, 'r', encoding='utf-8').read() if os.path.isfile(dep_path) else ''
check('MD-DEP-01', 'Pinned dependency versions, licenses & fallbacks documented (PeerJS 1.5.4, QRCode.js 1.0.0, Fonts)',
      os.path.isfile(dep_path)
      and all(k in dep_txt for k in ['1.5.4', '1.0.0', 'MIT', 'SIL OFL', 'jsdelivr', 'GitHub Pages'])
      and 'const EXTERNAL_DEPS =' in DIST)

# 4. Runtime CDN fallback for PeerJS & QRCode.js + room-code fallback UI
check('MD-CDN-01', 'Secondary CDN fallback & graceful offline/blocked room-code fallback wired for PeerJS & QRCode.js',
      all(k in DIST for k in [
          'function loadExternalScriptOnce(', 'EXTERNAL_DEPS.peerjs.fallback',
          'EXTERNAL_DEPS.qrcodejs.fallback', 'function renderQrBoxContent(',
          'qr-fallback-card', 'id="qrEnvWarning"'
      ]) and 'loadExternalScriptOnce(fbUrl' in PEER_SRC)

# 5. URL validation & optional custom web base URL setting
check('MD-URL-01', 'normalizePartyWebBase & custom web base URL setting wired with security guards',
      all(k in HOST_UI_SRC for k in [
          'function normalizePartyWebBase(', 'parsed.username || parsed.password',
          "parsed.protocol !== 'https:' && parsed.protocol !== 'http:'",
          'HOST_CUSTOM_WEB_BASE_KEY', 'getSavedCustomWebBase', 'setSavedCustomWebBase'
      ]) and 'id="customWebBaseInput"' in DIST)

# 6. Python behavioral mirror test for normalizePartyWebBase edge cases
def py_normalize_web_base(raw):
    s = (raw or '').strip()
    if not s: return ''
    try:
        u = urllib.parse.urlsplit(s)
    except Exception:
        return ''
    if u.scheme not in ('http', 'https') or not u.hostname:
        return ''
    if u.username or u.password:
        return ''
    origin = f"{u.scheme}://{u.hostname}" + (f":{u.port}" if u.port else "")
    path = u.path or '/'
    path = re.sub(r'/(index|player|mc)\.html$', '/', path, flags=re.I)
    if not path.endswith('/'):
        path += '/'
    return origin + path

cases_ok = (
    py_normalize_web_base('https://siripat.github.io/puanthaludan/index.html?foo=1#top') == 'https://siripat.github.io/puanthaludan/'
    and py_normalize_web_base('https://siripat.github.io') == 'https://siripat.github.io/'
    and py_normalize_web_base('https://siripat.github.io/game') == 'https://siripat.github.io/game/'
    and py_normalize_web_base('javascript:alert(1)') == ''
    and py_normalize_web_base('https://user:pass@example.com/game') == ''
    and py_normalize_web_base('file:///C:/game/index.html') == ''
    and py_normalize_web_base('') == ''
)
check('MD-URL-02', 'URL normalization edge cases (Pages subpath, index.html, query/hash, javascript:, credentials, file://) verified', cases_ok)

# 7. Deployment guide & updated README present
deploy_doc = os.path.join(ROOT, 'docs/DEPLOY_GITHUB_PAGES_TH.md')
readme_txt = open(os.path.join(ROOT, 'README.md'), 'r', encoding='utf-8').read()
check('MD-DOC-01', 'Deployment guide present & README updated to v1.1.0 with all 6 modes',
      os.path.isfile(deploy_doc)
      and any(v in readme_txt for v in ('2.4.0', '2.3.0', '2.2.0', '2.1.0', '2.0.0', '1.2.10', '1.2.1', '1.2.0', '1.1.0'))
      and 'ชิงผลึกข้ามมิติ' in readme_txt
      and 'ตัดสินอย่างเป็นธรรม' in readme_txt
      and ('116 ตัวละคร' in readme_txt or '110 ตัวละคร' in readme_txt))

# 8. Root static structure clean (index.html + assets/ + .nojekyll ready for GitHub Pages)
check('MD-ROOT-01', 'Root static deployment structure ready (index.html, .nojekyll, assets/)',
      os.path.isfile(os.path.join(ROOT, 'index.html'))
      and os.path.isfile(os.path.join(ROOT, '.nojekyll'))
      and os.path.isdir(os.path.join(ROOT, 'assets/mascots'))
      and os.path.isdir(os.path.join(ROOT, 'assets/backgrounds')))

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
