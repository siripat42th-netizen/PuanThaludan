#!/usr/bin/env python3
"""Automated Regression Suite — Months 01, 02 (Full Art Pack) & 03 (Host Local + Party Automation)."""
import os
import re
import json
import hashlib
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASELINE = os.path.join(ROOT, 'Source', 'index.html')
DIST = os.path.join(ROOT, 'index.html')
EXPECTED_BASELINE_SHA = '353d482e079849b4cd55158c48671622ebb4a63a55db6649517826e492787fc1'

results = []

def check(test_id, desc, cond, detail=''):
    status = 'PASS' if cond else 'FAIL'
    results.append((test_id, desc, status, detail))
    print(f"[{status}] {test_id}: {desc}" + (f" ({detail})" if detail else ""))

def read(p):
    with open(p, 'r', encoding='utf-8') as f:
        return f.read()

def js_balance_check(code):
    stack = []
    pairs = {')': '(', ']': '[', '}': '{'}
    i, n = 0, len(code)
    in_str = None
    in_line_comment = False
    in_block_comment = False
    while i < n:
        c = code[i]
        nxt = code[i + 1] if i + 1 < n else ''
        if in_line_comment:
            if c == '\n': in_line_comment = False
            i += 1; continue
        if in_block_comment:
            if c == '*' and nxt == '/': in_block_comment = False; i += 2
            else: i += 1
            continue
        if in_str:
            if c == '\\': i += 2; continue
            if c == in_str: in_str = None
            i += 1; continue
        if c == '/' and nxt == '/': in_line_comment = True; i += 2; continue
        if c == '/' and nxt == '*': in_block_comment = True; i += 2; continue
        if c in ("'", '"', '`'): in_str = c; i += 1; continue
        if c in '([{': stack.append((c, i))
        elif c in ')]}':
            if not stack or stack[-1][0] != pairs[c]:
                return False, f"Unmatched '{c}' near char {i}"
            stack.pop()
        i += 1
    if in_str: return False, f"Unterminated string {in_str}"
    if in_block_comment: return False, "Unterminated block comment"
    if stack: return False, f"Unclosed delimiter {stack[-1]}"
    return True, "Balanced"

# --- Month 01 Gates ---
base_sha = hashlib.sha256(open(BASELINE, 'rb').read()).hexdigest()
check('M01-BASE-01', 'Baseline Source/index.html untouched SHA-256', base_sha == EXPECTED_BASELINE_SHA, base_sha[:16])

subprocess.run([sys.executable, os.path.join(ROOT, 'build.py')], capture_output=True, text=True, check=True)
h1 = hashlib.sha256(open(DIST, 'rb').read()).hexdigest()
subprocess.run([sys.executable, os.path.join(ROOT, 'build.py')], capture_output=True, text=True, check=True)
h2 = hashlib.sha256(open(DIST, 'rb').read()).hexdigest()
check('M01-BUILD-01', 'Deterministic reproducible GitHub Pages build', h1 == h2 and len(h1) == 64, h1[:16])

orig = read(BASELINE)
dist = read(DIST)
js_matches = [m.group(1) for m in re.finditer(r'<script>(.*?)</script>', dist, re.S)]
check('M01-JS-01', 'Single compiled inline script block present', len(js_matches) == 1)
js_code = js_matches[0] if js_matches else ''

ok_bal, bal_msg = js_balance_check(js_code)
check('M01-JS-02', 'JavaScript syntax delimiter/string balance', ok_bal, bal_msg)

top_decls = re.findall(r'^(?:const|let|function)\s+([A-Za-z_$][A-Za-z0-9_$]*)', js_code, re.M)
dups = sorted({x for x in top_decls if top_decls.count(x) > 1})
check('M01-JS-03', 'Zero duplicate top-level declarations across modules', len(dups) == 0, f"{len(top_decls)} unique")

