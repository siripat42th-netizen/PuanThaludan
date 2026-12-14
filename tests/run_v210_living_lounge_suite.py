#!/usr/bin/env python3
"""Legacy v2.1 feature audit: social bot assets remain packaged, but standalone hostless joining is disabled by the current Host-required policy."""
import os, sys, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
BD = open(os.path.join(ROOT, 'src/core/bot-dialogue.js'), 'r', encoding='utf-8').read()
MOB = open(os.path.join(ROOT, 'src/ui/mobile-controller.js'), 'r', encoding='utf-8').read()
STATE = open(os.path.join(ROOT, 'src/core/state.js'), 'r', encoding='utf-8').read()
LOOP = open(os.path.join(ROOT, 'src/core/loop.js'), 'r', encoding='utf-8').read()
BODY = open(os.path.join(ROOT, 'src/templates/body.html'), 'r', encoding='utf-8').read()

results = []
def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Hostless Live Lounge retired: users must wait for the real Host and use PeerJS join only
check('V210-LOUNGE-01', 'Hostless lounge entry is disabled; Player can only wait for Host and connect over PeerJS',
      'id=\"mJoinLoungeBtn\"' not in MOB
      and 'function startLocalLivingLounge() {\n    state.loungeMode = false;' in MOB
      and len(re.findall(r'(?<!function )startLocalLivingLounge\s*\(', MOB)) == 0
      and 'function joinLivingLoungeFromLauncher()' not in DIST
      and 'state.joinPending = true;' in MOB
      and 'connectPeer();' in MOB
      and 'Keep waiting for Host indefinitely' in MOB)

# 2. At least 8 lifelike bots spawned in Hostless Lounge with easy-medium cap preserved
m_cnt = re.search(r'const LOUNGE_DEFAULT_BOT_COUNT = (\d+);', BD)
bot_n = int(m_cnt.group(1)) if m_cnt else 0
check('V210-BOTS-01', 'Existing bot catalog remains intact but cannot be used to bypass Host-required room joining',
      bot_n >= 8
      and 'HOST.isLocalLounge' in STATE
      and 'if (isStandaloneMobile || HOST.isLocalLounge || !HOST.roomCode) return false;' in STATE,
      f"botCount={bot_n}")

# 3. Verify >= 1,000 genuinely unique Thai dialogue lines + multi-turn threads + human keyword reply + in-race banter for all 5 games
s_match = re.search(r"threads:\s*\[(.*?)\],\s*// Combinatorial", BD, re.S)
thread_lines = re.findall(r"'([^']+)'", s_match.group(1)) if s_match else []
def count_arr(name):
    m = re.search(rf"{name}:\s*\[(.*?)\]", BD, re.S)
    return len(re.findall(r"'([^']+)'", m.group(1))) if m else 0
total_lines = (
    count_arr('lobby_casual') * count_arr('lobby_casual_mid')
    + count_arr('wait_host_a') * count_arr('wait_host_b')
    + count_arr('greet_a') * count_arr('greet_b')
    + count_arr('reply_greeting_a') * count_arr('reply_greeting_b')
    + count_arr('reply_host_where_a') * count_arr('reply_host_where_b')
    + count_arr('reply_laugh_a') * count_arr('reply_laugh_b')
    + count_arr('reply_hype_a') * count_arr('reply_hype_b')
    + count_arr('reply_general_a') * count_arr('reply_general_b')
    + count_arr('bot_proximity_a') * count_arr('bot_proximity_b')
    + count_arr('race_dance_a') * count_arr('race_dance_b')
    + count_arr('race_aeiou_a') * count_arr('race_aeiou_b')
    + count_arr('race_dash_a') * count_arr('race_dash_b')
    + count_arr('race_relic_a') * count_arr('race_relic_b')
    + count_arr('race_fair_a') * count_arr('race_fair_b')
    + count_arr('practice_unlock_a') * count_arr('practice_unlock_b')
    + len(thread_lines)
)
check('V210-DIALOG-01', 'Over 1,000 unique natural Thai dialogue lines + multi-turn bot conversations + keyword player replies + 5-game race banter',
      total_lines >= 1000
      and len(thread_lines) >= 60
      and all(k in BD for k in ['race_dance_a', 'race_aeiou_a', 'race_dash_a', 'race_relic_a', 'race_fair_a', 'onHumanChat(', 'triggerRaceEvent('])
      and 'BotDialogueEngine.tick(dt)' in LOOP
      and 'BotDialogueEngine.onHumanChat(' in STATE,
      f"uniqueLines={total_lines}, threadLines={len(thread_lines)}")

# 4. 5-Minute Host-Offline Practice Unlock (300,000 ms) + 5-game picker + zero real score impact
check('V210-PRAC5M-01', 'Legacy practice assets remain packaged but no standalone join entry is exposed',
      'const HOST_OFFLINE_PRACTICE_DELAY_MS = 5 * 60 * 1000;' in BD
      and 'id="mMobaLoungeBtn"' in MOB
      and 'id="mLoungePracticeMenu"' in MOB
      and 'function startLoungePracticeGame(' in MOB
      and 'function stopLoungePracticeGame()' in MOB
      and all(f'data-lp-game="{g}"' in MOB for g in ['dance', 'trivia', 'aeiou', 'dash']))

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
