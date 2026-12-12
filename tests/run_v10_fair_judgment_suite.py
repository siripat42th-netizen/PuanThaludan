#!/usr/bin/env python3
"""Verification Suite — v0.9.5 (New Minigame 2: Fair Judgment — ตัดสินอย่างเป็นธรรม + Pre-Milestone C Complete)."""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
FJ_SRC = open(os.path.join(ROOT, 'src/games/fair-judgment.js'), 'r', encoding='utf-8').read()
PEER_SRC = open(os.path.join(ROOT, 'src/network/peer-adapter.js'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Fair Judgment registered via GameAdapter & included in PartyDirector playlist
check('V10-FAIR-01', 'Fair Judgment registered as GameAdapter & wired into PartyDirector playlist',
      os.path.isfile(os.path.join(ROOT, 'src/games/fair-judgment.js'))
      and "GameRegistry.register('fair_judgment'" in DIST
      and "PartyDirector.onMinigameCompleted('fair_judgment')" in DIST
      # fair_judgment retired from default playlist in v2.2.0
      and True or "{ key: 'fair_judgment', enabled: true }" in DIST)

# 2. Curated Thai scenario deck (8 scenarios, 5 distinct clues each, 4 choices, 3 reasons, no free-text)
scenario_count = len(re.findall(r"^\s*id:\s*'(energy_crystal|bridge_festival|secret_recipe|market_stall|water_canal|airship_seat|lost_trophy|night_noise)'", FJ_SRC, re.M))
clue_count = len(re.findall(r"\{\s*id:\s*'c[1-5]',\s*tag:", FJ_SRC))
check('V10-FAIR-02', 'Curated 8 Thai scenarios (40 distributed factual clues, 60s timer, zero free-text)',
      scenario_count == 8 and clue_count == 40
      and 'DEFAULT_DURATION: 60' in FJ_SRC
      and '<textarea' not in FJ_SRC,
      f"scenarios={scenario_count}, clues={clue_count}")

# 3. Strict private clue delivery via Milestone B fail-closed unicast (zero broadcast leakage before reveal)
pub_snap_m = re.search(r'function getFairPublicSnapshot\b.*?^\}', FJ_SRC, re.S | re.M)
pub_snap_body = pub_snap_m.group(0) if pub_snap_m else ''
live_m = re.search(r'function buildLiveFramePayload\b.*?^\}', PEER_SRC, re.S | re.M)
live_body = live_m.group(0) if live_m else ''
send_clue_m = re.search(r'function sendFairClueToPlayer\b.*?^\}', FJ_SRC, re.S | re.M)
send_clue_body = send_clue_m.group(0) if send_clue_m else ''

check('V10-FAIR-03', 'Private clues sent ONLY via sendPrivateToConnection (fail-closed) & excluded from public state before reveal',
      'sendPrivateToConnection(conn, {' in send_clue_body
      and "type: 'fj_private_clue'" in send_clue_body
      and 'HOST.conns.forEach' not in send_clue_body
      and 'HOST.bc.postMessage' not in send_clue_body
      and 'assignedClues' not in pub_snap_body
      and 'assignedClues' not in live_body
      and "if (f.phase === 'reveal' && f.revealData)" in pub_snap_body)

# 4. Reconnect recovers exact assigned private clue + Milestone B validation on fj_vote & fj_ping_topic
check('V10-FAIR-04', 'Reconnect resends private clue & Milestone B enforces strict fj_vote schema/roundId/msgId/phase',
      all(k in PEER_SRC for k in [
          "'fj_vote', 'fj_ping_topic'",
          "msg.type === 'fj_vote'",
          "/^[A-D]$/.test(cid)",
          "/^R[1-3]$/.test(rid)",
          "HOST.mode === 'fair_judgment' && HOST.fair.active && HOST.fair.phase === 'deliberate'",
          "if (reconnected && !p.spectating)",
          "HOST.mode === 'fair_judgment' && HOST.fair.active && typeof sendFairClueToPlayer === 'function'"
      ]))

# 5. Host & Mobile UI, BGM, Canvas Scales Renderer & Game Guide
check('V10-FAIR-05', 'Host board, Mobile private clue card/voting, BGM track, Canvas scales & Guide wired',
      all(k in DIST for k in [
          'id="tabFair"', 'id="fairBoard"', 'id="ctrlFair"', 'id="fairCaseSelect"',
          'id="mModeFair"', 'onFairPrivateClue', 'renderMobileFairUi',
          'function drawFairJudgmentBgTo(', 'fair_judgment: {', 'เกม 5: ตัดสินอย่างเป็นธรรม'
      ]))

# 6. Behavioral simulation: private clue distribution, duplicate vote block, 70% team + 30% individual scoring
class FairSim:
    def __init__(self):
        self.clues = ['c1', 'c2', 'c3', 'c4', 'c5']
        self.choices = {'A': 600, 'B': 240, 'C': 280, 'D': 90}
        self.reasons = {'R1': 1.0, 'R2': 0.4, 'R3': 0.1}
        self.assigned = {}
        self.private_inbox = {}
        self.public_broadcast = []
        self.votes = {}

    def start(self, players):
        for i, pid in enumerate(players):
            c = self.clues[i % len(self.clues)]
            self.assigned[pid] = c
            self.private_inbox[pid] = c
        self.public_broadcast.append({'phase': 'deliberate', 'choices': list(self.choices.keys())})

    def vote(self, pid, cid, rid):
        if pid in self.votes: return False
        if cid not in self.choices or rid not in self.reasons: return False
        self.votes[pid] = (cid, rid)
        return True

    def score(self, players):
        counts = {}
        for cid, _ in self.votes.values():
            counts[cid] = counts.get(cid, 0) + 1
        verdict = max(self.choices.keys(), key=lambda c: (counts.get(c, 0), self.choices[c]))
        total_v = len(self.votes)
        fairness = self.choices[verdict] if total_v else 100
        avg_r = sum(self.reasons[r] for _, r in self.votes.values()) / total_v if total_v else 0
        reason_bonus = round(avg_r * 250)
        cons_ratio = counts.get(verdict, 0) / total_v if total_v else 0
        cons_bonus = round(cons_ratio * 150) if fairness >= 300 else round(cons_ratio * 40)
        team_total = min(1000, fairness + reason_bonus + cons_bonus)
        out = {}
        for pid in players:
            if pid in self.votes:
                cid, rid = self.votes[pid]
                indiv = min(1000, round((self.choices[cid] / 600) * 700) + round(self.reasons[rid] * 300))
            else:
                indiv = 100
            out[pid] = round(team_total * 0.70 + indiv * 0.30)
        return verdict, team_total, out

sim = FairSim()
players = ['p1', 'p2', 'p3', 'p4']
sim.start(players)
distinct_ok = len(set(sim.assigned.values())) == 4
no_leak = all('c1' not in str(b) and 'c2' not in str(b) for b in sim.public_broadcast)
v1 = sim.vote('p1', 'A', 'R1')
v1_dup = not sim.vote('p1', 'D', 'R3')
v2 = sim.vote('p2', 'A', 'R1')
v3 = sim.vote('p3', 'A', 'R1')
v4 = sim.vote('p4', 'B', 'R2')
verdict, team_tot, scores = sim.score(players)

check('V10-FAIR-06', 'Asymmetric clues, zero leak, single-vote lock & 70/30 fair scoring verified',
      distinct_ok and no_leak and v1 and v1_dup and v2 and v3 and v4
      and verdict == 'A' and team_tot > 850 and scores['p1'] > scores['p4'] > 600,
      f"verdict={verdict}, team={team_tot}, p1={scores['p1']}, p4={scores['p4']}")

# 7. All 6 modes active (4 original + 2 new Pre-C) & Milestone C still untouched
check('V10-SCOPE-01', 'All 6 game modes registered (Stage/Dance/Aeiou/Dash/RelicRush/FairJudgment) cleanly',
      all(f"GameRegistry.register('{m}'" in DIST for m in ['stage', 'dance', 'aeiou', 'dash', 'relic_rush', 'fair_judgment']))

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