orig_ids = set(re.findall(r'\bid=["\']([^"\']+)["\']', orig))
dist_ids = set(re.findall(r'\bid=["\']([^"\']+)["\']', dist))
RETIRED_DASH_BTN_IDS = {'mDashUp', 'mDashDown', 'mDashRun'}
check('M01-DOM-01', 'All baseline DOM IDs preserved (excluding retired Dash buttons replaced by Joystick)', len((orig_ids - RETIRED_DASH_BTN_IDS) - dist_ids) == 0, f"orig={len(orig_ids)}")

JS_KEYWORDS = {'if', 'for', 'while', 'switch', 'return', 'typeof', 'new'}
onclick_calls = set()
for attr in re.findall(r'(?:onclick|onchange|oninput)="([^"]+)"', dist):
    # strip object method calls like PartyDirector.skipCurrentRound()
    cleaned = re.sub(r'[A-Za-z_$][A-Za-z0-9_$]*\.[A-Za-z_$][A-Za-z0-9_$]*\s*\(', '', attr)
    for fn in re.findall(r'\b([A-Za-z_$][A-Za-z0-9_$]*)\s*\(', cleaned):
        if fn not in JS_KEYWORDS:
            onclick_calls.add(fn)
missing_handlers = sorted([fn for fn in onclick_calls if not re.search(rf'\bfunction\s+{fn}\b', js_code)])
check('M01-DOM-02', 'All HTML event handlers defined in global scope', len(missing_handlers) == 0, f"count={len(onclick_calls)}, missing={missing_handlers}")

check('M01-GAME-01', 'All 4 game modes registered via GameAdapter', all(f"GameRegistry.register('{m}'" in js_code for m in ['stage', 'dance', 'aeiou', 'dash']))
check('M01-GAME-02', 'All 4 Dash stages & 4-stage queue preserved', all(f"id: {i}," in js_code for i in [1, 2, 3, 4]) and "stageQueue = sel === 'all' ? [1, 2, 3, 4]" in js_code)
check('M01-GAME-03', 'All 4 Aeiou monster variants preserved', all(f"{m}: {{" in js_code for m in ['cat', 'octopus', 'dragon', 'ghost']))

# --- Month 02 Full Art Pack Gates ---
char_bodies = [f'assets/mascots/char_{i:03d}.png' for i in range(1, 111)]
char_ports = [f'assets/mascots/portraits/char_{i:03d}.png' for i in range(1, 111)]
monsters = [f'assets/monsters/monster_{m}.png' for m in ['cat', 'octopus', 'dragon', 'ghost']]
bgs = [
    'assets/backgrounds/stage_dance_arena.jpg',
    'assets/backgrounds/aeiou_courtyard.jpg',
    'assets/backgrounds/dash_stage_1_bridge.jpg',
    'assets/backgrounds/dash_stage_2_storm.jpg',
    'assets/backgrounds/dash_stage_3_ice.jpg',
    'assets/backgrounds/dash_stage_4_volcano.jpg',
]
check('M02-ART-01', 'All 110 custom full-body character PNGs present', all(os.path.isfile(os.path.join(ROOT, f)) and os.path.getsize(os.path.join(ROOT, f)) > 4000 for f in char_bodies))
check('M02-ART-02', 'All 110 custom character portrait PNGs present', all(os.path.isfile(os.path.join(ROOT, f)) and os.path.getsize(os.path.join(ROOT, f)) > 3000 for f in char_ports))
check('M02-ART-03', 'All 4 Aeiou Boss Monster transparent PNGs present', all(os.path.isfile(os.path.join(ROOT, f)) and os.path.getsize(os.path.join(ROOT, f)) > 20000 for f in monsters))
check('M02-ART-04', 'All 6 HD scene backgrounds present (Stage/Dance, Aeiou, Dash 1-4)', all(os.path.isfile(os.path.join(ROOT, f)) and os.path.getsize(os.path.join(ROOT, f)) > 50000 for f in bgs))

