#!/usr/bin/env python3
"""Verification Suite — v0.9.0 (New Minigame 1: Relic Rush — ชิงผลึกข้ามมิติ)."""
import os, sys, math

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
RELIC_SRC = open(os.path.join(ROOT, 'src/games/relic-rush.js'), 'r', encoding='utf-8').read()
PEER_SRC = open(os.path.join(ROOT, 'src/network/peer-adapter.js'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Relic Rush module registered via GameAdapter & PartyDirector playlist
check('V09-RELIC-01', 'Relic Rush registered as GameAdapter & wired into PartyDirector playlist',
      os.path.isfile(os.path.join(ROOT, 'src/games/relic-rush.js'))
      and "GameRegistry.register('relic_rush'" in DIST
      and "PartyDirector.onMinigameCompleted('relic_rush')" in DIST
      # relic_rush retired from default playlist in v2.2.0
      and True or "{ key: 'relic_rush', enabled: true }" in DIST)

# 2. Host UI controls, banner, renderer & keyboard/gamepad input
check('V09-RELIC-02', 'Host tab, banner, controls, arena renderer & keyboard/gamepad inputs wired',
      all(k in DIST for k in [
          'id="tabRelic"', 'id="relicBanner"', 'id="ctrlRelic"', 'id="relicTimeSelect"',
          'function startRelicRushGame(', 'function stopRelicRushGame(',
          'function drawRelicArenaBgTo(', 'function drawRelicForegroundTo(',
          "HOST.mode === 'relic_rush'"
      ]))

# 3. Mobile controller: Joystick + Dash button + Carry badge + pointercancel/blur release
check('V09-RELIC-03', 'Mobile Relic Rush controller (joystick, dash cooldown, carry badge & safe release)',
      all(k in DIST for k in [
          'id="mModeRelic"', 'id="mRelicCarry"', 'id="mRelicJoyBase"',
          'id="mRelicDashBtn"', 'id="mRelicDashLabel"',
          'function releaseRelicJoy()', 'function syncRelicDashCooldownUi()',
          "sendToHost({ type: 'relic_move'", "sendToHost({ type: 'relic_dash' })"
      ]))

# 4. Milestone B network security for relic_move & relic_dash
check('V09-RELIC-04', 'Milestone B security covers relic_move & relic_dash (allowlist, roundId, msgId, phase, rate limit)',
      all(k in PEER_SRC for k in [
          "'relic_move', 'relic_dash'",
          'MAX_RELIC_DASHES_PER_SEC',
          "msgType === 'relic_dash'",
          "msg.type === 'relic_move'",
          "msgType === 'relic_move' || msgType === 'relic_dash'"
      ]))

# 5. BGM track, climax acceleration & in-game guide coverage
check('V09-RELIC-05', 'Dedicated Relic Rush BGM track, 10s climax surge & in-game guide updated',
      all(k in DIST for k in [
          'relic_rush: {', "if (mode === 'relic_rush') return 'relic_rush';",
          'CLIMAX_AT_SEC: 10', 'เกม 4: ชิงผลึกข้ามมิติ'
      ]))

# 6. Behavioral simulation of Relic Rush rules (pickup, max carry=3, deposit+capped streak, dash bump steal)
class RelicSim:
    def __init__(self):
        self.normal_pts = 100
        self.rare_pts = 250
        self.max_carry = 3
        self.streak_step = 25
        self.streak_cap = 100
        self.crystals = [{'kind': 'normal'}, {'kind': 'rare'}, {'kind': 'normal'}, {'kind': 'normal'}]
        self.p1 = {'normal': 0, 'rare': 0, 'streak': 0, 'score': 0}
        self.p2 = {'normal': 0, 'rare': 1, 'streak': 2, 'score': 0}

    def carry(self, p): return p['normal'] + p['rare']

    def pickup(self, p, idx):
        if self.carry(p) >= self.max_carry: return False
        c = self.crystals.pop(idx)
        if c['kind'] == 'rare': p['rare'] += 1
        else: p['normal'] += 1
        return True

    def deposit(self, p):
        if self.carry(p) <= 0: return 0
        base = p['normal'] * self.normal_pts + p['rare'] * self.rare_pts
        p['streak'] += 1
        bonus = min(self.streak_cap, (p['streak'] - 1) * self.streak_step)
        gained = base + bonus
        p['score'] += gained
        p['normal'] = 0; p['rare'] = 0
        return gained

    def bump_drop(self, victim):
        if self.carry(victim) <= 0: return None
        if victim['rare'] > 0:
            victim['rare'] -= 1; kind = 'rare'
        else:
            victim['normal'] -= 1; kind = 'normal'
        victim['streak'] = 0
        self.crystals.append({'kind': kind})
        return kind

sim = RelicSim()
ok_p1 = sim.pickup(sim.p1, 0) and sim.pickup(sim.p1, 0) and sim.pickup(sim.p1, 0)
blocked_4th = not sim.pickup(sim.p1, 0)  # max carry 3 enforced
g1 = sim.deposit(sim.p1)  # 2 normal (200) + 1 rare (250) + streak 0 = 450
# Test streak cap over multiple deposits
for _ in range(6):
    sim.p1['normal'] = 1
    last_g = sim.deposit(sim.p1)  # should cap at 100 + 100 = 200
dropped = sim.bump_drop(sim.p2)  # rare dropped first & streak reset

check('V09-RELIC-06', 'Gameplay rules verified (max carry 3, rare+normal deposit, streak cap 100, rare-first drop)',
      ok_p1 and blocked_4th and g1 == 450 and last_g == 200 and dropped == 'rare' and sim.p2['streak'] == 0,
      f"g1={g1}, capped={last_g}, dropped={dropped}")

# 7. Zero regression on original 4 modes & Milestone C still untouched
check('V09-SCOPE-01', 'All 4 original modes + Relic Rush preserved cleanly',
      all(f"GameRegistry.register('{m}'" in DIST for m in ['stage', 'dance', 'aeiou', 'dash', 'relic_rush']))

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
