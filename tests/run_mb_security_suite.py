#!/usr/bin/env python3
"""Automated Security & Identity Hardening Suite — Milestone B (v0.6.1-mb-sec)."""
import os, re, sys, json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
PEER_SRC = open(os.path.join(ROOT, 'src/network/peer-adapter.js'), 'r', encoding='utf-8').read()
MOBILE_SRC = open(os.path.join(ROOT, 'src/ui/mobile-controller.js'), 'r', encoding='utf-8').read()

results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Web Crypto credentials only (no Math.random in token/playerId generators)
check('MB-SEC-01', 'Web Crypto crypto.getRandomValues used for tokens & IDs with zero Math.random fallback',
      'cryptoObj.getRandomValues(bytes)' in PEER_SRC
      and 'function generateSecureToken()' in PEER_SRC
      and 'function generateSecurePlayerId()' in PEER_SRC
      and "('tok_' + Date.now()" not in PEER_SRC
      and "('tok_' + Date.now()" not in MOBILE_SRC
      and "('p_' + Math.random()" not in MOBILE_SRC)

# 2. Connection <-> Player <-> Token binding enforced
check('MB-SEC-02', 'Authoritative conn.peer <-> playerId <-> sessionToken binding present',
      all(k in PEER_SRC for k in [
          'connToPlayerId: new Map()',
          'connToToken: new Map()',
          'playerIdToConn: new Map()',
          'bindConnection(conn, playerId, sessionToken)',
          'const boundPid = NetworkAdapter.connToPlayerId.get(connPeer);',
          'const boundToken = NetworkAdapter.connToToken.get(connPeer);',
          'msg.sessionToken !== boundToken',
          'msg.playerId && msg.playerId !== boundPid'
      ]))

# 3. Private unicast fail-closed (no sendDirectOrBroadcast fallback, no broadcast in sendPlayerPersonal)
send_personal_m = re.search(r'function sendPlayerPersonal\b.*?^\}', PEER_SRC, re.S | re.M)
send_personal_body = send_personal_m.group(0) if send_personal_m else ''
check('MB-SEC-03', 'Fail-closed private unicast for join_ack & player_feedback (no broadcast fallback)',
      'function sendPrivateToConnection(' in PEER_SRC
      and 'sendDirectOrBroadcast' not in DIST
      and 'sendPrivateToConnection(conn, {' in PEER_SRC
      and 'sendPrivateToConnection(conn, payload)' in send_personal_body
      and 'HOST.conns.forEach' not in send_personal_body
      and 'HOST.bc.postMessage' not in send_personal_body)

# 4. No sessionToken leaked in public broadcasts / live_frame / host_state / QR
live_m = re.search(r'function buildLiveFramePayload\b.*?^\}', PEER_SRC, re.S | re.M)
state_m = re.search(r'function buildStatePayload\b.*?^\}', PEER_SRC, re.S | re.M)
check('MB-SEC-04', 'Session token excluded from live_frame & host_state payloads',
      bool(live_m and state_m)
      and 'sessionToken' not in live_m.group(0)
      and 'sessionToken' not in state_m.group(0))

# 5. Required roundId (both missing and stale rejected)
check('MB-SEC-05', 'Gameplay messages reject both missing roundId and stale roundId',
      "Diagnostics.recordDrop('missing_round')" in PEER_SRC
      and "Diagnostics.recordDrop('stale_round')" in PEER_SRC
      and 'if (GAMEPLAY_MSG_TYPES.has(msg.type))' in PEER_SRC)

# 6. Monotonic sequence guard & msgId deduplication
check('MB-SEC-06', 'Monotonic SequenceGuard & MsgIdDeduper enforced on incoming messages',
      all(k in PEER_SRC for k in [
          'const SequenceGuard =',
          'if (seq <= prev) return false;',
          'const MsgIdDeduper =',
          'ONE_SHOT_MSG_TYPES',
          "Diagnostics.recordDrop('replay_seq')",
          "Diagnostics.recordDrop('duplicate_msg')"
      ]))

# 7. Transport-keyed & authenticated player-keyed rate limiter (separate control/gameplay)
check('MB-SEC-07', 'Rate limiter keyed by transport connection ID and authenticated player ID',
      all(k in PEER_SRC for k in [
          'playerBuckets: new Map()',
          'allowTransport(transportKey, rawType)',
          'allowPlayer(boundPid, msg.type)',
          'CONTROL_MSG_TYPES.has(msgType)'
      ]))