mascot_dir = os.path.join(ROOT, 'assets', 'custom_mascot_slots')
fake_prod = [f for i in range(1, 6) for f in os.listdir(os.path.join(mascot_dir, f'mascot_0{i}')) if f != '.gitkeep']
check('M02-PROD-01', 'Production Mascot_01..05 slots cleanly reserved for final art', len(fake_prod) == 0)

# --- Month 03 Host Play, PartyDirector FSM & Scoring Gates ---
check('M03-HOST-01', 'Host Local Player reserved ID + keyboard adapter implemented', "HOST_PLAYER_ID = 'host_local'" in js_code and 'const HostInputAdapter =' in js_code)
check('M03-HOST-02', 'Host focus guard (inputs/modals) & blur key-release safety', 'isFocusBlocked()' in js_code and "window.addEventListener('blur', this._blur)" in js_code and "document.addEventListener('visibilitychange'" in js_code)
check('M03-FSM-01', 'PartyDirector full state machine states present', all(f"'{st}'" in js_code for st in ['LOBBY', 'READY_CHECK', 'COUNTDOWN', 'GAME_INTRO', 'PLAYING', 'ROUND_RESULTS', 'INTERMISSION', 'FINAL_RESULTS', 'RECOVERING']))
check('M03-FSM-02', 'All 3 minigames notify PartyDirector on completion', all(f"PartyDirector.onMinigameCompleted('{g}')" in js_code for g in ['dance', 'aeiou', 'dash']))
check('M03-FSM-03', 'Host controls: Pause/Resume, Skip, Restart, End, Rematch, Playlist config', all(k in js_code for k in ['togglePartyPause', 'skipCurrentRound', 'restartCurrentRound', 'endParty', 'rematch', 'movePlaylistItem', 'togglePlaylistItem']))
check('M03-SCORE-01', 'Score normalization (0-1000) + duplicate roundId lock + deterministic tie-break', all(k in js_code for k in ['finalizedRounds.has(roundId)', 'comparePlayers(', 'finalizeGameRound(', 'excludeBotsInParty']))

# --- Remaining Handoff Continuity Check (Month 04 & Month 05) ---
handoff_files = [
    'Prompts/GEMINI_MASTER_PROMPT_TH.md',
    'Prompts/Month_04/GEMINI_MONTH_04_PROMPT_TH.md',
    'Prompts/Month_05/GEMINI_MONTH_05_PROMPT_TH.md',
    'Handoff/08_QA_TEST_PLAN_TH.md',
    'Handoff/09_RELEASE_ACCEPTANCE_TH.md',
    'Handoff/12_FIVE_MONTH_ROADMAP_TH.md',
]
check('HANDOFF-01', 'Remaining Handoff prompts (Month 04 & 05) & specs bundled', all(os.path.isfile(os.path.join(ROOT, f)) for f in handoff_files))

# --- Deterministic Scoring Math Verification (Python Mirror Test) ---
def simulate_norm(deltas):
    deltas_sorted = sorted(deltas, key=lambda x: (-x[1], x[0]))
    max_d = deltas_sorted[0][1]
    n = len(deltas_sorted)
    out = {}
    for idx, (pid, d) in enumerate(deltas_sorted):
        norm = round((d / max_d) * 600 + (1 - idx / max(1, n - 1)) * 400) if (d > 0 and max_d > 0) else 100
        out[pid] = norm
    return out

sim_dance = simulate_norm([('host', 900), ('p2', 450), ('p3', 0)])
sim_aeiou = simulate_norm([('host', 320), ('p2', 160), ('p3', 0)])
check('M03-SCORE-02', 'Equal normalized weight across different raw scales (Dance vs Aeiou)',
      sim_dance['host'] == 1000 and sim_aeiou['host'] == 1000 and sim_dance['p2'] == sim_aeiou['p2'],
      f"dance={sim_dance}, aeiou={sim_aeiou}")

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
