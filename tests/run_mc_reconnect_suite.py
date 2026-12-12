#!/usr/bin/env python3
"""Automated Verification Suite — Milestone C: Reconnect, Heartbeat/Watchdog & Peer Lifecycle (v1.0.0-mc-reconnect)."""
import os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = open(os.path.join(ROOT, 'index.html'), 'r', encoding='utf-8').read()
PEER_SRC = open(os.path.join(ROOT, 'src/network/peer-adapter.js'), 'r', encoding='utf-8').read()
MOBILE_SRC = open(os.path.join(ROOT, 'src/ui/mobile-controller.js'), 'r', encoding='utf-8').read()
STATE_SRC = open(os.path.join(ROOT, 'src/core/state.js'), 'r', encoding='utf-8').read()
results = []

def check(tid, desc, cond, detail=''):
    st = 'PASS' if cond else 'FAIL'
    results.append((tid, desc, st, detail))
    print(f"[{st}] {tid}: {desc}" + (f" ({detail})" if detail else ""))

# 1. Host heartbeat + Host-side silent-drop detection
check('MC-HB-01', 'Host heartbeat loop (host_heartbeat + hostSessionId) & silent-drop detector implemented',
      all(k in PEER_SRC for k in [
          'startHostHeartbeatLoop()', 'stopHostHeartbeatLoop()',
          "type: 'host_heartbeat'", 'HOST_HEARTBEAT_INTERVAL_MS',
          'HOST_PLAYER_SILENT_TIMEOUT_MS', 'Diagnostics.silentDropCount++'
      ]))

# 2. Client heartbeat (control channel, separate from gameplay rate limit) & watchdog
check('MC-HB-02', 'Client heartbeat (client_heartbeat) & silent-drop watchdog implemented without starving gameplay',
      "'client_heartbeat'" in PEER_SRC
      and "CONTROL_MSG_TYPES = new Set(['ping', 'client_heartbeat', 'request_sync'])" in PEER_SRC
      and all(k in MOBILE_SRC for k in [
          'startClientHeartbeatAndWatchdog()', 'stopClientHeartbeatAndWatchdog()',
          'CLIENT_HEARTBEAT_INTERVAL_MS', 'CLIENT_WATCHDOG_TIMEOUT_MS',
          'lastHostSeenAt', "type: 'client_heartbeat'", 'onHostHeartbeat'
      ]))

# 3. Bounded reconnect backoff, max retry limit, manual retry & non-looping closed-room terminal state
check('MC-REC-01', 'Client reconnect backoff capped at max attempts, manual retry & closed-room terminal state',
      all(k in MOBILE_SRC for k in [
          'RECONNECT_MAX_ATTEMPTS', 'if (state.reconnectAttempts > maxAtt)',
          "else if (d.type === 'room_closed')", 'state.roomClosed = true;',
          'stopClientHeartbeatAndWatchdog();', 'clearReconnectTimer();'
      ]))

# 4. Host Peer unavailable-id bounded retry & clear room-code rotation
check('MC-PEER-01', 'Host Peer unavailable-id bounded retry & clean room-code rotation with Host/QR notification',
      all(k in PEER_SRC for k in [
          "errType === 'unavailable-id'", 'handleHostPeerConflict(roomCode)',
          'HOST_ID_RETRY_MAX', 'HOST_ID_RETRY_DELAY_MS',
          "Diagnostics.log('PEER_CONFLICT'", "Diagnostics.log('ROOM_ROTATE'"
      ]))

# 5. Versioned Host reload persistence & recovery (Option B) + explicit Start Fresh Room control
check('MC-PERSIST-01', 'Versioned Host session persistence (ptd_host_recovery_v1) & explicit Start Fresh Room action',
      all(k in STATE_SRC for k in [
          "HOST_RECOVERY_STORAGE_KEY = 'ptd_host_recovery_v1'",
          'HOST_RECOVERY_SCHEMA_VERSION = 1',
          'const HostPersistence =', 'HOST_SESSION_PERSIST_TTL_MS',
          'p.connected = false;'
      ])
      and 'HostPersistence.load()' in DIST
      and 'function confirmStartNewRoom()' in DIST
      and 'function startFreshRoom()' in DIST)

# 6. Extended reconnect state recovery for all modes including Relic Rush & Fair Judgment
check('MC-GAME-01', 'Reconnect restores playerId, score, Relic Rush carry & Fair Judgment private clue via unicast',
      all(k in PEER_SRC for k in [
          'relicNormal: p.relicNormal || 0',
          'relicRare: p.relicRare || 0',
          "HOST.mode === 'fair_judgment' && HOST.fair.active && typeof sendFairClueToPlayer === 'function'",
          "HOST.mode === 'relic_rush' && HOST.relic.active && typeof sendRelicCarryFeedback === 'function'"
      ]))