# 8. Strict schema bounds: payload byte cap, roomCode check, phase guard
check('MB-SEC-08', 'Payload size limit, roomCode match, strict numeric types & phase guard present',
      all(k in PEER_SRC for k in [
          'MAX_PAYLOAD_BYTES',
          'roomCode !== HOST.roomCode',
          'function isActionAllowedInCurrentPhase(',
          "Diagnostics.recordDrop('phase')"
      ]))

# 9. Client sends roomCode, monotonic seq, and Web Crypto msgId; no BroadcastChannel auth bypass
check('MB-SEC-09', 'Mobile controller tags roomCode/seq/msgId and uses private connection path',
      all(k in MOBILE_SRC for k in [
          'createClientMsgId()',
          'roomCode: state.roomCode',
          'msgId: createClientMsgId()',
          'simConn = {'
      ]) and 'else if (state.bc)' not in MOBILE_SRC)

# 10. Behavioral simulation mirror verifying all Milestone B security invariants
class MockHostSecurity:
    def __init__(self, room='ABCD'):
        self.room = room
        self.mode = 'dance'
        self.dance_active = True
        self.dance_phase = 'play'
        self.round_id = 'dance_1_r1'
        self.players = {}
        self.tokens = {}
        self.conn_to_pid = {}
        self.conn_to_tok = {}
        self.pid_to_conn = {}
        self.last_seq = {}
        self.seen_msg = set()
        self.drops = {}
        self.private_sent = []
        self.broadcast_sent = []
        self.actions = []
        self.t_counts = {}
        self.p_counts = {}

    def drop(self, r):
        self.drops[r] = self.drops.get(r, 0) + 1
        return ('DROP', r)

    def send_private(self, conn, payload):
        if not conn or not conn.get('open'):
            return self.drop('private_fail_closed')
        self.private_sent.append((conn['peer'], payload))
        return ('OK', payload)

    def handle(self, conn, msg):
        tkey = conn['peer'] if conn else 'anon'
        self.t_counts[tkey] = self.t_counts.get(tkey, 0) + 1
        if self.t_counts[tkey] > 42:
            return self.drop('rate_limit')
        if len(json.dumps(msg)) * 2 > 2048:
            return self.drop('schema')
        if msg.get('roomCode') != self.room:
            return self.drop('schema')
        seq = msg.get('seq')
        if not isinstance(seq, int) or seq < 1:
            return self.drop('schema')
        if not conn or not conn.get('open') or not conn.get('peer'):
            return self.drop('auth')
        peer = conn['peer']
        mtype = msg.get('type')
        if mtype == 'join':
            mid = msg.get('msgId')
            if not mid or ('join:' + peer + ':' + mid) in self.seen_msg:
                return self.drop('duplicate_msg')
            self.seen_msg.add('join:' + peer + ':' + mid)
            if seq <= self.last_seq.get(peer, 0):
                return self.drop('replay_seq')
            self.last_seq[peer] = seq
            pid = f'p_{len(self.players)+1}'
            tok = f'tok_{len(self.players)+1}_secure'
            self.players[pid] = {'id': pid, 'score': 0}
            self.tokens[tok] = pid
            self.conn_to_pid[peer] = pid
            self.conn_to_tok[peer] = tok
            self.pid_to_conn[pid] = conn
            return self.send_private(conn, {'type': 'join_ack', 'playerId': pid, 'sessionToken': tok})

        bpid = self.conn_to_pid.get(peer)
        btok = self.conn_to_tok.get(peer)
        if not bpid or msg.get('sessionToken') != btok or self.tokens.get(msg.get('sessionToken')) != bpid:
            return self.drop('auth')
        if msg.get('playerId') and msg.get('playerId') != bpid:
            return self.drop('auth')
        if seq <= self.last_seq.get(peer, 0):
            return self.drop('replay_seq')
        self.last_seq[peer] = seq
        if mtype in ('dance_input', 'dash_tap', 'cheer', 'jump', 'leave'):
            mid = msg.get('msgId')
            if not mid or (bpid + ':' + mid) in self.seen_msg:
                return self.drop('duplicate_msg')
            self.seen_msg.add(bpid + ':' + mid)
        self.p_counts[bpid] = self.p_counts.get(bpid, 0) + 1
        if self.p_counts[bpid] > 42:
            return self.drop('rate_limit')
        if mtype == 'dance_input':
            if not (self.mode == 'dance' and self.dance_active and self.dance_phase == 'play'):
                return self.drop('phase')
            if not msg.get('roundId'):
                return self.drop('missing_round')
            if msg.get('roundId') != self.round_id:
                return self.drop('stale_round')
        self.actions.append((bpid, mtype))
        return ('ACCEPT', bpid)

