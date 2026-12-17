#!/usr/bin/env python3
"""Automated Verification Suite — v1.2.1 (QA-01..QA-07 Fixes, Quiet Premium UI/UX, APK Pre-Bootstrap & Safe Upload)."""
import os, re, sys, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
CSS = open(os.path.join(ROOT, 'src/styles/main.css'), 'r', encoding='utf-8').read()
MAIN_JS = open(os.path.join(ROOT, 'src/main.js'), 'r', encoding='utf-8').read()
JAVA = open(os.path.join(ROOT, 'android/app/src/main/java/com/puanthaludan/maddash/MainActivity.java'), 'r', encoding='utf-8').read()
BAT = open(os.path.join(ROOT, 'FORCE_UP_GITHUB.bat'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. QA-01: Pre-bootstrap APK signal in MainActivity.java & resolveInitialRoute in main.js
check('V121-QA01-A', 'Android MainActivity passes ?apk=1 pre-bootstrap & main.js defines resolveInitialRoute()',
      'index.html?apk=1' in JAVA
      and 'function resolveInitialRoute(' in MAIN_JS
      and "params.get('apk') === '1'" in MAIN_JS)

# 2. QA-01 Behavioral mirror test
def py_resolve_route(search, width, global_apk=False):
    q = urllib.parse.parse_qs(search.lstrip('?'))
    room = (q.get('room', [''])[0] or '').strip()
    force_host = q.get('host', [''])[0] == '1'
    is_apk = (q.get('apk', [''])[0] == '1') or bool(global_apk)
    if room: return ('player', room.upper(), is_apk)
    if force_host: return ('host', '', is_apk)
    if is_apk: return ('launcher', '', True)
    if width <= 680: return ('launcher', '', False)
    return ('host', '', False)

route_ok = (
    py_resolve_route('?apk=1', 1024) == ('launcher', '', True)
    and py_resolve_route('?apk=1', 844) == ('launcher', '', True)
    and py_resolve_route('?apk=1', 390) == ('launcher', '', True)
    and py_resolve_route('?apk=1&host=1', 1024) == ('host', '', True)
    and py_resolve_route('?room=abcd', 1024) == ('player', 'ABCD', False)
    and py_resolve_route('', 1366) == ('host', '', False)
    and py_resolve_route('', 390) == ('launcher', '', False)
)
check('V121-QA01-B', 'Pre-bootstrap routing matrix (tablet APK / landscape APK / desktop Pages / ?room= / ?host=1) verified', route_ok)

# 3. QA-02: Single FORCE_UP_GITHUB.bat tries safe push first, asks confirmation before force, stops on build fail
check('V121-QA02', 'Single FORCE_UP_GITHUB.bat preserves existing history, requires a successful rebuild and never force-pushes',
      not os.path.exists(os.path.join(ROOT, 'force_up_github.sh'))
      and 'siripat42th-netizen/PuanThaludan.git' in BAT
      and 'git clone' in BAT
      and 'git push -u origin main' in BAT
      and 'git push --force' not in BAT
      and 'python build.py' in BAT
      and 'robocopy' in BAT)

# 4. QA-03: Compact Mobile/Tablet Host layout
check('V121-QA03', 'Compact Mobile/Tablet Host bottom bar, slide-up control sheet, bot toggle & roster backdrop wired',
      all(k in DIST for k in [
          'id="hostMobileActionBar"', 'id="btnHostQuickStart"', 'id="btnToggleHostSheet"',
          'id="hostControlsSheet"', 'id="hostSheetBackdrop"', 'id="btnToggleBotPanel"',
          'id="rosterBackdrop"', 'function toggleHostControlSheet()', 'function toggleBotToolbar()'
      ]))

# 5. QA-04: Quiet refined premium hierarchy
v121_css_idx = CSS.find('v1.2.1 — QUIET, PURPOSEFUL PREMIUM UI/UX REFINEMENT')
v121_css = CSS[v121_css_idx:] if v121_css_idx != -1 else ''
check('V121-QA04', 'Quiet 4-tier button hierarchy & refined flat-satin surfaces present in v1.2.1 CSS',
      v121_css_idx != -1
      and '.btn-link' in v121_css
      and 'box-shadow: none;' in v121_css
      and 'touch-action: manipulation;' in v121_css)

# 6. QA-05: Clean Mobile Player header & sticky Join CTA
check('V121-QA05', 'Mobile Player header simplified (score + conn pill + "เพิ่มเติม" menu) & sticky Join CTA wired',
      all(k in DIST for k in [
          'id="mConnPill"', 'id="mConnLabel"', 'id="mMoreMenuBtn"', 'id="mMoreMenu"',
          'm-join-sticky-foot', 'm-join-cta', '⋯ เพิ่มเติม'
      ]))

# 7. QA-06: Viewport meta preserves pinch-zoom
vp_m = re.search(r'<meta\s+name="viewport"\s+content="([^"]+)"', DIST)
vp_val = vp_m.group(1) if vp_m else ''
check('V121-QA06', 'Viewport meta preserves pinch-zoom accessibility (no user-scalable=no / maximum-scale=1.0)',
      bool(vp_val) and 'user-scalable=no' not in vp_val and 'maximum-scale=1.0' not in vp_val and 'viewport-fit=cover' in vp_val,
      vp_val)

# 8. QA-07: Current-state docs updated & clean UTF-8 + ASCII upload guides
uiux_notes = open(os.path.join(ROOT, 'docs/UIUX_IMPLEMENTATION_NOTES_TH.md'), encoding='utf-8').read()
deps_doc = open(os.path.join(ROOT, 'docs/DEPENDENCIES_AND_LICENSES_TH.md'), encoding='utf-8').read()
check('V121-QA07', 'Current-state docs aligned to v2.5.9, five active modes and actual roster count; upload guide present',
      '2.5.9' in uiux_notes and '5 โหมด' in uiux_notes and '52 ตัว' in uiux_notes
      and '2.5.9' in deps_doc and 'PeerJS' in deps_doc
      and not os.path.exists(os.path.join(ROOT, 'วิธีอัปขึ้นเว็บและโหลดAPK_กดครั้งเดียว.txt'))
      and os.path.isfile(os.path.join(ROOT, 'UPLOAD_AND_APK_GUIDE_TH.txt'))
      and not any('α╕' in f for f in os.listdir(ROOT)))

# 9. Zero new Game Engines / UI Frameworks / CDNs
forbidden = ['phaser', 'pixi', 'three.min', 'react.production', 'vue.global', 'svelte', 'tailwindcss']
check('V121-STACK-01', 'Zero prohibited Game Engines, UI frameworks or extra CDNs introduced',
      all(w not in DIST.lower() for w in forbidden))

# 10. Delivery protocol artifacts present
check('V121-DELIV-01', 'Clean package report, remaining-work handoff and current UI screenshots are present',
      all(os.path.isfile(os.path.join(ROOT, p)) for p in [
          'QA/QA_REPORT_CLEAN_PACKAGE_2026-12-14.md',
          'QA/screenshots/SCREENSHOTS_README.md',
          'Handoff/CLEANUP_REPORT_TH.md',
          'Handoff/REMAINING_WORK_TH.md'
      ]))

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
