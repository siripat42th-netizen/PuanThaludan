#!/usr/bin/env python3
"""Automated Verification Suite — v1.2.9 (Universal Web ON/OFF Switch in Android APK, Mobile Web & GitHub Pages)."""
import os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
GATE = open(os.path.join(ROOT, 'src/core/privacy-gate.js'), 'r', encoding='utf-8').read()
BODY = open(os.path.join(ROOT, 'src/templates/body.html'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Switch entry buttons exist across ALL 4 surfaces (Host Utility, Settings, Mobile/APK Launcher, Maintenance Screen)
check('V129-SW-01', 'Web ON/OFF switch buttons wired on Host Utility, Settings, Mobile/APK Launcher & Maintenance Screen',
      all(k in BODY for k in [
          'id="btnHostSiteSwitch"', 'id="btnLauncherSiteSwitch"',
          'id="btnSettingsSiteSwitch"', 'id="btnMaintHostSwitch"',
          'id="siteSwitchOverlay"', 'id="btnRemoteSiteOn"', 'id="btnRemoteSiteOff"'
      ]))

# 2. APK remote config loading + GitHub API live toggle with noreply committer & zero hardcoded token
check('V129-SW-02', 'APK fetches live GitHub Pages config, GitHub API PUT enforces noreply email & zero hardcoded token',
      all(k in GATE for k in [
          'isApkContext()', 'pagesConfigUrl', 'api.github.com/repos/',
          'setRemoteSiteEnabled', 'fetchGithubConfig', 'saveSwitchTokenFromInput',
          'clearSwitchToken', 'siripat42th-netizen@users.noreply.github.com'
      ])
      and 'ghp_' not in DIST
      and 'github_pat_' not in DIST)

# 3. Host password gate protects switch modal and supports clean cancel from Maintenance/Launcher
check('V129-SW-03', 'Switch modal protected by SHA-256 Host Gate with clean cancel support',
      'id="hostGateCancelBtn"' in BODY
      and 'cancelHostGate()' in GATE
      and 'allowCancel: true' in GATE
      and 'this.requireHostAccess(doOpen' in GATE)

# 4. Bundled inside index.html cleanly
check('V129-SW-04', 'All v1.2.9 switch UI & logic built into index.html',
      all(k in DIST for k in ['siteSwitchOverlay', 'setRemoteSiteEnabled', 'openSiteSwitchModal', 'btnLauncherSiteSwitch', 'btnMaintHostSwitch']))

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