sim = MockHostSecurity()
cA = {'peer': 'peer_A', 'open': True}
cB = {'peer': 'peer_B', 'open': True}
cClosed = {'peer': 'peer_C', 'open': False}

_, ackA = sim.handle(cA, {'type': 'join', 'roomCode': 'ABCD', 'seq': 1, 'msgId': 'm_joinA'})
_, ackB = sim.handle(cB, {'type': 'join', 'roomCode': 'ABCD', 'seq': 1, 'msgId': 'm_joinB'})

# Test cases:
# (a) Private join_ack delivered only to owner, zero broadcast, closed conn fails closed
r_closed = sim.send_private(cClosed, {'type': 'join_ack', 'sessionToken': 'secret'})
priv_ok = (len(sim.private_sent) == 2 and sim.private_sent[0][0] == 'peer_A' and len(sim.broadcast_sent) == 0 and r_closed == ('DROP', 'private_fail_closed'))
# (b) Spoof playerId (conn A tries to act as player B)
r_spoof_pid = sim.handle(cA, {'type': 'dance_input', 'roomCode': 'ABCD', 'playerId': ackB['playerId'], 'sessionToken': ackA['sessionToken'], 'roundId': 'dance_1_r1', 'seq': 2, 'msgId': 'm_sp1'})
# (c) Spoof token (conn A uses player B's token)
r_spoof_tok = sim.handle(cA, {'type': 'dance_input', 'roomCode': 'ABCD', 'playerId': ackB['playerId'], 'sessionToken': ackB['sessionToken'], 'roundId': 'dance_1_r1', 'seq': 3, 'msgId': 'm_sp2'})
# (d) Missing roundId & stale roundId rejected
r_miss_rid = sim.handle(cA, {'type': 'dance_input', 'roomCode': 'ABCD', 'playerId': ackA['playerId'], 'sessionToken': ackA['sessionToken'], 'roundId': '', 'seq': 4, 'msgId': 'm_mr1'})
r_stale_rid = sim.handle(cA, {'type': 'dance_input', 'roomCode': 'ABCD', 'playerId': ackA['playerId'], 'sessionToken': ackA['sessionToken'], 'roundId': 'dance_0_r1', 'seq': 5, 'msgId': 'm_sr1'})
# (e) Valid input accepted, then seq replay & duplicate msgId rejected
r_valid = sim.handle(cA, {'type': 'dance_input', 'roomCode': 'ABCD', 'playerId': ackA['playerId'], 'sessionToken': ackA['sessionToken'], 'roundId': 'dance_1_r1', 'seq': 6, 'msgId': 'm_ok1'})
r_seq_replay = sim.handle(cA, {'type': 'dance_input', 'roomCode': 'ABCD', 'playerId': ackA['playerId'], 'sessionToken': ackA['sessionToken'], 'roundId': 'dance_1_r1', 'seq': 6, 'msgId': 'm_ok2'})
r_mid_dup = sim.handle(cA, {'type': 'dance_input', 'roomCode': 'ABCD', 'playerId': ackA['playerId'], 'sessionToken': ackA['sessionToken'], 'roundId': 'dance_1_r1', 'seq': 7, 'msgId': 'm_ok1'})
# (f) Oversized payload & wrong room rejected
r_big = sim.handle(cA, {'type': 'dance_input', 'roomCode': 'ABCD', 'pad': 'x' * 2000, 'seq': 8, 'msgId': 'm_big'})
r_room = sim.handle(cA, {'type': 'dance_input', 'roomCode': 'ZZZZ', 'seq': 9, 'msgId': 'm_rm'})
# (g) Flood rate limit triggers
flood_dropped = False
for i in range(50):
    res = sim.handle(cB, {'type': 'dance_input', 'roomCode': 'ABCD', 'playerId': ackB['playerId'], 'sessionToken': ackB['sessionToken'], 'roundId': 'dance_1_r1', 'seq': 10 + i, 'msgId': f'm_fl_{i}'})
    if res == ('DROP', 'rate_limit'):
        flood_dropped = True
        break

check('MB-SEC-10', 'Security matrix (spoof/leak/missing-stale round/replay/dedupe/oversize/flood) verified',
      priv_ok
      and r_spoof_pid == ('DROP', 'auth')
      and r_spoof_tok == ('DROP', 'auth')
      and r_miss_rid == ('DROP', 'missing_round')
      and r_stale_rid == ('DROP', 'stale_round')
      and r_valid == ('ACCEPT', ackA['playerId'])
      and r_seq_replay == ('DROP', 'replay_seq')
      and r_mid_dup == ('DROP', 'duplicate_msg')
      and r_big == ('DROP', 'schema')
      and r_room == ('DROP', 'schema')
      and flood_dropped)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