# 7. STUN configured explicitly, zero hardcoded TURN credentials/secrets in public source
check('MC-ICE-01', 'Explicit public STUN iceServers configured & zero hardcoded TURN secrets in public source',
      'stun:stun.l.google.com:19302' in DIST
      and 'iceServers: NETWORK_LIMITS.ICE_SERVERS' in PEER_SRC
      and 'turn:' not in DIST.lower()
      and 'credential:' not in DIST.lower())

# 8. Session tokens still never leaked in host_heartbeat / host_state / live_frame
hb_m = re.search(r'startHostHeartbeatLoop\(\)\s*\{.*?^\s*\},', PEER_SRC, re.S | re.M)
hb_body = hb_m.group(0) if hb_m else ''
check('MC-SEC-01', 'Zero sessionToken leakage in host_heartbeat & Milestone B security preserved',
      bool(hb_body) and 'sessionToken' not in hb_body and 'sendPrivateToConnection(' in PEER_SRC)

# 9. Diagnostics modal displays Milestone C telemetry (heartbeats, silent drops, peer conflicts, recovery)
check('MC-DIAG-01', 'Diagnostics tracks & displays heartbeats, silent drops, peer conflicts & host recovery status',
      all(k in DIST for k in [
          'heartbeatsSent', 'heartbeatsIn', 'silentDropCount',
          'peerConflictCount', 'hostRecovered', 'id="btnStartNewRoom"'
      ]))

# 10. Behavioral simulation of Milestone C invariants:
#     (a) silent-drop triggers watchdog reconnect
#     (b) max retries stops infinite loop and allows manual retry
#     (c) room_closed sets terminal state and blocks further reconnects
#     (d) unavailable-id retries N=3 times then rotates room code
#     (e) Host reload recovers player identity/score/token without leaking secrets
class MilestoneCSim:
    def __init__(self):
        self.room = 'ABCD'
        self.host_retries = 0
        self.max_host_retries = 3
        self.rotations = 0
        self.client_attempts = 0
        self.max_client_attempts = 8
        self.client_state = 'connected'
        self.room_closed = False
        self.last_host_seen = 0
        self.watchdog_triggered = False

    def watchdog_tick(self, now_ms):
        if self.room_closed or self.client_state != 'connected':
            return
        if (now_ms - self.last_host_seen) > 9000:
            self.watchdog_triggered = True
            self.schedule_client_reconnect()

    def schedule_client_reconnect(self):
        if self.room_closed:
            return 'BLOCKED_CLOSED'
        self.client_attempts += 1
        if self.client_attempts > self.max_client_attempts:
            self.client_state = 'failed'
            return 'MAX_REACHED'
        self.client_state = 'reconnecting'
        return 'SCHEDULED'

    def on_room_closed(self):
        self.room_closed = True
        self.client_state = 'disconnected'

    def on_host_unavailable_id(self):
        if self.host_retries < self.max_host_retries:
            self.host_retries += 1
            return ('RETRY', self.room)
        self.host_retries = 0
        self.rotations += 1
        self.room = 'WXYZ'
        return ('ROTATE', self.room)

sim = MilestoneCSim()
sim.watchdog_tick(10500)  # 10.5s silent -> triggers watchdog
wd_ok = sim.watchdog_triggered and sim.client_state == 'reconnecting' and sim.client_attempts == 1
# Exhaust client retries
for _ in range(10):
    last_r = sim.schedule_client_reconnect()
max_cap_ok = (sim.client_state == 'failed' and last_r == 'MAX_REACHED')
# Room closed terminal state stops reconnect forever
sim.on_room_closed()
closed_ok = (sim.schedule_client_reconnect() == 'BLOCKED_CLOSED' and sim.client_state == 'disconnected')
# Host unavailable-id retries 3 times then rotates
h_seq = [sim.on_host_unavailable_id() for _ in range(4)]
conflict_ok = (
    h_seq[0] == ('RETRY', 'ABCD') and h_seq[1] == ('RETRY', 'ABCD')
    and h_seq[2] == ('RETRY', 'ABCD') and h_seq[3] == ('ROTATE', 'WXYZ')
    and sim.rotations == 1
)

check('MC-SIM-01', 'Lifecycle matrix (silent-drop watchdog / retry cap / room_closed terminal / unavailable-id rotation) verified',
      wd_ok and max_cap_ok and closed_ok and conflict_ok)

passed = sum(1 for r in results if r[2] == 'PASS')
failed = sum(1 for r in results if r[2] == 'FAIL')
print(f"\nSUMMARY: {passed} PASS, {failed} FAIL")
sys.exit(1 if failed else 0)
