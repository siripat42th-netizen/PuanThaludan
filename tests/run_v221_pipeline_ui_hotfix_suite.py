#!/usr/bin/env python3
"""Hotfix regression checks: JS syntax blocker, landscape launcher fit, safe Git upload, and v2.2.0 docs."""
import os, re, sys, pathlib, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def read(rel):
    with open(os.path.join(ROOT, rel), encoding='utf-8') as f:
        return f.read()

results = []
def check(tid, desc, cond):
    status = 'PASS' if cond else 'FAIL'
    results.append(status)
    print(f'[{status}] {tid}: {desc}')

src = read('src/games/aeiou.js')
# The old duplicate-else token sequence is gone; Node parses every shipped module and the built bundle.
js_files = list(pathlib.Path(ROOT, 'src').rglob('*.js'))
syntax_ok = bool(js_files)
for js_file in js_files:
    result = subprocess.run(['node', '--check', str(js_file)], capture_output=True, text=True)
    if result.returncode:
        syntax_ok = False
        break
html = read('index.html')
blocks = re.findall(r'<script>(.*?)</script>', html, re.S)
if len(blocks) != 1:
    syntax_ok = False
else:
    bundle_path = '/tmp/ptd_hotfix_bundle_check.js'
    pathlib.Path(bundle_path).write_text(blocks[0], encoding='utf-8')
    syntax_ok = syntax_ok and subprocess.run(['node', '--check', bundle_path], capture_output=True).returncode == 0
check('V221-JS-01', 'All source JavaScript modules and the built inline bundle pass Node syntax checks',
      syntax_ok and 'else {\n          // v2.0: bots capped at easy-medium\n          else {' not in src)

css = read('src/styles/main.css')
check('V221-UI-01', 'Short landscape phones have a dedicated compact launcher layout and 46px visible CTA',
      '@media (orientation: landscape) and (max-height: 500px)' in css
      and '.mmorpg-play-btn' in css and 'height: 46px;' in css
      and '.mmorpg-entry-console' in css and 'flex: 0 0 auto;' in css)

bat = read('FORCE_UP_GITHUB.bat')
check('V221-GIT-01', 'Uploader clones existing repository, overlays files, rebuilds, commits and pushes normally; no force-push',
      'git clone' in bat and 'robocopy' in bat and 'python build.py' in bat
      and 'git push -u origin main' in bat and 'git push --force' not in bat
      and 'CONFIRM_FORCE' not in bat)
check('V221-GIT-03', 'Uploader prunes obsolete remote workflow YAML files not present in this bundle while preserving Git history',
      'Removing obsolete workflow' in bat and 'if not exist "%SOURCE_DIR%.github\\workflows\\%%~nxF"' in bat
      and 'git checkout --orphan main' in bat and 'git push --force' not in bat)
check('V221-GIT-02', 'Uploader has explicit missing-Git/Python, build-failure, clone-failure and push-failure stops',
      all(x in bat for x in ['where git', 'where py', 'where python', 'Python 3 was not found', 'build.py failed', 'Could not clone the repository', 'GitHub rejected the push']))
check('V221-GIT-04', 'Robocopy source argument avoids a quoted trailing backslash and has an explicit destination',
      'robocopy "%SOURCE_DIR%." "%WORK_DIR%"' in bat and 'Copy source:' in bat and 'Copy destination:' in bat)

readme = read('README.md')
uiux = read('docs/UIUX_IMPLEMENTATION_NOTES_TH.md')
check('V221-DOC-01', 'Current docs report the five active modes and contain no retired-mode promotional copy',
      '5 โหมด' in readme and '52 ตัว' in readme and '8 ด่าน' in readme
      and '5 โหมด' in uiux and '52 ตัว' in uiux
      and 'Relic Rush' not in readme and 'Fair Judgment' not in readme)

workflows = read('.github/workflows/reusable-verify.yml')
check('V221-CI-01', 'Both deploy and APK workflows use a reusable gate with Python suite and bundled JavaScript syntax validation',
      "uses: ./.github/workflows/reusable-verify.yml" in read('.github/workflows/deploy-pages.yml')
      and "uses: ./.github/workflows/reusable-verify.yml" in read('.github/workflows/build-apk.yml')
      and 'for f in tests/run_*.py' in workflows and 'node --check /tmp/app_check.js' in workflows)
check('V221-CI-02', 'Reusable verification checks every src/*.js module before running the regression suites',
      "find src -type f -name '*.js' -print0 | xargs -0 -r -n1 node --check" in workflows)

passed = results.count('PASS')
failed = results.count('FAIL')
print(f'\nSUMMARY: {passed} PASS, {failed} FAIL')
sys.exit(1 if failed else 0)
